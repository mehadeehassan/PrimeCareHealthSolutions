import { Link } from '@/i18n/navigation';
import { ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

/**
 * Quiet breadcrumb trail. Last item is the current page (not a link).
 */
export function Breadcrumb({
  items,
  className,
  tone = 'light',
}: {
  items: BreadcrumbItem[];
  className?: string;
  tone?: 'light' | 'dark';
}) {
  const muted =
    tone === 'dark' ? 'text-white/60 hover:text-white' : 'text-ink-mute hover:text-teal-deep';
  const current = tone === 'dark' ? 'text-white/85' : 'text-ink';
  return (
    <nav
      aria-label="Breadcrumb"
      className={`flex flex-wrap items-center gap-1.5 text-[11px] font-medium ${className ?? ''}`}
    >
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`} className="inline-flex min-w-0 items-center gap-1.5">
          {index > 0 ? (
            <ChevronRight
              aria-hidden="true"
              className={`size-3 shrink-0 ${tone === 'dark' ? 'text-white/40' : 'text-ink-mute/60'}`}
            />
          ) : null}
          {item.href ? (
            <Link href={item.href} className={`min-w-0 truncate transition-colors ${muted}`}>
              {item.label}
            </Link>
          ) : (
            <span aria-current="page" className={`min-w-0 truncate ${current}`}>
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}
