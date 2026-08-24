import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * The title / description / actions block every app page repeats. Keeps
 * heading sizes and spacing identical across the feed, overview, meetings,
 * tutors and saved views.
 */
export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  eyebrow?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'mb-6 flex flex-wrap items-end justify-between gap-4 md:mb-8',
        className,
      )}
    >
      <div className="min-w-0">
        {eyebrow && <p className="label-micro mb-1.5">{eyebrow}</p>}
        <h1 className="font-display text-2xl font-bold tracking-tight md:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}
