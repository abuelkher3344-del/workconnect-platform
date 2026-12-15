import { useState } from 'react';
import { Check, Copy, Radio, Send } from 'lucide-react';
import type { TelegramNotificationResult } from '../../services/telegramNotifier';
import { Badge } from '../ui/Badge';

interface TelegramPreviewCardProps {
  result: TelegramNotificationResult | null;
  serialNumber?: string;
}

export function TelegramPreviewCard({ result, serialNumber }: TelegramPreviewCardProps) {
  const [copied, setCopied] = useState(false);

  const sampleText =
    result?.formattedMessage ??
    [
      '📌 تسجيل حساب جديد — منصة وصلة عمل',
      '──────────────────────────',
      '🔢 الرقم التسلسلي: WC-1001',
      '👤 نوع الحساب: عامل / باحث عن عمل',
      '📝 الاسم الثلاثي: (يظهر تلقائياً عند التسجيل)',
      '📞 رقم الهاتف: ...',
      '📍 السكن: ...',
      '🪪 البطاقة الوطنية / الهوية: ...',
      '──────────────────────────',
      '✅ جاهز للمراجعة والتفعيل الإداري',
    ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(sampleText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback omitted
    }
  };

  return (
    <div className="rounded-2xl border border-subtle bg-surface p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-subtle pb-3.5">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <Send className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-ink-primary">إشعار تليجرام الإدارة</h3>
            <p className="text-[11px] text-ink-muted">
              ربط منظم بالرقم التسلسلي دون تضمين كلمة السر
            </p>
          </div>
        </div>

        <Badge tone={result?.endpointConfigured ? 'success' : 'accent'}>
          <Radio className="h-3 w-3" />
          <span>
            {result?.endpointConfigured ? 'Webhook متصل' : 'جاهز للربط عبر Webhook'}
          </span>
        </Badge>
      </div>

      {serialNumber && (
        <div className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <p className="font-bold">تم إنشاء الحساب بنجاح — الرقم التسلسلي: {serialNumber}</p>
          {result?.statusDetail && <p className="mt-1 opacity-90">{result.statusDetail}</p>}
        </div>
      )}

      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold text-ink-secondary">
            صيغة الإشعار المرسل لتليجرام الإدارة:
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="calm-transition inline-flex items-center gap-1 rounded-lg border border-subtle bg-elevated px-2.5 py-1 text-[11px] font-medium text-ink-secondary hover:text-ink-primary"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-500" />
                <span>تم النسخ</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>نسخ النص</span>
              </>
            )}
          </button>
        </div>

        <pre className="overflow-x-auto whitespace-pre-wrap rounded-xl border border-subtle bg-elevated/80 p-3.5 font-sans text-xs leading-6 text-ink-primary">
          {sampleText}
        </pre>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">
        ملاحظة أمان: يتم إخفاء كلمة السر تماماً ولا تُحفظ في المتصفح أو تُرسل لتليجرام. في الإنتاج
        يُضبط متغير <code className="rounded bg-elevated px-1 py-0.5">VITE_TELEGRAM_WEBHOOK_URL</code>{' '}
        نحو وسيط خادمي آمن.
      </p>
    </div>
  );
}
