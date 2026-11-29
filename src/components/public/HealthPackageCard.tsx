'use client';

import { SmartImage } from '@/components/shared/SmartImage';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Link } from '@/i18n/navigation';
import { formatCurrency, pickLocalized } from '@/lib/localized';
import type { HealthPackage, Locale } from '@/lib/types';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock,
  Droplets,
  Eye,
  FlaskConical,
  Sparkles,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

/**
 * Price-first "health plan" card with an interactive Package Details modal
 * showing full description, clinical details, and the complete included tests list.
 */
export function HealthPackageCard({
  healthPackage,
  currency,
  featured = false,
}: {
  healthPackage: HealthPackage;
  currency: string;
  featured?: boolean;
}) {
  const t = useTranslations('home');
  const tTests = useTranslations('tests');
  const locale = useLocale() as Locale;
  const [detailsOpen, setDetailsOpen] = useState(false);

  const name = pickLocalized(healthPackage.name, locale);
  const audience = pickLocalized(healthPackage.audience, locale);
  const description = pickLocalized(healthPackage.description, locale);
  const details = pickLocalized(healthPackage.details, locale);
  const included = healthPackage.tests ?? [];
  const discounted =
    healthPackage.discountPrice != null && healthPackage.discountPrice < healthPackage.price;
  const price = discounted ? healthPackage.discountPrice! : healthPackage.price;
  const saving =
    discounted && healthPackage.price > 0
      ? Math.round((1 - healthPackage.discountPrice! / healthPackage.price) * 100)
      : 0;
  const flagged =
    featured || (healthPackage as HealthPackage & { featured?: boolean }).featured === true;
  const bookHref = `/contact?subject=${encodeURIComponent(`${t('bookPackage')}: ${name}`)}`;

  return (
    <>
      <article
        className={`group relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border bg-white shadow-[0_2px_14px_-6px_rgb(7_59_55/.1)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-raised ${
          flagged
            ? 'border-teal-deep ring-1 ring-teal-deep/25'
            : 'border-line hover:border-teal-mid/45'
        }`}
      >
        {flagged ? (
          <span className="absolute right-0 top-0 z-10 inline-flex items-center gap-1 rounded-bl-xl bg-teal-deep px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.12em] text-white">
            <Sparkles className="size-3" aria-hidden="true" />
            {t('package')}
          </span>
        ) : null}

        {/* Image band */}
        <button
          type="button"
          onClick={() => setDetailsOpen(true)}
          aria-label={`${t('packageDetails')}: ${name}`}
          className="relative block h-32 w-full shrink-0 cursor-pointer overflow-hidden bg-mint text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary sm:h-36"
        >
          <SmartImage
            src={healthPackage.image?.url}
            alt={pickLocalized(healthPackage.image?.altText, locale) || name}
            fill
            sizes="(max-width: 639px) 100vw, (max-width: 1279px) 50vw, 33vw"
            className="object-cover transition-transform duration-600 ease-out group-hover:scale-[1.05]"
            fallback="/images/test.svg"
          />
          <div className="absolute inset-0 bg-linear-to-t from-teal-dark/75 via-teal-dark/15 to-transparent" />
          {audience ? (
            <p className="absolute bottom-2.5 left-4 right-4 line-clamp-1 text-[11px] font-semibold uppercase tracking-widest text-white/90">
              {audience}
            </p>
          ) : null}
        </button>

        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <h3 className="wrap-break-word text-base font-semibold leading-[1.3] tracking-tight text-ink sm:text-[17px]">
            <button
              type="button"
              onClick={() => setDetailsOpen(true)}
              className="cursor-pointer text-left transition-colors hover:text-teal-deep focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {name}
            </button>
          </h3>
          {description ? (
            <p className="mt-1.5 line-clamp-2 text-[13px] leading-5 text-ink-mute">{description}</p>
          ) : null}

          {included.length ? (
            <ul className="mt-3.5 space-y-1.5 border-t border-line pt-3.5">
              {included.slice(0, 3).map((test, index) => (
                <li
                  key={test.slug ?? index}
                  className="flex min-w-0 items-start gap-2 text-[12px] leading-4.5 text-ink-soft"
                >
                  <Check className="mt-0.5 size-3.5 shrink-0 text-teal-mid" aria-hidden="true" />
                  <span className="line-clamp-1">{pickLocalized(test.name, locale)}</span>
                </li>
              ))}
              {included.length > 3 ? (
                <li className="pl-5.5">
                  <button
                    type="button"
                    onClick={() => setDetailsOpen(true)}
                    className="cursor-pointer text-[11px] font-semibold text-teal-deep hover:underline"
                  >
                    {t('moreTests', { count: included.length - 3 })}
                  </button>
                </li>
              ) : null}
            </ul>
          ) : null}

          {/* Price block — the dominant element */}
          <div className="mt-auto border-t border-line pt-4">
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[.14em] text-ink-mute">
                  {t('packagePrice')}
                </p>
                <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="tnum text-[1.75rem] font-bold leading-none tracking-[-.045em] text-teal-deep">
                    {formatCurrency(price, currency, locale)}
                  </span>
                  {discounted ? (
                    <span className="tnum text-xs text-ink-mute line-through">
                      {formatCurrency(healthPackage.price, currency, locale)}
                    </span>
                  ) : null}
                </div>
                {discounted && saving > 0 ? (
                  <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-[10px] font-bold text-warning">
                    {saving}% OFF
                  </p>
                ) : null}
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2 min-[420px]:flex-row">
              <button
                type="button"
                onClick={() => setDetailsOpen(true)}
                className="btn-secondary flex-1 cursor-pointer min-h-10! rounded-xl! px-3! text-xs!"
              >
                <Eye className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{t('packageDetails')}</span>
              </button>
              <Link
                href={bookHref}
                className="btn-primary flex-1 min-h-10! rounded-xl! px-3! text-xs!"
              >
                <span>{t('bookPackage')}</span>
                <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </article>

      {/* Package Details Modal */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl border border-line bg-white p-0 sm:max-w-xl">
          <div className="bg-teal-dark px-6 py-5 pr-12 text-white">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[.12em] text-teal-bright">
                <Sparkles className="size-3" aria-hidden="true" />
                {t('package')}
              </span>
              {discounted && saving > 0 ? (
                <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-[10px] font-bold text-warning">
                  {saving}% OFF
                </span>
              ) : null}
            </div>
            <DialogHeader className="mt-2.5">
              {audience ? (
                <p className="text-[11px] font-semibold uppercase tracking-[.12em] text-teal-bright/90">
                  {audience}
                </p>
              ) : null}
              <DialogTitle className="text-xl font-semibold leading-snug tracking-[-.02em] text-white">
                {name}
              </DialogTitle>
              {description ? (
                <DialogDescription className="pt-1 text-sm leading-6 text-white/75">
                  {description}
                </DialogDescription>
              ) : (
                <DialogDescription className="sr-only">{name}</DialogDescription>
              )}
            </DialogHeader>
          </div>

          <div className="space-y-5 p-6">
            {healthPackage.image?.url ? (
              <div className="relative aspect-16/8 w-full overflow-hidden rounded-xl bg-mint">
                <SmartImage
                  src={healthPackage.image.url}
                  alt={pickLocalized(healthPackage.image.altText, locale) || name}
                  fill
                  sizes="540px"
                  className="object-cover"
                  fallback="/images/test.svg"
                />
              </div>
            ) : null}

            {details ? (
              <div className="rounded-xl border border-line bg-warm/70 p-4">
                <p className="text-[10px] font-bold uppercase tracking-[.14em] text-teal-deep">
                  {t('packageDetails')}
                </p>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-6 text-ink-soft">
                  {details}
                </p>
              </div>
            ) : null}

            {included.length ? (
              <div>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[.12em] text-ink-mute">
                    <FlaskConical className="size-3.5 text-teal-mid" aria-hidden="true" />
                    {t('includedTests')} ({included.length})
                  </p>
                </div>
                <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
                  {included.map((test, index) => {
                    const testName = pickLocalized(test.name, locale);
                    const specimen = test.specimenType || test.sampleType;
                    const reporting = test.reportingTime || test.reportDeliveryTime;
                    const testPrice =
                      test.price != null
                        ? test.discountPrice != null && test.discountPrice < test.price
                          ? test.discountPrice
                          : test.price
                        : null;
                    return (
                      <li
                        key={test.id ?? test.slug ?? index}
                        className="flex items-start justify-between gap-3 px-4 py-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start gap-2">
                            <Check
                              className="mt-0.5 size-4 shrink-0 text-teal-mid"
                              aria-hidden="true"
                            />
                            {test.slug ? (
                              <Link
                                href={`/tests/${test.slug}`}
                                onClick={() => setDetailsOpen(false)}
                                className="inline-flex items-center gap-1 text-sm font-semibold text-ink transition-colors hover:text-teal-deep"
                              >
                                <span>{testName}</span>
                                <ArrowRight
                                  className="size-3 shrink-0 opacity-60"
                                  aria-hidden="true"
                                />
                              </Link>
                            ) : (
                              <span className="text-sm font-semibold text-ink">{testName}</span>
                            )}
                          </div>
                          {specimen || reporting || test.fastingRequired ? (
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 pl-6 text-[11px] text-ink-mute">
                              {specimen ? (
                                <span className="inline-flex items-center gap-1">
                                  <Droplets className="size-3 text-teal-mid" aria-hidden="true" />
                                  {specimen}
                                </span>
                              ) : null}
                              {reporting ? (
                                <span className="tnum inline-flex items-center gap-1">
                                  <Clock className="size-3 text-teal-mid" aria-hidden="true" />
                                  {reporting}
                                </span>
                              ) : null}
                              {test.fastingRequired ? (
                                <span className="rounded-full bg-warning-soft px-2 py-px text-[10px] font-semibold text-warning">
                                  {tTests('fasting')}
                                </span>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                        {testPrice != null ? (
                          <span className="tnum shrink-0 text-xs font-semibold text-ink-mute">
                            {formatCurrency(testPrice, currency, locale)}
                          </span>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.14em] text-ink-mute">
                  {t('packagePrice')}
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="tnum text-2xl font-bold tracking-[-.03em] text-teal-deep">
                    {formatCurrency(price, currency, locale)}
                  </span>
                  {discounted ? (
                    <span className="tnum text-xs text-ink-mute line-through">
                      {formatCurrency(healthPackage.price, currency, locale)}
                    </span>
                  ) : null}
                </div>
              </div>

              <Link
                href={bookHref}
                onClick={() => setDetailsOpen(false)}
                className="btn-primary min-h-11! rounded-xl! px-5!"
              >
                <span>{t('bookPackage')}</span>
                <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
