import React from 'react';

export interface StatItem {
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ReactNode;
}

export function StatStrip({ items }: { items: StatItem[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="flex items-center gap-3 rounded-xl border border-subtle bg-surface px-3.5 py-3 shadow-card"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
            {item.icon}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs text-ink-muted">{item.label}</p>
            <p className="num-tabular text-base font-bold text-ink-primary sm:text-lg">
              {item.value}
            </p>
            {item.hint && <p className="truncate text-[11px] text-ink-secondary">{item.hint}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}
