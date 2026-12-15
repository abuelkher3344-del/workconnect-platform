import { SECTOR_LABELS } from '../data/locations.seed';
import type { RegisteredUserRecord } from '../types';

const SERIAL_COUNTER_KEY = 'workconnect_user_serial_counter';

export interface TelegramNotificationResult {
  ok: boolean;
  mode: 'live_webhook' | 'preview';
  endpointConfigured: boolean;
  formattedMessage: string;
  statusDetail: string;
}

/**
 * Generates an incrementing sequential serial number (e.g., WC-1001, WC-1002).
 * Works safely in both browser localStorage and Node/SSR environments.
 */
export function getNextSerialNumber(): string {
  let nextNum = 1001;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const currentRaw = window.localStorage.getItem(SERIAL_COUNTER_KEY);
      const current = currentRaw ? Number.parseInt(currentRaw, 10) : 1000;
      nextNum = Number.isFinite(current) && current >= 1000 ? current + 1 : 1001;
      window.localStorage.setItem(SERIAL_COUNTER_KEY, String(nextNum));
    }
  } catch {
    nextNum = 1001;
  }
  return `WC-${nextNum}`;
}

/**
 * Builds the structured Arabic message sent to the management Telegram channel/bot.
 * Security rule: NEVER include passwords or secrets in Telegram notifications.
 */
export function buildAdminTelegramMessage(record: RegisteredUserRecord): string {
  const accountLabel = record.accountType === 'worker' ? 'عامل / باحث عن عمل' : 'صاحب عمل / منشأة';
  const sectorLabel = SECTOR_LABELS[record.sectorFocus] ?? record.sectorFocus;
  const formattedDate = new Date(record.createdAt).toLocaleString('ar-IQ', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  return [
    '📌 تسجيل حساب جديد — منصة وصلة عمل',
    '──────────────────────────',
    `🔢 الرقم التسلسلي: ${record.serialNumber}`,
    `👤 نوع الحساب: ${accountLabel}`,
    `📝 الاسم الثلاثي: ${record.fullName}`,
    `📞 رقم الهاتف: ${record.phone}`,
    `📍 السكن: ${record.governorate} — ${record.residenceAddress}`,
    `🪪 البطاقة الوطنية / الهوية: ${record.nationalId}`,
    `🏭 القطاع الأساسي: ${sectorLabel}`,
    `🕒 وقت التسجيل: ${formattedDate}`,
    '──────────────────────────',
    '✅ جاهز للمراجعة والتفعيل الإداري',
  ].join('\n');
}

function getWebhookUrl(): string {
  try {
    const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    return metaEnv?.VITE_TELEGRAM_WEBHOOK_URL?.trim() ?? '';
  } catch {
    return '';
  }
}

/**
 * Sends the structured admin notification via a configured secure Webhook relay.
 * When VITE_TELEGRAM_WEBHOOK_URL is unset, returns a deterministic ready-preview response
 * so the UI stays fully functional and transparent without exposing any bot tokens.
 */
export async function sendAdminRegistrationNotification(
  record: RegisteredUserRecord
): Promise<TelegramNotificationResult> {
  const formattedMessage = buildAdminTelegramMessage(record);
  const webhookUrl = getWebhookUrl();

  if (!webhookUrl) {
    return {
      ok: true,
      mode: 'preview',
      endpointConfigured: false,
      formattedMessage,
      statusDetail:
        'تم تجهيز رسالة إشعار تليجرام بنجاح في وضع المعاينة المحلية. فعّل VITE_TELEGRAM_WEBHOOK_URL للإرسال الفوري إلى قناة الإدارة.',
    };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        event: 'user_registered',
        serialNumber: record.serialNumber,
        accountType: record.accountType,
        text: formattedMessage,
        metadata: {
          fullName: record.fullName,
          phone: record.phone,
          governorate: record.governorate,
          residenceAddress: record.residenceAddress,
          nationalId: record.nationalId,
          sectorFocus: record.sectorFocus,
          createdAt: record.createdAt,
        },
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      return {
        ok: false,
        mode: 'live_webhook',
        endpointConfigured: true,
        formattedMessage,
        statusDetail: `تعذر إرسال الإشعار للخادم الوسيط (HTTP ${response.status}). تم حفظ التسجيل محلياً ويمكنك نسخ الرسالة يدوياً.`,
      };
    }

    return {
      ok: true,
      mode: 'live_webhook',
      endpointConfigured: true,
      formattedMessage,
      statusDetail: 'تم إرسال إشعار التسجيل إلى تليجرام الإدارة بنجاح.',
    };
  } catch {
    clearTimeout(timeoutId);
    return {
      ok: false,
      mode: 'live_webhook',
      endpointConfigured: true,
      formattedMessage,
      statusDetail:
        'تعذر الاتصال بخادم إشعار تليجرام حالياً. تم توليد الرسالة المنسقة أدناه للنسخ أو إعادة المحاولة.',
    };
  }
}
