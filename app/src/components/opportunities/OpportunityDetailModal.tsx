import { useState } from 'react';
import {
  BadgeCheck,
  Banknote,
  Building2,
  CheckCircle2,
  Clock,
  MapPin,
  Tag,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { SECTOR_LABELS, SHIFT_LABELS } from '../../data/locations.seed';
import { apiRequest } from '../../services/apiClient';
import { formatRelativeDate, formatSalaryRange } from '../../services/formatters';
import type { Opportunity } from '../../types';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';

interface OpportunityDetailModalProps {
  opportunity: Opportunity | null;
  onClose: () => void;
  onGoToRegister: () => void;
  onApplicationSubmitted?: () => void;
}

export function OpportunityDetailModal({
  opportunity,
  onClose,
  onGoToRegister,
  onApplicationSubmitted,
}: OpportunityDetailModalProps) {
  const { user } = useAuth();
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [appliedMessage, setAppliedMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!opportunity) return null;

  const handleClose = () => {
    setAppliedMessage('');
    setErrorMsg('');
    setNote('');
    onClose();
  };

  const handleApply = async () => {
    if (!user) {
      handleClose();
      onGoToRegister();
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      await apiRequest(`/opportunities/${opportunity.id}/apply`, {
        method: 'POST',
        body: { note },
      });
      setAppliedMessage(
        `تم إرسال طلبك لهذه الفرصة (${opportunity.refCode}) بنجاح. يمكن لصاحب العمل مراجعة طلبك والتواصل معك.`
      );
      onApplicationSubmitted?.();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر إرسال الطلب.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(opportunity)}
      onClose={handleClose}
      title={opportunity.title}
      subtitle={`المرجع: ${opportunity.refCode} • نُشر ${formatRelativeDate(opportunity.postedAt)}`}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={opportunity.intent === 'hiring' ? 'accent' : 'success'}>
            {opportunity.intent === 'hiring' ? 'فرصة عمل من صاحب عمل' : 'عامل باحث عن عمل'}
          </Badge>
          <Badge tone="neutral">{SECTOR_LABELS[opportunity.sector]}</Badge>
          <Badge tone={opportunity.shiftType === 'double_shift' ? 'warm' : 'neutral'}>
            {SHIFT_LABELS[opportunity.shiftType]}
          </Badge>
          {opportunity.verified && (
            <Badge tone="success">
              <BadgeCheck className="h-3.5 w-3.5" />
              <span>حساب موثّق</span>
            </Badge>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-xl border border-subtle bg-elevated/60 p-4 sm:grid-cols-2">
          <div className="flex items-start gap-2.5">
            <Tag className="mt-0.5 h-4 w-4 text-accent" />
            <div>
              <p className="text-[11px] text-ink-muted">البند / الدور الوظيفي</p>
              <p className="text-sm font-semibold text-ink-primary">{opportunity.roleBand}</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Banknote className="mt-0.5 h-4 w-4 text-accent" />
            <div>
              <p className="text-[11px] text-ink-muted">الراتب المتوقع</p>
              <p className="num-tabular text-sm font-bold text-ink-primary">
                {formatSalaryRange(
                  opportunity.salaryMin,
                  opportunity.salaryMax,
                  opportunity.currency
                )}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Clock className="mt-0.5 h-4 w-4 text-accent" />
            <div>
              <p className="text-[11px] text-ink-muted">نظام الدوام والساعات</p>
              <p className="text-sm font-medium text-ink-primary">{opportunity.shiftHours}</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 text-accent" />
            <div>
              <p className="text-[11px] text-ink-muted">الموقع</p>
              <p className="text-sm font-medium text-ink-primary">
                {opportunity.governorate} — {opportunity.district}
              </p>
            </div>
          </div>
        </div>

        <div>
          <h4 className="mb-1.5 flex items-center gap-2 text-sm font-bold text-ink-primary">
            <Building2 className="h-4 w-4 text-accent" />
            <span>الجهة / صاحب الإعلان: {opportunity.employerOrWorkerName}</span>
          </h4>
          <p className="text-sm leading-relaxed text-ink-secondary">{opportunity.summary}</p>
        </div>

        <div>
          <h4 className="mb-2 text-sm font-bold text-ink-primary">المتطلبات والملاحظات</h4>
          <ul className="space-y-1.5">
            {opportunity.requirements.map((req) => (
              <li key={req} className="flex items-start gap-2 text-sm text-ink-secondary">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <span>{req}</span>
              </li>
            ))}
          </ul>
        </div>

        {user?.role === 'worker' && !appliedMessage && (
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-secondary">
              ملاحظة سريعة لصاحب العمل (اختياري)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثال: لدي خبرة 5 سنوات في الصمون الحجري ومستعد للمباشرة غداً"
              className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-sm text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
            />
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200">
            {errorMsg}
          </div>
        )}

        {appliedMessage && (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-sm text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
            {appliedMessage}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-subtle pt-4">
          {!user ? (
            <button
              type="button"
              onClick={() => {
                handleClose();
                onGoToRegister();
              }}
              className="calm-transition rounded-xl bg-accent px-5 py-2.5 text-xs font-semibold text-white hover:bg-accent-hover"
            >
              سجّل الدخول أو أنشئ حساب عامل للتقديم
            </button>
          ) : user.role === 'worker' ? (
            <button
              type="button"
              disabled={submitting || Boolean(appliedMessage)}
              onClick={handleApply}
              className="calm-transition rounded-xl bg-accent px-5 py-2.5 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
            >
              {submitting
                ? 'جاري إرسال الطلب...'
                : appliedMessage
                  ? 'تم إرسال الطلب ✓'
                  : 'تقديم طلب توظيف الآن'}
            </button>
          ) : (
            <span className="text-xs text-ink-muted">
              تقديم طلبات التوظيف متاح لحسابات العمال فقط.
            </span>
          )}
        </div>
      </div>
    </Modal>
  );
}
