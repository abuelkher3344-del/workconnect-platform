import { useState } from 'react';
import { OPPORTUNITIES_SEED } from './data/opportunities.seed';
import { PROJECTS_SEED } from './data/projects.seed';
import { RegistrationSection } from './components/auth/RegistrationSection';
import { Footer } from './components/layout/Footer';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { Navbar, type NavSection } from './components/layout/Navbar';
import { OpportunitiesSection } from './components/opportunities/OpportunitiesSection';
import { PaymentsSection } from './components/payments/PaymentsSection';
import { ProjectsSection } from './components/projects/ProjectsSection';
import { ThemeProvider } from './context/ThemeContext';
import {
  loadCustomOpportunities,
  loadCustomProjects,
  loadRegisteredAccounts,
  saveCustomOpportunities,
  saveCustomProjects,
  saveRegisteredAccounts,
} from './services/storageService';
import type { Opportunity, ProjectForSale, RegisteredUserRecord } from './types';

function PlatformShell() {
  const [activeSection, setActiveSection] = useState<NavSection>('opportunities');

  const [opportunities, setOpportunities] = useState<Opportunity[]>(() => [
    ...loadCustomOpportunities(),
    ...OPPORTUNITIES_SEED,
  ]);

  const [projects, setProjects] = useState<ProjectForSale[]>(() => [
    ...loadCustomProjects(),
    ...PROJECTS_SEED,
  ]);

  const [registeredAccounts, setRegisteredAccounts] = useState<RegisteredUserRecord[]>(() =>
    loadRegisteredAccounts()
  );

  const handleAddOpportunity = (newItem: Opportunity) => {
    const customCurrent = loadCustomOpportunities();
    const updatedCustom = [newItem, ...customCurrent];
    saveCustomOpportunities(updatedCustom);
    setOpportunities([newItem, ...opportunities]);
  };

  const handleAddProject = (newProject: ProjectForSale) => {
    const customCurrent = loadCustomProjects();
    const updatedCustom = [newProject, ...customCurrent];
    saveCustomProjects(updatedCustom);
    setProjects([newProject, ...projects]);
  };

  const handleAccountRegistered = (record: RegisteredUserRecord) => {
    const updated = [record, ...registeredAccounts];
    saveRegisteredAccounts(updated);
    setRegisteredAccounts(updated);
  };

  const navigateTo = (section: NavSection) => {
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

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {activeSection === 'opportunities' && (
          <OpportunitiesSection
            opportunities={opportunities}
            onAddOpportunity={handleAddOpportunity}
            onGoToRegister={() => navigateTo('register')}
          />
        )}

        {activeSection === 'projects' && (
          <ProjectsSection
            projects={projects}
            onAddProject={handleAddProject}
            onGoToRegister={() => navigateTo('register')}
          />
        )}

        {activeSection === 'payments' && <PaymentsSection />}

        {activeSection === 'register' && (
          <RegistrationSection
            registeredAccounts={registeredAccounts}
            onAccountRegistered={handleAccountRegistered}
          />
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
      <PlatformShell />
    </ThemeProvider>
  );
}
