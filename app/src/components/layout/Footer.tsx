import { ShieldCheck } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-12 border-t border-subtle bg-surface/60 pb-24 pt-6 md:pb-8">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-4 text-xs text-ink-muted sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-accent" />
          <span>منصة وصلة عمل (WorkConnect) — بنية معيارية آمنة جاهزة للويب والأندرويد (AAB)</span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <span>دعم كامل للغة العربية RTL</span>
          <span>•</span>
          <span>متوافقة مع سطح المكتب والتابلت والموبايل</span>
        </div>
      </div>
    </footer>
  );
}
