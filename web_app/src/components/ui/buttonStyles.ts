export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'sm';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-brand text-white hover:bg-brand/90 disabled:bg-line disabled:text-mute',
  secondary:
    'bg-white border border-line text-brand hover:bg-brand-soft/60 disabled:bg-ground disabled:text-mute',
  ghost:
    'bg-transparent text-ink hover:bg-ground disabled:text-mute',
  danger:
    'bg-white border border-line text-danger hover:bg-danger/5 disabled:bg-ground disabled:text-mute',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: 'min-h-11 px-5 text-[14px]',
  sm: 'min-h-10 px-4 text-[13px]',
};

export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}

export function buttonClasses({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
}: ButtonStyleOptions = {}): string {
  return [
    'inline-flex items-center justify-center gap-2 rounded-[10px] font-bold transition-transform duration-100 ease-out active:scale-[0.98] disabled:pointer-events-none disabled:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    fullWidth ? 'w-full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
}
