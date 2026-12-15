import { useState } from 'react';
import { Building2, CheckCircle2, MapPin, Maximize2, TrendingUp, Users } from 'lucide-react';
import { SECTOR_LABELS, SHIFT_LABELS } from '../../data/locations.seed';
import { formatMoney, formatRelativeDate } from '../../services/formatters';
import type { ProjectForSale } from '../../types';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';

interface ProjectDetailModalProps {
  project: ProjectForSale | null;
  onClose: () => void;
  onGoToRegister: () => void;
}

export function ProjectDetailModal({
  project,
  onClose,
  onGoToRegister,
}: ProjectDetailModalProps) {
  const [requested, setRequested] = useState(false);

  if (!project) return null;

  const handleClose = () => {
    setRequested(false);
    onClose();
  };

  return (
    <Modal
      open={Boolean(project)}
      onClose={handleClose}
      title={project.title}
      subtitle={`مرجع المشروع: ${project.refCode} • نُشر ${formatRelativeDate(project.postedAt)}`}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          <Badge tone="warm">
            {project.status === 'negotiable' ? 'قابل للتفاوض' : 'متاح للبيع'}
          </Badge>
          <Badge tone="neutral">{SECTOR_LABELS[project.sector]}</Badge>
          <Badge tone="accent">{SHIFT_LABELS[project.shiftOperation]}</Badge>
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-xl border border-subtle bg-elevated/60 p-4 sm:grid-cols-2">
          <div>
            <p className="text-[11px] text-ink-muted">السعر المطلوب</p>
            <p className="num-tabular text-base font-bold text-accent">
              {formatMoney(project.askingPrice, project.currency)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-ink-muted">تقدير الدخل الصافي الشهري</p>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-ink-primary">
              <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>{project.monthlyRevenueEstimate}</span>
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-ink-secondary">
            <MapPin className="h-4 w-4 text-accent" />
            <span>
              {project.governorate} — {project.district}
            </span>
          </div>
          <div className="flex items-center gap-4 text-sm text-ink-secondary">
            <span className="num-tabular flex items-center gap-1">
              <Maximize2 className="h-4 w-4 text-accent" />
              {project.areaSqm} م²
            </span>
            <span className="num-tabular flex items-center gap-1">
              <Users className="h-4 w-4 text-accent" />
              {project.staffCapacity} عامل
            </span>
          </div>
        </div>

        <div>
          <h4 className="mb-1.5 flex items-center gap-2 text-sm font-bold text-ink-primary">
            <Building2 className="h-4 w-4 text-accent" />
            <span>المالك / الجهة العارضة: {project.ownerName}</span>
          </h4>
          <p className="text-sm leading-relaxed text-ink-secondary">{project.summary}</p>
        </div>

        <div>
          <h4 className="mb-2 text-sm font-bold text-ink-primary">التجهيزات والأصول المشمولة</h4>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {project.includedAssets.map((asset) => (
              <li key={asset} className="flex items-start gap-2 text-sm text-ink-secondary">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <span>{asset}</span>
              </li>
            ))}
          </ul>
        </div>

        {requested && (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-sm text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
            تم تسجيل طلب معاينة للمشروع ({project.refCode}). سيتواصل فريق الإدارة معك لترتيب المعاينة المباشرة مع المالك.
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2.5 border-t border-subtle pt-4">
          <button
            type="button"
            onClick={() => {
              handleClose();
              onGoToRegister();
            }}
            className="calm-transition rounded-xl border border-subtle bg-elevated px-4 py-2.5 text-xs font-semibold text-ink-primary hover:border-strong"
          >
            تسجيل حساب صاحب عمل
          </button>
          <button
            type="button"
            onClick={() => setRequested(true)}
            className="calm-transition rounded-xl bg-accent px-5 py-2.5 text-xs font-semibold text-white hover:bg-accent-hover"
          >
            {requested ? 'تم إرسال طلب المعاينة ✓' : 'طلب معاينة والتواصل'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
