import type { ReactNode } from 'react';

export interface BannerProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
  headingLevel?: 1 | 2 | 3;
}

export function Banner({
  title,
  subtitle,
  action,
  icon,
  className = '',
  headingLevel = 2,
}: BannerProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <section
      style={{ background: 'var(--gradient-banner)' }}
      className={[
        'rounded-[12px] border border-line p-5 sm:p-6',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          {icon && (
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] bg-brand text-white">
              {icon}
            </div>
          )}
          <div className="min-w-0">
            <Heading className="text-[18px] font-extrabold leading-6 text-ink sm:text-[22px] sm:leading-7">
              {title}
            </Heading>
            {subtitle && (
              <p className="mt-1 text-[13px] leading-5 text-mute sm:text-[14px]">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </section>
  );
}
