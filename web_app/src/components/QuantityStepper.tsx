import { Minus, Plus } from 'lucide-react';

export interface QuantityStepperProps {
  value: number;
  max: number;
  mode?: 'card' | 'cart';
  disabled?: boolean;
  onChange: (nextValue: number) => void;
  itemName?: string;
}

export function QuantityStepper({
  value,
  max,
  mode = 'card',
  disabled = false,
  onChange,
  itemName,
}: QuantityStepperProps) {
  const canDecrement = !disabled && (mode === 'card' ? value >= 1 : value > 1);
  const canIncrement = !disabled && value < max;

  const targetLabel = itemName ? ` ${itemName}` : '';

  return (
    <div
      role="group"
      aria-label={`Jumlah${targetLabel}`}
      className="inline-flex items-center rounded-[10px] border border-line bg-brand-soft"
    >
      <button
        type="button"
        disabled={!canDecrement}
        aria-label={`Kurangi jumlah${targetLabel}`}
        onClick={() => onChange(Math.max(0, value - 1))}
        className="grid h-10 w-10 place-items-center rounded-l-[10px] text-brand disabled:cursor-not-allowed disabled:text-mute/60 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand"
      >
        <Minus className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
      </button>

      <span
        aria-live="polite"
        className="min-w-7 px-1 text-center text-[14px] font-bold text-ink tabular-nums"
      >
        {value}
      </span>

      <button
        type="button"
        disabled={!canIncrement}
        aria-label={`Tambah jumlah${targetLabel}`}
        onClick={() => onChange(Math.min(max, value + 1))}
        className="grid h-10 w-10 place-items-center rounded-r-[10px] bg-brand text-white disabled:cursor-not-allowed disabled:bg-line disabled:text-mute focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <Plus className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
      </button>
    </div>
  );
}
