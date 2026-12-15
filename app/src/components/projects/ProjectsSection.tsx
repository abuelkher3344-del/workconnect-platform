import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { GOVERNORATES, SECTORS } from '../../data/locations.seed';
import {
  countActiveProjectFilters,
  DEFAULT_PROJECT_FILTERS,
  searchAndFilterProjects,
} from '../../services/searchEngine';
import type { ProjectForSale, ProjectSearchFilters, ProjectSortOption, SectorId } from '../../types';
import { SearchCommandBar } from '../search/SearchCommandBar';
import { EmptyState } from '../ui/EmptyState';
import { ProjectCard } from './ProjectCard';
import { ProjectDetailModal } from './ProjectDetailModal';
import { PublishProjectModal } from './PublishProjectModal';

interface ProjectsSectionProps {
  projects: ProjectForSale[];
  onAddProject: (project: ProjectForSale) => void;
  onGoToRegister: () => void;
}

export function ProjectsSection({
  projects,
  onAddProject,
  onGoToRegister,
}: ProjectsSectionProps) {
  const [filters, setFilters] = useState<ProjectSearchFilters>(DEFAULT_PROJECT_FILTERS);
  const [selectedProject, setSelectedProject] = useState<ProjectForSale | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);

  const activeCount = useMemo(() => countActiveProjectFilters(filters), [filters]);
  const filteredProjects = useMemo(
    () => searchAndFilterProjects(projects, filters),
    [projects, filters]
  );

  const resetFilters = () => setFilters(DEFAULT_PROJECT_FILTERS);

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-subtle bg-surface p-5 shadow-card sm:flex-row sm:items-center sm:p-6">
        <div>
          <span className="inline-block rounded-full bg-warm-soft px-3 py-1 text-xs font-semibold text-warm">
            قسم أصحاب العمل والمستثمرين
          </span>
          <h1 className="mt-2 text-xl font-bold tracking-tight text-ink-primary sm:text-2xl">
            المشاريع والمنشآت المعروضة للبيع
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
            تصفح المشاريع القائمة والجاهزة للتشغيل (أفران صمون، مخابز، مطاعم، فنادق، شركات خدمات)
            مع تفاصيل الأصول، المساحة، والدخل التقديري، أو أضف مشروعك للبيع بسهولة.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPublishOpen(true)}
          className="calm-transition inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-accent-hover"
        >
          <Plus className="h-4 w-4" />
          <span>إضافة مشروع للبيع</span>
        </button>
      </div>

      {/* Instant Search */}
      <SearchCommandBar
        query={filters.query}
        onQueryChange={(query) => setFilters((prev) => ({ ...prev, query }))}
        placeholder="ابحث عن مشروع للبيع (فرن صمون، مطعم، فندق، المنطقة، أو المرجع WC-PRJ-201)..."
        resultCount={filteredProjects.length}
        totalCount={projects.length}
        activeFilterCount={activeCount}
        onResetAll={resetFilters}
      />

      {/* Horizontal Filter Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-subtle bg-surface p-4 shadow-card sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink-secondary">القطاع</label>
          <select
            value={filters.sector}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, sector: e.target.value as SectorId | 'all' }))
            }
            className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-xs font-medium text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
          >
            <option value="all">جميع القطاعات</option>
            {SECTORS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-ink-secondary">المحافظة</label>
          <select
            value={filters.governorate}
            onChange={(e) => setFilters((prev) => ({ ...prev, governorate: e.target.value }))}
            className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-xs font-medium text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
          >
            <option value="all">كل المحافظات</option>
            {GOVERNORATES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-ink-secondary">
            سقف السعر الأقصى
          </label>
          <input
            type="number"
            min={0}
            step={5000000}
            value={filters.maxPrice ?? ''}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                maxPrice: e.target.value ? Number(e.target.value) : null,
              }))
            }
            placeholder="مثال: 100000000"
            className="num-tabular w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-xs text-ink-primary placeholder:text-ink-muted focus:border-accent focus:bg-surface focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-ink-secondary">
            ترتيب النتائج
          </label>
          <select
            value={filters.sortBy}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, sortBy: e.target.value as ProjectSortOption }))
            }
            className="w-full rounded-xl border border-subtle bg-elevated/70 px-3 py-2 text-xs font-medium text-ink-primary focus:border-accent focus:bg-surface focus:outline-none"
          >
            <option value="newest">الأحدث نشراً</option>
            <option value="relevance">الأنسب للبحث</option>
            <option value="price_asc">الأقل سعراً</option>
            <option value="price_desc">الأعلى سعراً</option>
          </select>
        </div>
      </div>

      {/* Results Grid */}
      {filteredProjects.length === 0 ? (
        <EmptyState
          title="لا توجد مشاريع مطابقة للبحث الحالي"
          description="جرّب توسيع سقف السعر أو اختيار محافظة أخرى أو مسح الفلاتر."
          onReset={resetFilters}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onSelect={setSelectedProject}
            />
          ))}
        </div>
      )}

      <ProjectDetailModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
        onGoToRegister={onGoToRegister}
      />

      <PublishProjectModal
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        onPublish={onAddProject}
      />
    </section>
  );
}
