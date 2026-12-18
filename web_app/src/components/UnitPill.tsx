import type { ButtonHTMLAttributes } from 'react';

export interface UnitPillProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  selected?: boolean;
  outOfStock?: boolean;
}

export function UnitPill({
  label,
  selected = false,
  outOfStock = false,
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
        'inline-flex min-h-10 items-center justify-center rounded-full border px-3 text-[12px] font-bold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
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
