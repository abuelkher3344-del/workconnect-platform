import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Check,
  Clock,
  Inbox,
  Layers,
  PauseCircle,
  PlayCircle,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { SECTORS, SECTOR_LABELS } from '../../data/locations.seed';
import { apiRequest } from '../../services/apiClient';
import {
  countActiveOpportunityFilters,
  DEFAULT_OPPORTUNITY_FILTERS,
  searchAndFilterOpportunities,
} from '../../services/searchEngine';
import type { Opportunity, OpportunitySearchFilters } from '../../types';
import { FilterPanel } from '../search/FilterPanel';
import { SearchCommandBar } from '../search/SearchCommandBar';
import { Badge } from '../ui/Badge';
import { EmptyState } from '../ui/EmptyState';
import { StatStrip } from '../ui/StatStrip';
import { OpportunityCard } from './OpportunityCard';
import { OpportunityDetailModal } from './OpportunityDetailModal';
import { PublishOpportunityModal } from './PublishOpportunityModal';

interface OpportunitiesSectionProps {
  opportunities: Opportunity[];
  onAddOpportunity: (item: Opportunity) => void;
  onRefreshData: () => void;
  onGoToRegister: () => void;
}

interface WorkerApplicationItem {
  id: string;
  opportunityId: string;
  refCode: string;
  title: string;
  roleBand: string;
  governorate: string;
  employerName: string;
  note: string;
  status: 'submitted' | 'reviewed' | 'accepted' | 'rejected';
  createdAt: string;
}

interface ReceivedApplicationItem {
  id: string;
  opportunityId: string;
  opportunityRefCode: string;
  opportunityTitle: string;
  roleBand: string;
  workerSerial: number;
  workerName: string;
  workerPhone: string;
  workerGovernorate: string;
  workerSector: string;
  note: string;
  status: 'submitted' | 'reviewed' | 'accepted' | 'rejected';
  createdAt: string;
}

const APP_STATUS_LABELS: Record<string, { label: string; tone: 'neutral' | 'accent' | 'success' | 'warm' }> = {
  submitted: { label: 'قيد الانتظار', tone: 'neutral' },
  reviewed: { label: 'تمت المراجعة', tone: 'accent' },
  accepted: { label: 'مقبول', tone: 'success' },
  rejected: { label: 'مرفوض', tone: 'warm' },
};

export function OpportunitiesSection({
  opportunities,
  onAddOpportunity,
  onRefreshData,
  onGoToRegister,
}: OpportunitiesSectionProps) {
  const { user } = useAuth();
  const [filters, setFilters] = useState<OpportunitySearchFilters>(DEFAULT_OPPORTUNITY_FILTERS);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [selectedOpportunity, setSelectedOpportunity] = useState<Opportunity | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);

  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [myListings, setMyListings] = useState<Opportunity[]>([]);
  const [myApplications, setMyApplications] = useState<WorkerApplicationItem[]>([]);
  const [receivedApps, setReceivedApps] = useState<ReceivedApplicationItem[]>([]);

  const loadRoleWorkspace = useCallback(async () => {
    if (!user) return;
    try {
      const mineRes = await apiRequest<{ items: Opportunity[] }>('/opportunities/mine');
      setMyListings(mineRes.items);

      if (user.role === 'worker') {
        const appsRes = await apiRequest<{ items: WorkerApplicationItem[] }>('/applications/mine');
        setMyApplications(appsRes.items);
      } else if (user.role === 'employer' || user.role === 'admin') {
        const recRes = await apiRequest<{ items: ReceivedApplicationItem[] }>(
          '/applications/received'
        );
        setReceivedApps(recRes.items);
      }
    } catch {
      // Ignore if offline
    }
  }, [user]);

  useEffect(() => {
    if (workspaceOpen && user) {
      void loadRoleWorkspace();
    }
  }, [workspaceOpen, user, loadRoleWorkspace]);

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

  const handleToggleListingStatus = async (item: Opportunity) => {
    const nextStatus = item.status === 'paused' ? 'active' : 'paused';
    await apiRequest(`/opportunities/${item.id}`, {
      method: 'PATCH',
      body: { status: nextStatus },
    });
    await loadRoleWorkspace();
    onRefreshData();
  };

  const handleDeleteListing = async (id: string) => {
    await apiRequest(`/opportunities/${id}`, { method: 'DELETE' });
    await loadRoleWorkspace();
    onRefreshData();
  };

  const handleApplicationDecision = async (
    appId: string,
    status: 'reviewed' | 'accepted' | 'rejected'
  ) => {
    await apiRequest(`/applications/${appId}/status`, {
      method: 'PATCH',
      body: { status },
    });
    await loadRoleWorkspace();
  };

  return (
    <section className="space-y-6">
      {/* Header */}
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

        <div className="flex flex-wrap items-center gap-2">
          {user && (
            <button
              type="button"
              onClick={() => setWorkspaceOpen((prev) => !prev)}
              className={`calm-transition inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                workspaceOpen
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-subtle bg-elevated text-ink-primary hover:border-strong'
              }`}
            >
              <Inbox className="h-4 w-4" />
              <span>
                {user.role === 'worker' ? 'طلباتي وإعلاناتي' : 'إدارة إعلاناتي والمتقدمين'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (!user) {
                onGoToRegister();
                return;
              }
              setPublishOpen(true);
            }}
            className="calm-transition inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-accent-hover"
          >
            <Plus className="h-4 w-4" />
            <span>{user?.role === 'worker' ? 'نشر طلب عمل' : 'نشر فرصة / طلب'}</span>
          </button>
        </div>
      </div>

      {/* Role-Specific Workspace Panel (when logged in & toggled) */}
      {user && workspaceOpen && (
        <div className="space-y-4 rounded-2xl border border-accent/30 bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between border-b border-subtle pb-3">
            <h2 className="text-sm font-bold text-ink-primary">
              {user.role === 'worker'
                ? 'طلباتي المقدّمة ومنشوراتي'
                : 'إعلاناتي والطلبات الواردة من العمال'}
            </h2>
            <span className="num-tabular text-xs text-ink-muted">{user.serialLabel}</span>
          </div>

          {user.role === 'worker' ? (
            <div className="space-y-2.5">
              {myApplications.length === 0 ? (
                <p className="text-xs text-ink-muted">
                  لم تقدم على أي فرصة بعد. افتح تفاصيل أي وظيفة واضغط "تقديم طلب توظيف الآن".
                </p>
              ) : (
                myApplications.map((app) => {
                  const st = APP_STATUS_LABELS[app.status] ?? APP_STATUS_LABELS.submitted;
                  return (
                    <div
                      key={app.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-subtle bg-elevated/60 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-ink-primary">
                          {app.title} ({app.refCode})
                        </p>
                        <p className="text-[11px] text-ink-muted">
                          {app.employerName} • {app.governorate}
                        </p>
                      </div>
                      <Badge tone={st.tone}>{st.label}</Badge>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold text-ink-secondary">
                  إعلاناتي المنشورة ({myListings.length})
                </h3>
                {myListings.length === 0 ? (
                  <p className="text-xs text-ink-muted">لا توجد إعلانات منشورة لحسابك حالياً.</p>
                ) : (
                  myListings.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-subtle bg-elevated/60 px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink-primary">{item.title}</p>
                        <p className="text-[11px] text-ink-muted">
                          {item.refCode} • {item.status === 'paused' ? 'متوقف مؤقتاً' : 'نشط'}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleToggleListingStatus(item)}
                          className="rounded-lg border border-subtle bg-surface p-1.5 text-ink-secondary hover:text-accent"
                          title={item.status === 'paused' ? 'إعادة التفعيل' : 'إيقاف مؤقت'}
                        >
                          {item.status === 'paused' ? (
                            <PlayCircle className="h-4 w-4" />
                          ) : (
                            <PauseCircle className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteListing(item.id)}
                          className="rounded-lg border border-subtle bg-surface p-1.5 text-ink-secondary hover:text-rose-500"
                          title="حذف الإعلان"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-bold text-ink-secondary">
                  طلبات المتقدمين الواردة ({receivedApps.length})
                </h3>
                {receivedApps.length === 0 ? (
                  <p className="text-xs text-ink-muted">لا توجد طلبات واردة حتى الآن.</p>
                ) : (
                  receivedApps.map((app) => {
                    const st = APP_STATUS_LABELS[app.status] ?? APP_STATUS_LABELS.submitted;
                    return (
                      <div
                        key={app.id}
                        className="rounded-xl border border-subtle bg-elevated/60 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-ink-primary">
                            {app.workerName} (المستخدم #{app.workerSerial})
                          </span>
                          <Badge tone={st.tone}>{st.label}</Badge>
                        </div>
                        <p className="mt-1 text-[11px] text-ink-secondary">
                          على: {app.opportunityTitle} • هاتف:{' '}
                          <span className="num-tabular font-semibold">{app.workerPhone}</span> •{' '}
                          {app.workerGovernorate} ({SECTOR_LABELS[app.workerSector as keyof typeof SECTOR_LABELS] ?? app.workerSector})
                        </p>
                        {app.note && (
                          <p className="mt-1 rounded-lg bg-surface px-2.5 py-1.5 text-[11px] text-ink-secondary">
                            ملاحظة العامل: {app.note}
                          </p>
                        )}
                        <div className="mt-2 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleApplicationDecision(app.id, 'accepted')}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-700"
                          >
                            <Check className="h-3 w-3" />
                            <span>قبول</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleApplicationDecision(app.id, 'rejected')}
                            className="inline-flex items-center gap-1 rounded-lg border border-subtle bg-surface px-2.5 py-1 text-[11px] font-medium text-rose-600 hover:border-rose-300"
                          >
                            <X className="h-3 w-3" />
                            <span>رفض</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )}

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

      <SearchCommandBar
        query={filters.query}
        onQueryChange={(query) => setFilters((prev) => ({ ...prev, query }))}
        placeholder="ابحث بالمهنة (خباز، شلاع، عجان، وكيل، بادو)، البند، المحافظة، أو المرجع..."
        resultCount={filteredResults.length}
        totalCount={opportunities.length}
        activeFilterCount={activeFilterCount}
        onResetAll={resetFilters}
        onOpenMobileFilters={() => setMobileFilterOpen(true)}
      />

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
        onApplicationSubmitted={() => void loadRoleWorkspace()}
      />

      <PublishOpportunityModal
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        onPublish={(item) => {
          onAddOpportunity(item);
          void loadRoleWorkspace();
        }}
      />
    </section>
  );
}
