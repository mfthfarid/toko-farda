import type { ReactNode } from 'react';

export type BadgeVariant = 'info' | 'amber' | 'muted';

export interface BadgeProps {
  variant?: BadgeVariant;
  dot?: boolean;
  className?: string;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  info: 'bg-brand-soft text-brand',
  amber: 'bg-accent/15 text-accent-ink',
  muted: 'border border-line bg-ground text-mute',
};

export function Badge({
  variant = 'info',
  dot = false,
  className = '',
  children,
}: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1 text-[12px] font-semibold leading-none',
        VARIANT_CLASSES[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={[
            'h-1.5 w-1.5 rounded-full',
            variant === 'amber'
              ? 'bg-accent'
              : variant === 'info'
                ? 'bg-brand'
                : 'bg-mute',
          ].join(' ')}
        />
      )}
      <span>{children}</span>
    </span>
  );
}
