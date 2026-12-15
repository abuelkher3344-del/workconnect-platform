import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { env } from '../config/env.js';

export interface TelegramSendResult {
  delivered: boolean;
  mode: 'telegram_api' | 'dry_run' | 'disabled';
  statusDetail: string;
  formattedMessage: string;
}

const SECTOR_AR: Record<string, string> = {
  bakeries: 'المخابز والأفران',
  samoon_ovens: 'أفران الصمون',
  restaurants: 'المطاعم والمشويات',
  hotels: 'الفنادق والضيافة',
  companies: 'الشركات والمكاتب',
  cafes: 'المقاهي والحلويات',
  services: 'الخدمات والصيانة',
};

export class TelegramService {
  private db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  private logEvent(
    eventType: string,
    messagePreview: string,
    deliveryStatus: 'sent' | 'dry_run' | 'failed',
    errorDetail: string | null = null
  ): void {
    this.db
      .prepare(
        `INSERT INTO telegram_logs (id, event_type, message_preview, delivery_status, error_detail, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(
        `tg-${crypto.randomUUID()}`,
        eventType,
        messagePreview.slice(0, 1200),
        deliveryStatus,
        errorDetail,
        new Date().toISOString()
      );
  }

  private async dispatch(eventType: string, text: string): Promise<TelegramSendResult> {
    const token = env.telegramBotToken;
    const chatId = env.telegramAdminChatId;

    if (!token || !chatId) {
      this.logEvent(
        eventType,
        text,
        'dry_run',
        'TELEGRAM_BOT_TOKEN or TELEGRAM_ADMIN_CHAT_ID not configured in server/.env'
      );
      return {
        delivered: false,
        mode: 'dry_run',
        statusDetail:
          'تم حفظ الإشعار في سجل الإدارة بالخادم (وضع التجربة المحلية لعدم ضبط TELEGRAM_BOT_TOKEN و TELEGRAM_ADMIN_CHAT_ID في server/.env).',
        formattedMessage: text,
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    try {
      const url = `https://api.telegram.org/bot${token}/sendMessage`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          disable_web_page_preview: true,
        }),
        signal: controller.signal,
      });

      clearTimeout(timer);

      if (!response.ok) {
        const bodyText = await response.text().catch(() => '');
        this.logEvent(eventType, text, 'failed', `HTTP ${response.status}: ${bodyText.slice(0, 200)}`);
        return {
          delivered: false,
          mode: 'telegram_api',
          statusDetail: `تعذر إرسال الإشعار لتليجرام (HTTP ${response.status}) وتم حفظ الحساب بنجاح.`,
          formattedMessage: text,
        };
      }

      this.logEvent(eventType, text, 'sent', null);
      return {
        delivered: true,
        mode: 'telegram_api',
        statusDetail: 'تم إرسال الإشعار الفوري إلى تليجرام الإدارة بنجاح.',
        formattedMessage: text,
      };
    } catch (err) {
      clearTimeout(timer);
      const msg = err instanceof Error ? err.message : 'Network failure';
      this.logEvent(eventType, text, 'failed', msg);
      return {
        delivered: false,
        mode: 'telegram_api',
        statusDetail: 'تعذر الاتصال بخادم تليجرام (تم حفظ العملية في قاعدة البيانات بأمان).',
        formattedMessage: text,
      };
    }
  }

  async notifyNewUser(params: {
    serialNumber: number;
    totalUsers: number;
    role: 'worker' | 'employer';
    fullName: string;
    phone: string;
    governorate: string;
    residenceAddress: string;
    nationalId: string;
    sectorFocus: string;
  }): Promise<TelegramSendResult> {
    const roleLabel = params.role === 'worker' ? 'عامل / باحث عن عمل' : 'صاحب عمل / منشأة';
    const sectorLabel = SECTOR_AR[params.sectorFocus] ?? params.sectorFocus;

    const text = [
      '🆕 تسجيل مستخدم جديد — منصة وصلة عمل',
      '──────────────────────────',
      `🔢 الرقم التسلسلي: المستخدم #${params.serialNumber}`,
      `📊 إجمالي المسجلين حتى الآن: ${params.totalUsers}`,
      `👤 الاسم الثلاثي: ${params.fullName}`,
      `📞 رقم الهاتف: ${params.phone}`,
      `📍 السكن / المنطقة: ${params.governorate} — ${params.residenceAddress}`,
      `🪪 الرمز المرجعي / رقم الهوية: ${params.nationalId}`,
      `🏷️ نوع الحساب: ${roleLabel}`,
      `🏭 القطاع الأساسي: ${sectorLabel}`,
      '──────────────────────────',
      '✅ محفوظ ومشفر في قاعدة البيانات (بدون كلمة السر)',
    ].join('\n');

    return this.dispatch('user_registered', text);
  }

  async notifyNewJob(params: {
    refCode: string;
    title: string;
    roleBand: string;
    sector: string;
    shiftType: string;
    governorate: string;
    publisherSerial: number;
    publisherName: string;
  }): Promise<TelegramSendResult> {
    if (!env.telegramNotifyOnJob) {
      return {
        delivered: false,
        mode: 'disabled',
        statusDetail: 'إشعار الوظائف معطل في الإعدادات.',
        formattedMessage: '',
      };
    }

    const shiftAr =
      params.shiftType === 'double_shift'
        ? 'شفتين'
        : params.shiftType === 'single_shift'
          ? 'شفت واحد'
          : 'دوام مرن';

    const text = [
      '📢 نشر فرصة عمل جديدة',
      '──────────────────────────',
      `🔖 المرجع: ${params.refCode}`,
      `📝 العنوان: ${params.title}`,
      `🏷️ البند: ${params.roleBand}`,
      `🏭 القطاع: ${SECTOR_AR[params.sector] ?? params.sector} • ${shiftAr}`,
      `📍 المحافظة: ${params.governorate}`,
      `👤 الناشر: المستخدم #${params.publisherSerial} (${params.publisherName})`,
    ].join('\n');

    return this.dispatch('job_created', text);
  }

  async notifyNewProject(params: {
    refCode: string;
    title: string;
    askingPrice: number;
    currency: string;
    governorate: string;
    ownerSerial: number;
    ownerName: string;
  }): Promise<TelegramSendResult> {
    if (!env.telegramNotifyOnProject) {
      return {
        delivered: false,
        mode: 'disabled',
        statusDetail: 'إشعار المشاريع معطل في الإعدادات.',
        formattedMessage: '',
      };
    }

    const text = [
      '🏢 مشروع جديد معروض للبيع',
      '──────────────────────────',
      `🔖 المرجع: ${params.refCode}`,
      `📝 المشروع: ${params.title}`,
      `💰 السعر المطلوب: ${params.askingPrice.toLocaleString('en-US')} ${params.currency}`,
      `📍 المحافظة: ${params.governorate}`,
      `👤 صاحب المشروع: المستخدم #${params.ownerSerial} (${params.ownerName})`,
    ].join('\n');

    return this.dispatch('project_created', text);
  }

  async notifySubscriptionRequest(params: {
    subscriptionId: string;
    userSerial: number;
    userName: string;
    planId: string;
    countryCode: string;
    amount: number;
    currency: string;
    providerCode: string;
    paymentReference: string;
  }): Promise<TelegramSendResult> {
    if (!env.telegramNotifyOnSubscription) {
      return {
        delivered: false,
        mode: 'disabled',
        statusDetail: 'إشعار الاشتراكات معطل في الإعدادات.',
        formattedMessage: '',
      };
    }

    const text = [
      '💳 طلب تفعيل اشتراك جديد (قيد المراجعة)',
      '──────────────────────────',
      `👤 المستخدم: #${params.userSerial} (${params.userName})`,
      `📦 الباقة: ${params.planId}`,
      `🌍 الدولة والعملة: ${params.countryCode} — ${params.amount.toLocaleString('en-US')} ${params.currency}`,
      `🏦 وسيلة الدفع: ${params.providerCode}`,
      `🧾 رقم الإيصال / المرجع: ${params.paymentReference}`,
      `🆔 رقم الاشتراك: ${params.subscriptionId}`,
      '──────────────────────────',
      '⏳ بانتظار المراجعة والاعتماد من لوحة الإدارة',
    ].join('\n');

    return this.dispatch('subscription_requested', text);
  }

  async sendTestPing(adminSerial: number): Promise<TelegramSendResult> {
    const text = [
      '🔔 رسالة اختبار من لوحة إدارة منصة وصلة عمل',
      `👤 تم الإرسال بواسطة: المستخدم #${adminSerial}`,
      `🕒 الوقت: ${new Date().toISOString()}`,
      '✅ الاتصال مع Telegram Bot API جاهز ويعمل بنجاح.',
    ].join('\n');
    return this.dispatch('admin_test', text);
  }
}
