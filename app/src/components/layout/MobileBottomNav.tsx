import { Briefcase, Building2, CreditCard, Shield, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { NavSection } from './Navbar';

interface MobileBottomNavProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
}

export function MobileBottomNav({ activeSection, onSelectSection }: MobileBottomNavProps) {
  const { user } = useAuth();

  const items: Array<{ id: NavSection; label: string; icon: React.ReactNode }> = [
    { id: 'opportunities', label: 'الفرص', icon: <Briefcase className="h-5 w-5" /> },
    { id: 'projects', label: 'المشاريع', icon: <Building2 className="h-5 w-5" /> },
    { id: 'payments', label: 'الاشتراك', icon: <CreditCard className="h-5 w-5" /> },
    { id: 'register', label: user ? 'حسابي' : 'الدخول', icon: <UserPlus className="h-5 w-5" /> },
  ];

  if (user?.role === 'admin') {
    items.push({ id: 'admin', label: 'الإدارة', icon: <Shield className="h-5 w-5" /> });
  }

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-subtle bg-surface/95 px-2 pb-[max(0.45rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-md md:hidden"
      aria-label="شريط التنقل السفلي"
    >
      <div className={`grid gap-1 ${items.length === 5 ? 'grid-cols-5' : 'grid-cols-4'}`}>
        {items.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              className={`calm-transition flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium ${
                isActive ? 'bg-accent-soft text-accent' : 'text-ink-muted hover:text-ink-primary'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
