import {
  Briefcase,
  Building2,
  CreditCard,
  LogOut,
  Moon,
  Shield,
  Sun,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

export type NavSection = 'opportunities' | 'projects' | 'payments' | 'register' | 'admin';

interface NavbarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  opportunitiesCount: number;
  projectsCount: number;
}

const ROLE_LABELS: Record<string, string> = {
  worker: 'عامل',
  employer: 'صاحب عمل',
  admin: 'الإدارة',
};

export function Navbar({
  activeSection,
  onSelectSection,
  opportunitiesCount,
  projectsCount,
}: NavbarProps) {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();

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
      label: user ? 'حسابي' : 'الدخول والتسجيل',
      icon: <UserPlus className="h-4 w-4" />,
    },
  ];

  if (user?.role === 'admin') {
    navItems.push({
      id: 'admin',
      label: 'لوحة الإدارة',
      icon: <Shield className="h-4 w-4" />,
    });
  }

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

        {/* Desktop & Tablet Navigation */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="التنقل الرئيسي">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`calm-transition flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium ${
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
                      isActive ? 'bg-accent text-white' : 'bg-elevated text-ink-muted'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Actions: Authenticated User + Theme Toggle */}
        <div className="flex items-center gap-2">
          {user && (
            <div className="hidden items-center gap-2 rounded-xl border border-subtle bg-elevated/70 px-2.5 py-1.5 text-xs sm:flex">
              <button
                type="button"
                onClick={() => onSelectSection('register')}
                className="text-right hover:text-accent"
              >
                <span className="num-tabular font-bold text-ink-primary">{user.serialLabel}</span>
                <span className="mx-1 text-ink-muted">•</span>
                <span className="font-medium text-accent">{ROLE_LABELS[user.role] ?? user.role}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  logout();
                  if (activeSection === 'admin') onSelectSection('opportunities');
                }}
                className="rounded-lg p-1 text-ink-muted hover:bg-surface hover:text-rose-500"
                title="تسجيل الخروج"
                aria-label="تسجيل الخروج"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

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
                <span className="hidden lg:inline">الوضع الفاتح</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-accent" />
                <span className="hidden lg:inline">الوضع الداكن</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
