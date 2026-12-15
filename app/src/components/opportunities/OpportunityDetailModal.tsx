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
import { SECTOR_LABELS, SHIFT_LABELS } from '../../data/locations.seed';
import { formatRelativeDate, formatSalaryRange } from '../../services/formatters';
import type { Opportunity } from '../../types';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';

interface OpportunityDetailModalProps {
  opportunity: Opportunity | null;
  onClose: () => void;
  onGoToRegister: () => void;
}

export function OpportunityDetailModal({
  opportunity,
  onClose,
  onGoToRegister,
}: OpportunityDetailModalProps) {
  const [applied, setApplied] = useState(false);

  if (!opportunity) return null;

  const handleClose = () => {
    setApplied(false);
    onClose();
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

        {applied ? (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-sm text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
            تم تسجيل طلب الاهتمام لهذه الفرصة ({opportunity.refCode}). تأكد من إتمام تسجيل حسابك ليتم ربطك مباشرة عبر الإدارة.
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-subtle pt-4">
          <button
            type="button"
            onClick={() => {
              handleClose();
              onGoToRegister();
            }}
            className="calm-transition rounded-xl border border-subtle bg-elevated px-4 py-2.5 text-xs font-semibold text-ink-primary hover:border-strong"
          >
            تسجيل حساب جديد للتواصل
          </button>
          <button
            type="button"
            onClick={() => setApplied(true)}
            className="calm-transition rounded-xl bg-accent px-5 py-2.5 text-xs font-semibold text-white hover:bg-accent-hover"
          >
            {applied ? 'تم إرسال الطلب ✓' : 'تقديم / طلب تواصل فوري'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
