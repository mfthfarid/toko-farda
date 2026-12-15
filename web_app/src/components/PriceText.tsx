import { formatRupiah, type Rupiah } from '../utils/currency';

export interface PriceTextProps {
  amount: Rupiah;
  unitSuffix?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'text-[14px]',
  md: 'text-[16px]',
  lg: 'text-[22px]',
};

export function PriceText({
  amount,
  unitSuffix,
  size = 'md',
  className = '',
}: PriceTextProps) {
  return (
    <span className={['font-extrabold text-brand tabular-nums', SIZE_CLASSES[size], className].filter(Boolean).join(' ')}>
      {formatRupiah(amount)}
      {unitSuffix && (
        <span className="ml-1 text-[12px] font-medium text-mute">
          / {unitSuffix}
        </span>
      )}
    </span>
  );
}
