import type { ButtonHTMLAttributes } from 'react';

export interface UnitPillProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  selected?: boolean;
  outOfStock?: boolean;
  compact?: boolean;
}

export function UnitPill({
  label,
  selected = false,
  outOfStock = false,
  compact = false,
  disabled,
  type = 'button',
  className = '',
  ...rest
}: UnitPillProps) {
  const isDisabled = Boolean(disabled || outOfStock);

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-pressed={selected}
      className={[
        'inline-flex min-h-10 max-w-full items-center justify-center rounded-full border text-[12px] font-bold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
        compact ? 'px-2.5 sm:px-3' : 'px-3',
        outOfStock
          ? 'cursor-not-allowed border-line bg-ground text-mute line-through opacity-70'
          : selected
            ? 'border-brand bg-brand-soft text-brand'
            : 'border-line bg-white text-ink hover:bg-ground',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {label}
    </button>
  );
}
