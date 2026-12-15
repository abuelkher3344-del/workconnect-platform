import { Building2, MapPin, Maximize2, TrendingUp, Users } from 'lucide-react';
import { SECTOR_LABELS, SHIFT_LABELS } from '../../data/locations.seed';
import { formatMoney, formatRelativeDate } from '../../services/formatters';
import type { ProjectForSale } from '../../types';
import { Badge } from '../ui/Badge';

interface ProjectCardProps {
  project: ProjectForSale;
  onSelect: (project: ProjectForSale) => void;
}

export function ProjectCard({ project, onSelect }: ProjectCardProps) {
  return (
    <article className="calm-transition flex flex-col justify-between rounded-2xl border border-subtle bg-surface p-5 shadow-card hover:border-strong hover:shadow-soft">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="warm">
              {project.status === 'negotiable' ? 'قابل للتفاوض' : 'متاح للبيع'}
            </Badge>
            <Badge tone="neutral">{SECTOR_LABELS[project.sector]}</Badge>
          </div>
          <span className="num-tabular text-[11px] font-medium text-ink-muted">
            {project.refCode}
          </span>
        </div>

        <h3 className="mt-3 text-base font-bold leading-snug text-ink-primary">
          {project.title}
        </h3>

        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-secondary sm:text-sm">
          {project.summary}
        </p>

        {/* Key Metrics Grid */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-subtle/80 bg-elevated/60 p-3 text-xs">
          <div>
            <p className="text-[11px] text-ink-muted">السعر المطلوب</p>
            <p className="num-tabular mt-0.5 text-sm font-bold text-accent">
              {formatMoney(project.askingPrice, project.currency)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-ink-muted">تقدير الصافي الشهري</p>
            <p className="mt-0.5 flex items-center gap-1 font-semibold text-ink-primary">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="truncate">{project.monthlyRevenueEstimate}</span>
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-ink-secondary">
            <Maximize2 className="h-3.5 w-3.5 text-ink-muted" />
            <span className="num-tabular">المساحة: {project.areaSqm} م²</span>
          </div>
          <div className="flex items-center gap-1.5 text-ink-secondary">
            <Users className="h-3.5 w-3.5 text-ink-muted" />
            <span className="num-tabular">
              الطاقة: {project.staffCapacity} عامل ({SHIFT_LABELS[project.shiftOperation]})
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-subtle/80 pt-3.5">
        <div className="min-w-0">
          <p className="flex items-center gap-1 truncate text-xs font-medium text-ink-primary">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
            <span>
              {project.governorate} — {project.district}
            </span>
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-muted">
            <Building2 className="h-3 w-3" />
            <span>
              {project.ownerName} • {formatRelativeDate(project.postedAt)}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSelect(project)}
          className="calm-transition shrink-0 rounded-xl bg-accent-soft px-3.5 py-2 text-xs font-semibold text-accent hover:bg-accent hover:text-white"
        >
          تفاصيل المشروع
        </button>
      </div>
    </article>
  );
}
