import { cn } from 'cn';
import type { ReactNode } from 'react';

/**
 * Shared type block for a section intro. Sections choose their own layout
 * around it (centered, split, inverted) — this only owns the type hierarchy.
 */
export function SectionHead({
  eyebrow,
  title,
  lede,
  action,
  align = 'start',
  tone = 'light',
  as: Tag = 'h2',
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  lede?: ReactNode;
  action?: ReactNode;
  align?: 'start' | 'center';
  tone?: 'light' | 'dark';
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
}) {
  const dark = tone === 'dark';
  return (
    <div
      className={cn(
        'section-head',
        align === 'center' && 'flex-col items-center text-center',
        className,
      )}
    >
      <div className={cn('min-w-0', align === 'center' && 'flex flex-col items-center')}>
        {eyebrow ? (
          <p className={cn('eyebrow mb-3', dark && 'text-teal-bright!')}>{eyebrow}</p>
        ) : null}
        <Tag className={cn('section-heading max-w-3xl', dark && 'text-white!')}>{title}</Tag>
        {lede ? (
          <p
            className={cn(
              'section-lede mt-4',
              align === 'center' && 'mx-auto',
              dark && 'text-white/70!',
            )}
          >
            {lede}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
