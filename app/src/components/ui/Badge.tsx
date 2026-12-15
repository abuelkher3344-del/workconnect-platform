import React from 'react';

export type BadgeTone = 'neutral' | 'accent' | 'warm' | 'success';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-elevated text-ink-secondary border-subtle',
  accent: 'bg-accent-soft text-accent border-accent/20',
  warm: 'bg-warm-soft text-warm border-warm/20',
  success:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50',
};

export function Badge({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5 ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
