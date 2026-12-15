import { RotateCcw, X } from 'lucide-react';
import { GOVERNORATES, SECTORS } from '../../data/locations.seed';
import type {
  ListingIntent,
  OpportunitySearchFilters,
  SectorId,
  ShiftType,
  SortOption,
} from '../../types';

interface FilterPanelProps {
  filters: OpportunitySearchFilters;
  onChange: (next: OpportunitySearchFilters) => void;
  onReset: () => void;
  activeCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const QUICK_SALARY_RANGES = [
  { label: 'أي راتب', min: null, max: null },
  { label: '750 ألف+', min: 750000, max: null },
  { label: '1 مليون+', min: 1000000, max: null },
  { label: '1.5 مليون+', min: 1500000, max: null },
];

export function FilterPanel({
  filters,
  onChange,
  onReset,
  activeCount,
  mobileOpen,
  onCloseMobile,
}: FilterPanelProps) {
  const update = <K extends keyof OpportunitySearchFilters>(
    key: K,
    value: OpportunitySearchFilters[K]
  ) => {
    onChange({ ...filters, [key]: value });
  };

  const content = (
    <div className="space-y-5">
      <div className="flex items-center justify-between border-b border-subtle pb-3">
        <div>
          <h3 className="text-sm font-bold text-ink-primary">تصفية النتائج المترابطة</h3>
          <p className="text-[11px] text-ink-muted">تحديث فوري بدون إعادة تحميل</p>
        </div>
        <button
          type="button"
          onClick={onReset}
          disabled={activeCount === 0}
          className="calm-transition inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-accent hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>مسح</span>
        </button>
      </div>

      {/* Intent / Account Activity */}
      <div>
        <label className="mb-2 block text-xs font-semibold text-ink-secondary">
          نوع الطلب / النشاط
        </label>
        <div className="grid grid-cols-1 gap-1.5">
          {(
            [
              { id: 'all', label: 'جميع الفرص والطلبات' },
              { id: 'hiring', label: 'فرص عمل (أصحاب عمل)' },
              { id: 'seeking_work', label: 'عمال متاحون للعمل' },
            ] as Array<{ id: ListingIntent | 'all'; label: string }>
          ).map((opt) => {
            const active = filters.intent === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => update('intent', opt.id)}
                className={`calm-transition rounded-xl border px-3 py-2 text-right text-xs font-medium ${
                  active
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-subtle bg-elevated/50 text-ink-secondary hover:border-strong hover:text-ink-primary'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sector */}
      <div>
        <label htmlFor="filter-sector" className="mb-2 block text-xs font-semibold text-ink-secondary">
          القطاع المهني
        </label>
        <select
          id="filter-sector"
          value={filters.sector}
          onChange={(e) => update('sector', e.target.value as SectorId | 'all')}
          className="calm-transition w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2.5 text-xs font-medium text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
        >
          <option value="all">جميع القطاعات (مخابز، مطاعم، فنادق...)</option>
          {SECTORS.map((sector) => (
            <option key={sector.id} value={sector.id}>
              {sector.label}
            </option>
          ))}
        </select>
      </div>

      {/* Shift System */}
      <div>
        <label className="mb-2 block text-xs font-semibold text-ink-secondary">
          نظام الشفت والدوام
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'single_shift', label: 'شفت واحد' },
              { id: 'double_shift', label: 'شفتين' },
              { id: 'flexible', label: 'دوام مرن' },
            ] as Array<{ id: ShiftType | 'all'; label: string }>
          ).map((opt) => {
            const active = filters.shiftType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => update('shiftType', opt.id)}
                className={`calm-transition rounded-xl border px-2.5 py-2 text-center text-xs font-medium ${
                  active
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-subtle bg-elevated/50 text-ink-secondary hover:border-strong hover:text-ink-primary'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Governorate */}
      <div>
        <label
          htmlFor="filter-governorate"
          className="mb-2 block text-xs font-semibold text-ink-secondary"
        >
          المحافظة / المدينة
        </label>
        <select
          id="filter-governorate"
          value={filters.governorate}
          onChange={(e) => update('governorate', e.target.value)}
          className="calm-transition w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2.5 text-xs font-medium text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
        >
          <option value="all">كل المحافظات والمدن</option>
          {GOVERNORATES.map((gov) => (
            <option key={gov} value={gov}>
              {gov}
            </option>
          ))}
        </select>
      </div>

      {/* Salary Range */}
      <div>
        <label className="mb-2 block text-xs font-semibold text-ink-secondary">
          نطاق الراتب الشهري
        </label>
        <div className="mb-2 flex flex-wrap gap-1.5">
          {QUICK_SALARY_RANGES.map((preset) => {
            const isSelected = filters.minSalary === preset.min && filters.maxSalary === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  onChange({
                    ...filters,
                    minSalary: preset.min,
                    maxSalary: preset.max,
                  })
                }
                className={`calm-transition rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                  isSelected
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-subtle bg-elevated/60 text-ink-secondary hover:border-strong'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            step={50000}
            value={filters.minSalary ?? ''}
            onChange={(e) =>
              update('minSalary', e.target.value ? Number(e.target.value) : null)
            }
            placeholder="من (حد أدنى)"
            className="num-tabular w-full rounded-xl border border-subtle bg-elevated/70 px-2.5 py-2 text-xs text-ink-primary placeholder:text-ink-muted focus:border-accent focus:bg-surface focus:outline-none"
          />
          <input
            type="number"
            min={0}
            step={50000}
            value={filters.maxSalary ?? ''}
            onChange={(e) =>
              update('maxSalary', e.target.value ? Number(e.target.value) : null)
            }
            placeholder="إلى (حد أقصى)"
            className="num-tabular w-full rounded-xl border border-subtle bg-elevated/70 px-2.5 py-2 text-xs text-ink-primary placeholder:text-ink-muted focus:border-accent focus:bg-surface focus:outline-none"
          />
        </div>
      </div>

      {/* Sort */}
      <div>
        <label htmlFor="filter-sort" className="mb-2 block text-xs font-semibold text-ink-secondary">
          ترتيب النتائج
        </label>
        <select
          id="filter-sort"
          value={filters.sortBy}
          onChange={(e) => update('sortBy', e.target.value as SortOption)}
          className="calm-transition w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2.5 text-xs font-medium text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
        >
          <option value="newest">الأحدث نشراً</option>
          <option value="relevance">الأنسب للبحث</option>
          <option value="salary_desc">الأعلى راتباً</option>
          <option value="salary_asc">الأقل راتباً</option>
        </select>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:block lg:w-72 lg:shrink-0">
        <div className="sticky top-20 rounded-2xl border border-subtle bg-surface p-4 shadow-card">
          {content}
        </div>
      </aside>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-[2px] lg:hidden"
          onClick={onCloseMobile}
        >
          <div
            className="h-full w-full max-w-sm overflow-y-auto border-r border-subtle bg-surface p-5 shadow-soft"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-bold text-ink-primary">فلاتر البحث الموسع</span>
              <button
                type="button"
                onClick={onCloseMobile}
                className="rounded-lg border border-subtle bg-elevated p-1.5 text-ink-secondary"
                aria-label="إغلاق الفلاتر"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {content}
            <button
              type="button"
              onClick={onCloseMobile}
              className="mt-6 w-full rounded-xl bg-accent py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
            >
              تطبيق وعرض النتائج
            </button>
          </div>
        </div>
      )}
    </>
  );
}
