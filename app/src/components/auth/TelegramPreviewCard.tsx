import { useState } from 'react';
import { Check, Copy, Radio, Send } from 'lucide-react';
import type { TelegramSendResult } from '../../types';
import { Badge } from '../ui/Badge';

interface TelegramPreviewCardProps {
  result: TelegramSendResult | null;
  serialLabel?: string;
  totalUsers?: number;
}

export function TelegramPreviewCard({
  result,
  serialLabel,
  totalUsers,
}: TelegramPreviewCardProps) {
  const [copied, setCopied] = useState(false);

  const sampleText =
    result?.formattedMessage ||
    [
      '🆕 تسجيل مستخدم جديد — منصة وصلة عمل',
      '──────────────────────────',
      '🔢 الرقم التسلسلي: المستخدم #4',
      '📊 إجمالي المسجلين حتى الآن: 4',
      '👤 الاسم الثلاثي: (يرسل تلقائياً فور التسجيل)',
      '📞 رقم الهاتف: ...',
      '📍 السكن / المنطقة: ...',
      '🪪 الرمز المرجعي / رقم الهوية: ...',
      '🏷️ نوع الحساب: عامل أو صاحب عمل',
      '──────────────────────────',
      '✅ محفوظ ومشفر في قاعدة البيانات (بدون كلمة السر)',
    ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(sampleText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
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
            <h3 className="text-sm font-bold text-ink-primary">إشعار تليجرام الإدارة الفوري</h3>
            <p className="text-[11px] text-ink-muted">
              يُرسل من الخادم عبر Telegram Bot API (التوكن محمي في server/.env)
            </p>
          </div>
        </div>

        <Badge tone={result?.delivered ? 'success' : 'accent'}>
          <Radio className="h-3 w-3" />
          <span>
            {result?.delivered
              ? 'تم الإرسال لتليجرام'
              : result?.mode === 'dry_run'
                ? 'وضع التجربة بالخادم'
                : 'مربوط بالخادم'}
          </span>
        </Badge>
      </div>

      {serialLabel && (
        <div className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
          <p className="font-bold">
            تم إنشاء الحساب بنجاح — {serialLabel}
            {typeof totalUsers === 'number' ? ` (إجمالي المسجلين: ${totalUsers})` : ''}
          </p>
          {result?.statusDetail && <p className="mt-1 opacity-90">{result.statusDetail}</p>}
        </div>
      )}

      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold text-ink-secondary">
            صيغة الرسالة المرسلة للإدارة:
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
    </div>
  );
}
