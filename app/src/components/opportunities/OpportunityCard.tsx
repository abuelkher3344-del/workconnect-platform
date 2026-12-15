import { Banknote, BadgeCheck, Clock, MapPin, Tag } from 'lucide-react';
import { SECTOR_LABELS, SHIFT_LABELS } from '../../data/locations.seed';
import { formatRelativeDate, formatSalaryRange } from '../../services/formatters';
import type { Opportunity } from '../../types';
import { Badge } from '../ui/Badge';

interface OpportunityCardProps {
  opportunity: Opportunity;
  onSelect: (item: Opportunity) => void;
}

export function OpportunityCard({ opportunity, onSelect }: OpportunityCardProps) {
  const isHiring = opportunity.intent === 'hiring';
  const shiftTone = opportunity.shiftType === 'double_shift' ? 'warm' : 'neutral';

  return (
    <article className="calm-transition group flex flex-col justify-between rounded-2xl border border-subtle bg-surface p-4 shadow-card hover:border-strong hover:shadow-soft sm:p-5">
      <div>
        {/* Top Metadata Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={isHiring ? 'accent' : 'success'}>
              {isHiring ? 'فرصة عمل' : 'عامل متاح'}
            </Badge>
            <Badge tone="neutral">{SECTOR_LABELS[opportunity.sector]}</Badge>
            <Badge tone={shiftTone}>
              <Clock className="h-3 w-3" />
              <span>{SHIFT_LABELS[opportunity.shiftType]}</span>
            </Badge>
          </div>
          <span className="num-tabular text-[11px] font-medium text-ink-muted">
            {opportunity.refCode}
          </span>
        </div>

        {/* Title & Verified Badge */}
        <div className="mt-3 flex items-start justify-between gap-2">
          <h3 className="text-base font-bold leading-snug text-ink-primary group-hover:text-accent">
            {opportunity.title}
          </h3>
          {opportunity.verified && (
            <span
              className="mt-0.5 shrink-0 text-accent"
              title="إعلان مراجع وموثّق"
              aria-label="موثّق"
            >
              <BadgeCheck className="h-4 w-4" />
            </span>
          )}
        </div>

        {/* Role Band (البند) */}
        <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-elevated px-2.5 py-1 text-xs font-medium text-ink-primary">
          <Tag className="h-3.5 w-3.5 text-accent" />
          <span>{opportunity.roleBand}</span>
        </div>

        <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-ink-secondary sm:text-sm">
          {opportunity.summary}
        </p>
      </div>

      {/* Bottom Details & CTA */}
      <div className="mt-4 space-y-3 border-t border-subtle/80 pt-3.5">
        <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
          <div className="flex items-center gap-1.5 text-ink-secondary">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
            <span className="truncate">
              {opportunity.governorate} — {opportunity.district}
            </span>
          </div>
          <div className="flex items-center gap-1.5 font-semibold text-ink-primary">
            <Banknote className="h-3.5 w-3.5 shrink-0 text-accent" />
            <span className="num-tabular truncate">
              {formatSalaryRange(
                opportunity.salaryMin,
                opportunity.salaryMax,
                opportunity.currency
              )}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-ink-primary">
              {opportunity.employerOrWorkerName}
            </p>
            <p className="text-[11px] text-ink-muted">
              {opportunity.shiftHours} • {formatRelativeDate(opportunity.postedAt)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onSelect(opportunity)}
            className="calm-transition shrink-0 rounded-xl bg-accent-soft px-3.5 py-2 text-xs font-semibold text-accent hover:bg-accent hover:text-white"
          >
            التفاصيل
          </button>
        </div>
      </div>
    </article>
  );
}
