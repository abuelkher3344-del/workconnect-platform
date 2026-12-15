import { Briefcase, Building2, CreditCard, Moon, Sun, UserPlus } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export type NavSection = 'opportunities' | 'projects' | 'payments' | 'register';

interface NavbarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  opportunitiesCount: number;
  projectsCount: number;
}

export function Navbar({
  activeSection,
  onSelectSection,
  opportunitiesCount,
  projectsCount,
}: NavbarProps) {
  const { theme, toggleTheme } = useTheme();

  const navItems: Array<{
    id: NavSection;
    label: string;
    badge?: number;
    icon: React.ReactNode;
  }> = [
    {
      id: 'opportunities',
      label: 'استكشاف الفرص',
      badge: opportunitiesCount,
      icon: <Briefcase className="h-4 w-4" />,
    },
    {
      id: 'projects',
      label: 'مشاريع للبيع',
      badge: projectsCount,
      icon: <Building2 className="h-4 w-4" />,
    },
    {
      id: 'payments',
      label: 'الاشتراكات والدفع',
      icon: <CreditCard className="h-4 w-4" />,
    },
    {
      id: 'register',
      label: 'التسجيل والحساب',
      icon: <UserPlus className="h-4 w-4" />,
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-subtle bg-surface/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Brand Identity */}
        <button
          type="button"
          onClick={() => onSelectSection('opportunities')}
          className="flex items-center gap-2.5 text-right focus:outline-none"
        >
          <img
            src="./icons/icon-192.svg"
            alt="شعار وصلة عمل"
            className="h-9 w-9 rounded-xl shadow-sm"
          />
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-base font-bold tracking-tight text-ink-primary">
                وصلة عمل
              </span>
              <span className="hidden rounded-md bg-accent-soft px-1.5 py-0.5 text-[10px] font-semibold text-accent sm:inline-block">
                WorkConnect
              </span>
            </div>
            <p className="hidden text-[11px] text-ink-muted sm:block">
              ربط الكفاءات وأصحاب العمل والمشاريع
            </p>
          </div>
        </button>

        {/* Desktop & Tablet Primary Navigation */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="التنقل الرئيسي">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`calm-transition flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium ${
                  isActive
                    ? 'bg-accent-soft text-accent'
                    : 'text-ink-secondary hover:bg-elevated hover:text-ink-primary'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {typeof item.badge === 'number' && (
                  <span
                    className={`num-tabular rounded-full px-1.5 py-0.2 text-[11px] font-semibold ${
                      isActive
                        ? 'bg-accent text-white'
                        : 'bg-elevated text-ink-muted'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Actions: Theme Toggle */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="calm-transition flex items-center gap-2 rounded-xl border border-subtle bg-elevated px-3 py-2 text-xs font-medium text-ink-primary hover:border-strong sm:text-sm"
            aria-label={theme === 'dark' ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن'}
            title={theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن'}
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-4 w-4 text-warm" />
                <span className="hidden sm:inline">الوضع الفاتح</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-accent" />
                <span className="hidden sm:inline">الوضع الداكن</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
