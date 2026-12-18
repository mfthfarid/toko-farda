import type { ButtonHTMLAttributes, ReactNode } from 'react';

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  children: ReactNode;
}

export function Chip({
  active = false,
  disabled,
  type = 'button',
  className = '',
  children,
  ...rest
}: ChipProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      aria-pressed={active}
      className={[
        'inline-flex min-h-10 shrink-0 items-center justify-center rounded-full border px-4 text-[13px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50',
        active
          ? 'border-brand bg-brand text-white'
          : 'border-line bg-white text-ink hover:bg-ground',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </button>
  );
}
