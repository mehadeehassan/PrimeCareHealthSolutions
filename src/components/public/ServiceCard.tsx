import { SmartImage } from '@/components/shared/SmartImage';
import { Link } from '@/i18n/navigation';
import { pickLocalized } from '@/lib/localized';
import type { Locale, Service } from '@/lib/types';
import { ArrowUpRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

/**
 * Services are editorial rows, not cards — the one content type on the site
 * that is presented as running copy.
 *
 * - `compact`: numbered hairline row (homepage "Diagnostic services")
 * - `editorial`: image + copy row (services index)
 */
export function ServiceCard({
  service,
  locale,
  layout = 'compact',
  index,
}: {
  service: Service;
  locale: Locale;
  layout?: 'compact' | 'editorial';
  index?: number;
}) {
  const t = useTranslations('services');
  const title = pickLocalized(service.title, locale, t('notFound'));
  const description = pickLocalized(service.shortDescription, locale);
  const href = `/services/${service.slug}`;
  const number = index != null ? String(index + 1).padStart(2, '0') : null;

  if (layout === 'editorial') {
    return (
      <article className="group grid min-w-0 gap-5 border-b border-line py-6 first:pt-0 last:border-0 sm:gap-8 sm:py-8 lg:grid-cols-[minmax(240px,.75fr)_minmax(0,1.25fr)] lg:items-center">
        <Link
          href={href}
          aria-label={title}
          className="relative block aspect-16/10 overflow-hidden rounded-card bg-mint"
        >
          <SmartImage
            src={service.image?.url}
            alt={pickLocalized(service.image?.altText, locale) || title}
            fill
            sizes="(max-width: 1023px) 100vw, 35vw"
            className="object-cover transition-transform duration-600 ease-out group-hover:scale-[1.04]"
            fallback="/images/placeholder.svg"
          />
        </Link>
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            {number ? (
              <span className="tnum text-[11px] font-bold tracking-[.16em] text-teal-mid">
                {number}
              </span>
            ) : null}
            <span className="h-px flex-1 bg-line" />
          </div>
          <h2 className="mt-3 wrap-break-word text-xl font-semibold leading-tight tracking-[-.03em] text-ink sm:text-2xl">
            {title}
          </h2>
          {description ? (
            <p className="mt-2.5 max-w-2xl text-sm leading-6 text-ink-mute">{description}</p>
          ) : null}
          <Link href={href} className="link-quiet mt-4">
            {t('viewService')}
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </article>
    );
  }

  return (
    <article className="group relative min-w-0 border-b border-line py-5 last:border-0">
      <div className="flex min-w-0 gap-4 sm:gap-6">
        {number ? (
          <span className="tnum w-8 shrink-0 pt-1 text-[11px] font-bold tracking-[.16em] text-teal-mid sm:w-10">
            {number}
          </span>
        ) : null}
        <div className="min-w-0 flex-1">
          <h3 className="wrap-break-word text-base font-semibold leading-[1.35] tracking-tight text-ink sm:text-lg">
            <Link
              href={href}
              className="transition-colors hover:text-teal-deep focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {title}
            </Link>
          </h3>
          {description ? (
            <p className="mt-1.5 max-w-2xl text-[13px] leading-[1.6] text-ink-mute sm:text-sm">
              {description}
            </p>
          ) : null}
          <Link href={href} className="link-quiet mt-2.5">
            {t('viewService')}
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
        {service.image?.url ? (
          <Link
            href={href}
            aria-label={title}
            className="relative hidden aspect-4/3 w-32 shrink-0 overflow-hidden rounded-lg bg-mint sm:block lg:w-44"
          >
            <SmartImage
              src={service.image.url}
              alt=""
              fill
              sizes="176px"
              className="object-cover transition-transform duration-600 ease-out group-hover:scale-[1.05]"
              fallback="/images/placeholder.svg"
            />
          </Link>
        ) : null}
      </div>
    </article>
  );
}
