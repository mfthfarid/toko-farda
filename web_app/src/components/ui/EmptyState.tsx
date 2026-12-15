import type { ReactNode } from 'react';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[12px] border border-line bg-white px-6 py-10 text-center">
      {icon && (
        <div className="mb-3 grid h-12 w-12 place-items-center rounded-[10px] bg-brand-soft text-brand">
          {icon}
        </div>
      )}
      <h2 className="text-[16px] font-bold text-ink">{title}</h2>
      {description && (
        <p className="mt-1.5 max-w-[340px] text-[13px] leading-5 text-mute">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
