import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';

interface SearchCommandBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  placeholder: string;
  resultCount: number;
  totalCount: number;
  activeFilterCount: number;
  onResetAll: () => void;
  onOpenMobileFilters?: () => void;
}

export function SearchCommandBar({
  query,
  onQueryChange,
  placeholder,
  resultCount,
  totalCount,
  activeFilterCount,
  onResetAll,
  onOpenMobileFilters,
}: SearchCommandBarProps) {
  return (
    <div className="rounded-2xl border border-subtle bg-surface p-3.5 shadow-card sm:p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={placeholder}
            className="calm-transition w-full rounded-xl border border-subtle bg-elevated/70 py-2.5 pl-10 pr-10 text-sm text-ink-primary placeholder:text-ink-muted focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/15"
            aria-label="البحث السريع"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              className="calm-transition absolute left-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-muted hover:bg-elevated hover:text-ink-primary"
              aria-label="مسح نص البحث"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex items-center justify-between gap-2 sm:justify-end">
          {onOpenMobileFilters && (
            <button
              type="button"
              onClick={onOpenMobileFilters}
              className="calm-transition inline-flex items-center gap-2 rounded-xl border border-subtle bg-elevated px-3.5 py-2.5 text-sm font-medium text-ink-primary hover:border-strong lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4 text-accent" />
              <span>الفلاتر</span>
              {activeFilterCount > 0 && (
                <span className="num-tabular flex h-5 min-w-[20px] items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-semibold text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          )}

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onResetAll}
              className="calm-transition inline-flex items-center gap-1.5 rounded-xl border border-subtle bg-elevated px-3 py-2.5 text-xs font-medium text-ink-secondary hover:border-strong hover:text-ink-primary"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>مسح الفلاتر ({activeFilterCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Result Counter */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-subtle/80 pt-2.5 text-xs text-ink-secondary">
        <p>
          عرض <span className="num-tabular font-bold text-ink-primary">{resultCount}</span> من أصل{' '}
          <span className="num-tabular font-semibold text-ink-primary">{totalCount}</span> نتيجة مطابقة
        </p>
        <p className="text-[11px] text-ink-muted">
          بحث فوري يدعم المهن، البند الوظيفي، المحافظة، والرقم المرجعي
        </p>
      </div>
    </div>
  );
}
