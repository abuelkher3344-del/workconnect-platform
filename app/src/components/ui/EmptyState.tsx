import { RotateCcw, SearchX } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  onReset?: () => void;
  resetLabel?: string;
}

export function EmptyState({
  title,
  description,
  onReset,
  resetLabel = 'مسح جميع الفلاتر',
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-strong bg-surface px-6 py-12 text-center shadow-card">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-elevated text-ink-muted">
        <SearchX className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-ink-primary">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-ink-secondary">{description}</p>
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="calm-transition mt-5 inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white hover:bg-accent-hover"
        >
          <RotateCcw className="h-4 w-4" />
          <span>{resetLabel}</span>
        </button>
      )}
    </div>
  );
}
