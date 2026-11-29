import { Breadcrumb, type BreadcrumbItem } from '@/components/shared/Breadcrumb';
import { Container } from '@/components/shared/Container';
import { cn } from 'cn';
import type { ReactNode } from 'react';

/**
 * Interior-page header. Distinct from the homepage hero and from in-section
 * headings: a ruled masthead with eyebrow + title + lede on the left and an
 * optional trailing slot (counts, CTA, meta rail) on the right. One header
 * shape for every public interior page keeps wayfinding consistent while the
 * body below each page keeps its own visual identity.
 */
export function PageHeader({
  eyebrow,
  title,
  lede,
  breadcrumbs,
  action,
  meta,
  tone = 'shell',
  align = 'split',
  className,
  id,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  lede?: ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  /** Trailing CTA, sits beside the title on wide screens. */
  action?: ReactNode;
  /** Secondary meta line under the lede (counts, chips...). */
  meta?: ReactNode;
  tone?: 'shell' | 'warm' | 'mint';
  align?: 'split' | 'center';
  className?: string;
  id?: string;
}) {
  const TONE = {
    shell: 'bg-white border-b border-line',
    warm: 'bg-warm border-b border-line',
    mint: 'bg-[#f1f8fb] border-b border-line',
  } as const;

  const centered = align === 'center';

  return (
    <header id={id} className={cn('relative', TONE[tone], className)}>
      <Container className={cn('py-10 sm:py-14', centered && 'mx-auto max-w-4xl text-center')}>
        {breadcrumbs?.length ? (
          <Breadcrumb items={breadcrumbs} className={cn('mb-5', centered && 'justify-center')} />
        ) : null}
        <div
          className={cn(
            !centered && action
              ? 'grid items-end gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-10'
              : '',
          )}
        >
          <div className={cn('min-w-0', centered && 'mx-auto')}>
            {eyebrow ? <p className="eyebrow mb-3">{eyebrow}</p> : null}
            <h1
              className={cn(
                'text-title font-semibold wrap-break-word',
                centered && 'mx-auto max-w-3xl',
              )}
            >
              {title}
            </h1>
            {lede ? (
              <p className={cn('section-lede mt-4', centered && 'mx-auto max-w-2xl')}>{lede}</p>
            ) : null}
            {meta ? (
              <div
                className={cn(
                  'mt-5 flex flex-wrap items-center gap-2.5',
                  centered && 'justify-center',
                )}
              >
                {meta}
              </div>
            ) : null}
          </div>
          {!centered && action ? <div className="shrink-0 pb-1">{action}</div> : null}
          {centered && action ? <div className="mt-6 flex justify-center">{action}</div> : null}
        </div>
      </Container>
    </header>
  );
}
