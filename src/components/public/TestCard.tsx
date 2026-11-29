import { SmartImage } from '@/components/shared/SmartImage';
import { Link } from '@/i18n/navigation';
import { formatCurrency, pickLocalized } from '@/lib/localized';
import type { DiagnosticTest, Locale } from '@/lib/types';
import { ArrowRight, Check, Clock, Droplets, Eye, FlaskConical, Plus } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

/**
 * Refined diagnostic test card. Preserves compact catalogue density while
 * adding crisp visual hierarchy, discount percentage badge, optional quick-view
 * trigger, and estimate-list toggle when used inside the interactive catalog.
 */
export function TestCard({
  test,
  currency = 'BDT',
  onQuickView,
  onToggleEstimate,
  isEstimated = false,
}: {
  test: DiagnosticTest;
  currency?: string;
  onQuickView?: (test: DiagnosticTest) => void;
  onToggleEstimate?: (test: DiagnosticTest) => void;
  isEstimated?: boolean;
}) {
  const t = useTranslations('tests');
  const locale = useLocale() as Locale;
  const name = pickLocalized(test.name, locale, t('notFound'));
  const category = pickLocalized(test.categoryIds?.[0]?.name ?? test.category?.name, locale);
  const department = pickLocalized(test.departmentId?.name, locale);
  const hasDiscount =
    test.price != null && test.discountPrice != null && test.discountPrice < test.price;
  const displayPrice = test.price == null ? null : hasDiscount ? test.discountPrice! : test.price;
  const discountPercent =
    hasDiscount && test.price ? Math.round((1 - test.discountPrice! / test.price) * 100) : 0;
  const specimen = test.specimenType || test.sampleType;
  const reporting = test.reportingTime || test.reportDeliveryTime;
  const detailHref = `/tests/${test.slug}`;
  const unavailable = test.availability === false;
  const imageUrl = test.image?.url?.trim() ? test.image!.url : '';

  return (
    <article
      className={`group flex h-full min-w-0 flex-col rounded-2xl border bg-white p-4 shadow-[0_2px_12px_-6px_rgb(7_59_55/.08)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-20px_rgb(7_59_55/.24)] ${
        isEstimated
          ? 'border-teal-mid ring-1 ring-teal-mid/30'
          : 'border-line hover:border-teal-mid/45'
      }`}
    >
      {/* Category + code */}
      <div className="flex min-w-0 items-center gap-1.5">
        {category ? (
          <span className="min-w-0 truncate rounded-full bg-mint px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[.08em] text-teal-deep">
            {category}
          </span>
        ) : department ? (
          <span className="min-w-0 truncate rounded-full bg-warm px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[.08em] text-teal-mid">
            {department}
          </span>
        ) : null}

        {test.fastingRequired ? (
          <span
            title={t('fastingRequired')}
            className="shrink-0 rounded-full bg-warning-soft px-2 py-0.5 text-[9.5px] font-semibold text-warning"
          >
            {t('fasting')}
          </span>
        ) : null}

        {test.code ? (
          <span className="tnum ml-auto shrink-0 text-[10px] font-medium text-ink-mute">
            {test.code}
          </span>
        ) : null}
      </div>

      {/* Icon / thumb + title */}
      <div className="mt-3 flex min-w-0 items-start gap-3">
        {imageUrl ? (
          <Link
            href={detailHref}
            aria-label={name}
            className="relative size-10 shrink-0 overflow-hidden rounded-xl border border-line bg-mint outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
          >
            <SmartImage
              src={imageUrl}
              alt=""
              fill
              sizes="40px"
              className="object-cover"
              fallback="/images/test.svg"
            />
          </Link>
        ) : (
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-mint text-teal-deep transition-colors duration-200 group-hover:bg-teal-deep group-hover:text-white"
          >
            <FlaskConical className="size-4" />
          </span>
        )}
        <h3 className="min-w-0 flex-1">
          <Link
            href={detailHref}
            className="line-clamp-2 wrap-break-word text-[14.5px] font-semibold leading-[1.35] tracking-[-.015em] text-ink transition-colors hover:text-teal-deep focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            {name}
          </Link>
        </h3>
      </div>

      {/* Specimen & reporting metadata */}
      {specimen || reporting || (department && category) ? (
        <div className="mt-2.5 flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] leading-4 text-ink-mute">
          {department && category ? (
            <span className="truncate font-medium text-ink-soft">{department}</span>
          ) : null}
          {specimen ? (
            <span className="inline-flex min-w-0 items-center gap-1">
              <Droplets className="size-3 shrink-0 text-teal-mid" aria-hidden="true" />
              <span className="truncate">{specimen}</span>
            </span>
          ) : null}
          {reporting ? (
            <span className="tnum inline-flex items-center gap-1">
              <Clock className="size-3 shrink-0 text-teal-mid" aria-hidden="true" />
              <span>{reporting}</span>
            </span>
          ) : null}
        </div>
      ) : null}

      {/* Price + Actions */}
      <div className="mt-auto border-t border-line/80 pt-3">
        <div className="flex min-w-0 items-center justify-between gap-2">
          {displayPrice != null ? (
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
              <span className="tnum text-[16px] font-bold leading-5 tracking-[-.03em] text-teal-deep">
                {formatCurrency(displayPrice, currency, locale)}
              </span>
              {hasDiscount ? (
                <>
                  <span className="tnum text-[11px] leading-4 text-ink-mute line-through">
                    {formatCurrency(test.price!, currency, locale)}
                  </span>
                  {discountPercent > 0 ? (
                    <span className="rounded-full bg-warning-soft px-1.5 py-px text-[9.5px] font-bold text-warning">
                      -{discountPercent}%
                    </span>
                  ) : null}
                </>
              ) : null}
            </div>
          ) : (
            <span className="text-[11.5px] font-medium leading-5 text-ink-mute">
              {t('contactForPrice')}
            </span>
          )}

          {onQuickView ? (
            <button
              type="button"
              onClick={() => onQuickView(test)}
              className="link-quiet shrink-0 cursor-pointer rounded-lg px-1.5 py-1 text-[11.5px]! hover:bg-mint/70"
              aria-label={`${t('quickView')}: ${name}`}
            >
              <Eye className="size-3.5" aria-hidden="true" />
              <span>{t('quickView')}</span>
            </button>
          ) : (
            <Link
              href={detailHref}
              className="link-quiet shrink-0 text-[11.5px]!"
              aria-label={`${t('viewDetails')}: ${name}`}
            >
              {t('viewDetails')}
              <ArrowRight className="size-3" aria-hidden="true" />
            </Link>
          )}
        </div>

        {unavailable ? (
          <span className="mt-2.5 flex h-9 w-full items-center justify-center rounded-xl border border-line bg-muted text-xs font-semibold text-ink-mute">
            {t('unavailable')}
          </span>
        ) : (
          <div className="mt-2.5 flex items-center gap-2">
            {onToggleEstimate ? (
              <button
                type="button"
                onClick={() => onToggleEstimate(test)}
                aria-pressed={isEstimated}
                title={isEstimated ? t('removeFromEstimate') : t('addToEstimate')}
                aria-label={
                  isEstimated
                    ? `${t('removeFromEstimate')}: ${name}`
                    : `${t('addToEstimate')}: ${name}`
                }
                className={`inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  isEstimated
                    ? 'border-teal-deep bg-teal-deep text-white shadow-sm'
                    : 'border-line-strong bg-warm/70 text-teal-deep hover:border-teal-mid hover:bg-mint'
                }`}
              >
                {isEstimated ? (
                  <Check className="size-4" aria-hidden="true" />
                ) : (
                  <Plus className="size-4" aria-hidden="true" />
                )}
              </button>
            ) : null}

            <Link
              href={`/contact?subject=${encodeURIComponent(`${t('bookTest')}: ${name}`)}`}
              className="btn-primary min-h-9! flex-1 rounded-xl! px-3! text-xs!"
            >
              {t('bookTest')}
            </Link>
          </div>
        )}
      </div>
    </article>
  );
}
