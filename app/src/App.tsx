import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { AdminSection } from './components/admin/AdminSection';
import { RegistrationSection } from './components/auth/RegistrationSection';
import { Footer } from './components/layout/Footer';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { Navbar, type NavSection } from './components/layout/Navbar';
import { OpportunitiesSection } from './components/opportunities/OpportunitiesSection';
import { PaymentsSection } from './components/payments/PaymentsSection';
import { ProjectsSection } from './components/projects/ProjectsSection';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { OPPORTUNITIES_SEED } from './data/opportunities.seed';
import { PROJECTS_SEED } from './data/projects.seed';
import { apiRequest } from './services/apiClient';
import type { Opportunity, ProjectForSale } from './types';

function PlatformShell() {
  const { user } = useAuth();
  const [activeSection, setActiveSection] = useState<NavSection>('opportunities');

  const [opportunities, setOpportunities] = useState<Opportunity[]>(OPPORTUNITIES_SEED);
  const [projects, setProjects] = useState<ProjectForSale[]>(PROJECTS_SEED);
  const [offlineFallback, setOfflineFallback] = useState(false);

  const loadFeedFromApi = useCallback(async () => {
    try {
      const [oppRes, prjRes] = await Promise.all([
        apiRequest<{ items: Opportunity[] }>('/opportunities', { auth: false }),
        apiRequest<{ items: ProjectForSale[] }>('/projects', { auth: false }),
      ]);
      setOpportunities(oppRes.items);
      setProjects(prjRes.items);
      setOfflineFallback(false);
    } catch {
      // Keep fast local seed data visible if backend server is offline
      setOfflineFallback(true);
    }
  }, []);

  useEffect(() => {
    void loadFeedFromApi();
  }, [loadFeedFromApi]);

  const navigateTo = (section: NavSection) => {
    if (section === 'admin' && user?.role !== 'admin') {
      setActiveSection('register');
      return;
    }
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink-primary">
      <Navbar
        activeSection={activeSection}
        onSelectSection={navigateTo}
        opportunitiesCount={opportunities.length}
        projectsCount={projects.length}
      />

      {offlineFallback && (
        <div className="border-b border-warm/30 bg-warm-soft px-4 py-2 text-xs text-warm">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-medium">
              <WifiOff className="h-3.5 w-3.5" />
              <span>
                تعذر الوصول إلى الخادم الخلفي حالياً — يتم عرض نسخة المعاينة المحلية. شغّل الخادم
                لتفعيل التسجيل والاشتراكات والتليجرام.
              </span>
            </span>
            <button
              type="button"
              onClick={() => void loadFeedFromApi()}
              className="inline-flex items-center gap-1 rounded-lg border border-warm/30 bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink-primary"
            >
              <RefreshCw className="h-3 w-3" />
              <span>إعادة المحاولة</span>
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {activeSection === 'opportunities' && (
          <OpportunitiesSection
            opportunities={opportunities}
            onAddOpportunity={(item) => setOpportunities((prev) => [item, ...prev])}
            onRefreshData={() => void loadFeedFromApi()}
            onGoToRegister={() => navigateTo('register')}
          />
        )}

        {activeSection === 'projects' && (
          <ProjectsSection
            projects={projects}
            onAddProject={(proj) => setProjects((prev) => [proj, ...prev])}
            onRefreshData={() => void loadFeedFromApi()}
            onGoToRegister={() => navigateTo('register')}
          />
        )}

        {activeSection === 'payments' && (
          <PaymentsSection onGoToRegister={() => navigateTo('register')} />
        )}

        {activeSection === 'register' && (
          <RegistrationSection onNavigateToSection={(sec) => navigateTo(sec)} />
        )}

        {activeSection === 'admin' && user?.role === 'admin' && (
          <AdminSection onListingsUpdated={() => void loadFeedFromApi()} />
        )}
      </main>

      <Footer />
      <MobileBottomNav activeSection={activeSection} onSelectSection={navigateTo} />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <PlatformShell />
      </AuthProvider>
    </ThemeProvider>
  );
}
