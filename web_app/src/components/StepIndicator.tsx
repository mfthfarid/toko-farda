import { Check } from 'lucide-react';

export interface StepIndicatorProps {
  currentStep: 1 | 2;
}

const STEPS = [
  { number: 1, label: 'Alamat Pengiriman' },
  { number: 2, label: 'Pembayaran' },
] as const;

export function StepIndicator({ currentStep }: StepIndicatorProps) {
  return (
    <nav aria-label="Langkah checkout" className="flex items-center gap-2 text-[13px] font-bold">
      {STEPS.map((step, index) => {
        const isDone = step.number < currentStep;
        const isActive = step.number === currentStep;

        return (
          <div
            key={step.number}
            className={[
              'flex items-center gap-2',
              index === 0 ? 'shrink-0' : 'flex-1',
            ].join(' ')}
          >
            {index > 0 && (
              <span
                aria-hidden="true"
                className={[
                  'h-[2px] flex-1 rounded-full',
                  isDone || isActive ? 'bg-brand' : 'bg-line',
                ].join(' ')}
              />
            )}
            <span
              aria-current={isActive ? 'step' : undefined}
              className={[
                'inline-flex shrink-0 items-center gap-1.5',
                isActive ? 'text-brand' : isDone ? 'text-ink' : 'text-mute',
              ].join(' ')}
            >
              <span
                className={[
                  'grid h-6 w-6 place-items-center rounded-full text-[12px] font-extrabold',
                  isDone
                    ? 'bg-brand text-white'
                    : isActive
                      ? 'border-2 border-brand bg-brand-soft text-brand'
                      : 'border border-line bg-white text-mute',
                ].join(' ')}
              >
                {isDone ? (
                  <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                ) : (
                  step.number
                )}
              </span>
              <span>{step.label}</span>
            </span>
          </div>
        );
      })}
    </nav>
  );
}
