import { useMemo, useState } from 'react';
import { Briefcase, Clock, Layers, Plus, Users } from 'lucide-react';
import { SECTORS } from '../../data/locations.seed';
import {
  countActiveOpportunityFilters,
  DEFAULT_OPPORTUNITY_FILTERS,
  searchAndFilterOpportunities,
} from '../../services/searchEngine';
import type { Opportunity, OpportunitySearchFilters } from '../../types';
import { FilterPanel } from '../search/FilterPanel';
import { SearchCommandBar } from '../search/SearchCommandBar';
import { EmptyState } from '../ui/EmptyState';
import { StatStrip } from '../ui/StatStrip';
import { OpportunityCard } from './OpportunityCard';
import { OpportunityDetailModal } from './OpportunityDetailModal';
import { PublishOpportunityModal } from './PublishOpportunityModal';

interface OpportunitiesSectionProps {
  opportunities: Opportunity[];
  onAddOpportunity: (item: Opportunity) => void;
  onGoToRegister: () => void;
}

export function OpportunitiesSection({
  opportunities,
  onAddOpportunity,
  onGoToRegister,
}: OpportunitiesSectionProps) {
  const [filters, setFilters] = useState<OpportunitySearchFilters>(DEFAULT_OPPORTUNITY_FILTERS);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [selectedOpportunity, setSelectedOpportunity] = useState<Opportunity | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);

  const activeFilterCount = useMemo(() => countActiveOpportunityFilters(filters), [filters]);

  const filteredResults = useMemo(
    () => searchAndFilterOpportunities(opportunities, filters),
    [opportunities, filters]
  );

  const stats = useMemo(() => {
    const hiringCount = opportunities.filter((o) => o.intent === 'hiring').length;
    const workersCount = opportunities.filter((o) => o.intent === 'seeking_work').length;
    const doubleShiftCount = opportunities.filter((o) => o.shiftType === 'double_shift').length;
    return [
      {
        label: 'إجمالي الفرص والطلبات',
        value: opportunities.length,
        hint: 'تحديث لحظي ومباشر',
        icon: <Briefcase className="h-5 w-5" />,
      },
      {
        label: 'وظائف أصحاب العمل',
        value: hiringCount,
        hint: 'مخابز، مطاعم، فنادق، شركات',
        icon: <Layers className="h-5 w-5" />,
      },
      {
        label: 'عمال متاحون للعمل',
        value: workersCount,
        hint: 'جاهزون للمباشرة الفورية',
        icon: <Users className="h-5 w-5" />,
      },
      {
        label: 'فرص نظام الشفتين',
        value: doubleShiftCount,
        hint: 'مقابل شفت واحد ودوام مرن',
        icon: <Clock className="h-5 w-5" />,
      },
    ];
  }, [opportunities]);

  const resetFilters = () => setFilters(DEFAULT_OPPORTUNITY_FILTERS);

  return (
    <section className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-subtle bg-surface p-5 shadow-card sm:flex-row sm:items-center sm:p-6">
        <div>
          <span className="inline-block rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
            لوحة الفرص والوظائف المباشرة
          </span>
          <h1 className="mt-2 text-xl font-bold tracking-tight text-ink-primary sm:text-2xl">
            استكشف فرص العمل والعمال المتاحين بوضوح وسرعة
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
            اعثر على الكفاءات والوظائف في المخابز، أفران الصمون، المطاعم، الفنادق والشركات مع
            تفاصيل البند الوظيفي، نظام الشفت (شفت أو شفتين)، والراتب المتوقع.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPublishOpen(true)}
          className="calm-transition inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-accent-hover"
        >
          <Plus className="h-4 w-4" />
          <span>نشر فرصة / طلب</span>
        </button>
      </div>

      {/* Quick KPI Strip */}
      <StatStrip items={stats} />

      {/* Quick Sector Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setFilters((prev) => ({ ...prev, sector: 'all' }))}
          className={`calm-transition shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium ${
            filters.sector === 'all'
              ? 'border-accent bg-accent text-white'
              : 'border-subtle bg-surface text-ink-secondary hover:border-strong hover:text-ink-primary'
          }`}
        >
          كل القطاعات
        </button>
        {SECTORS.map((sector) => {
          const active = filters.sector === sector.id;
          return (
            <button
              key={sector.id}
              type="button"
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  sector: prev.sector === sector.id ? 'all' : sector.id,
                }))
              }
              className={`calm-transition shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium ${
                active
                  ? 'border-accent bg-accent text-white'
                  : 'border-subtle bg-surface text-ink-secondary hover:border-strong hover:text-ink-primary'
              }`}
            >
              {sector.label}
            </button>
          );
        })}
      </div>

      {/* Expanded Instant Search Bar */}
      <SearchCommandBar
        query={filters.query}
        onQueryChange={(query) => setFilters((prev) => ({ ...prev, query }))}
        placeholder="ابحث بالمهنة، البند، القطاع (صمون، مطعم، فندق)، المحافظة، أو المرجع WC-JOB-1001..."
        resultCount={filteredResults.length}
        totalCount={opportunities.length}
        activeFilterCount={activeFilterCount}
        onResetAll={resetFilters}
        onOpenMobileFilters={() => setMobileFilterOpen(true)}
      />

      {/* Main Content Layout: Filter Sidebar + Results Grid */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <FilterPanel
          filters={filters}
          onChange={setFilters}
          onReset={resetFilters}
          activeCount={activeFilterCount}
          mobileOpen={mobileFilterOpen}
          onCloseMobile={() => setMobileFilterOpen(false)}
        />

        <div className="min-w-0 flex-1">
          {filteredResults.length === 0 ? (
            <EmptyState
              title="لم نجد فرصاً مطابقة لخيارات البحث الحالية"
              description="جرّب تخفيف بعض الفلاتر مثل نطاق الراتب أو نظام الشفت، أو امسح البحث لعرض جميع الفرص المتاحة."
              onReset={resetFilters}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredResults.map((item) => (
                <OpportunityCard
                  key={item.id}
                  opportunity={item}
                  onSelect={setSelectedOpportunity}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <OpportunityDetailModal
        opportunity={selectedOpportunity}
        onClose={() => setSelectedOpportunity(null)}
        onGoToRegister={onGoToRegister}
      />

      <PublishOpportunityModal
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        onPublish={onAddOpportunity}
      />
    </section>
  );
}
