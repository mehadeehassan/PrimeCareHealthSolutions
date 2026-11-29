import { TestCard } from '@/components/public/TestCard';
import { Breadcrumb } from '@/components/shared/Breadcrumb';
import { Container } from '@/components/shared/Container';
import { PublicDataNotice } from '@/components/shared/PublicDataNotice';
import { SectionHead } from '@/components/shared/SectionHead';
import { SmartImage } from '@/components/shared/SmartImage';
import { Badge } from '@/components/ui/badge';
import { Link } from '@/i18n/navigation';
import { ApiError, publicData, publicDataOrNull } from '@/lib/api';
import { formatCurrency, pickLocalized } from '@/lib/localized';
import { localizedMetadata } from '@/lib/seo';
import type { DiagnosticTest, Locale, Settings } from '@/lib/types';
import { AlertCircle, Clock, Droplets, FlaskConical } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';

async function getTest(slug: string): Promise<DiagnosticTest | null> {
  try {
    return await publicData<DiagnosticTest>(`/api/v1/tests/${encodeURIComponent(slug)}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const test = await getTest(slug);
  const currentLocale = locale as Locale;
  if (!test) return {};
  return localizedMetadata({
    locale: currentLocale,
    path: `/tests/${slug}`,
    title:
      pickLocalized(test.seo?.metaTitle, currentLocale) || pickLocalized(test.name, currentLocale),
    description:
      pickLocalized(test.seo?.metaDescription, currentLocale) ||
      pickLocalized(test.description, currentLocale),
    image: test.seo?.ogImage?.url || test.image?.url,
  });
}

export default async function TestDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const currentLocale = locale as Locale;
  const t = await getTranslations({ locale, namespace: 'tests' });
  const tCommon = await getTranslations({ locale, namespace: 'common' });

  const test = await getTest(slug);
  if (!test) notFound();

  const name = pickLocalized(test.name, currentLocale);
  const categories = test.categoryIds?.length
    ? test.categoryIds
    : test.category
      ? [test.category]
      : [];
  const category = pickLocalized(categories[0]?.name, currentLocale);
  const department = pickLocalized(test.departmentId?.name, currentLocale);
  const hasDiscount =
    test.price != null && test.discountPrice != null && test.discountPrice < test.price;

  const settings = await publicDataOrNull<Settings>('/api/v1/settings/public');
  const currency = settings?.currency || 'BDT';

  // Related tests: pull a broad pool, then rank by same category → same
  // department → featured/popular, excluding the current test. Shows which
  // related tests are actually useful together, not just catalogue order.
  const departmentId = test.departmentId?.id;
  const categoryIds = new Set(categories.map((c) => c.id).filter(Boolean));
  const relatedData = await publicDataOrNull<DiagnosticTest[]>('/api/v1/tests?limit=24');
  const pool = (relatedData ?? []).filter((item) => item.slug !== test.slug && item.id !== test.id);
  const hasDataErrors = settings === null || relatedData === null;
  const score = (item: DiagnosticTest) => {
    let value = 0;
    const itemCategories = (
      item.categoryIds?.length ? item.categoryIds : item.category ? [item.category] : []
    ).map((categoryItem) => categoryItem.id);
    if (itemCategories.some((id) => categoryIds.has(id))) value += 3;
    if (departmentId && item.departmentId?.id === departmentId) value += 2;
    if (item.featured) value += 1;
    if (item.popular) value += 1;
    return value;
  };
  const related = pool.sort((left, right) => score(right) - score(left)).slice(0, 4);

  const priceConfigured = test.priceConfigured !== false && test.price != null;
  const description = pickLocalized(test.description, currentLocale);
  const preparation = pickLocalized(test.preparation, currentLocale);

  return (
    <Container className="py-8 sm:py-12">
      <Breadcrumb
        className="mb-7"
        items={[
          { label: tCommon('home'), href: '/' },
          { label: t('title'), href: '/tests' },
          ...(department
            ? [
                {
                  label: department,
                  href: `/tests?department=${encodeURIComponent(test.departmentId?.id ?? '')}`,
                },
              ]
            : []),
          ...(category
            ? [
                {
                  label: category,
                  href: `/tests?category=${encodeURIComponent(categories[0]?.id ?? '')}`,
                },
              ]
            : []),
          { label: name },
        ]}
      />
      {hasDataErrors ? (
        <PublicDataNotice
          title={tCommon('dataLoadErrorTitle')}
          description={tCommon('dataLoadErrorDescription')}
          retryLabel={tCommon('retry')}
        />
      ) : null}

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10">
        <div className="min-w-0 space-y-7">
          {/* --- Title block (editorial, not a giant card) ------------ */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {category ? <Badge variant="secondary">{category}</Badge> : null}
              {department ? <Badge variant="outline">{department}</Badge> : null}
              {test.availability === false ? (
                <Badge variant="outline">{t('unavailable')}</Badge>
              ) : null}
              {test.code ? (
                <Badge variant="outline">
                  <span className="tnum">
                    {t('code')}: {test.code}
                  </span>
                </Badge>
              ) : null}
              {test.fastingRequired ? (
                <Badge variant="outline">{t('fastingRequired')}</Badge>
              ) : null}
            </div>
            <h1 className="text-title font-semibold tracking-tight text-ink wrap-anywhere">
              {name}
            </h1>
          </div>

          {test.image?.url || test.seo?.ogImage?.url ? (
            <div className="relative aspect-16/10 overflow-hidden rounded-panel bg-mint">
              <SmartImage
                src={test.image?.url || test.seo?.ogImage?.url}
                alt={
                  pickLocalized(test.image?.altText ?? test.seo?.ogImage?.altText, currentLocale) ||
                  name
                }
                fill
                sizes="(max-width: 1024px) 100vw, 70vw"
                className="object-cover"
                fallback="/images/test.svg"
              />
            </div>
          ) : null}

          {description ? (
            <section className="rule-top pt-6">
              <h2 className="mb-3 text-headline font-semibold tracking-[-.02em] text-ink">
                {t('aboutTest')}
              </h2>
              <p className="whitespace-pre-line text-[15px] leading-7 text-ink-soft">
                {description}
              </p>
            </section>
          ) : null}

          <section className="rounded-card border border-line bg-warm p-5 sm:p-6">
            <h2 className="mb-4 flex items-center gap-2.5 text-base font-semibold tracking-[-.02em] text-ink">
              <span className="inline-flex size-8 items-center justify-center rounded-lg bg-mint text-teal-deep">
                <Droplets className="size-4" aria-hidden="true" />
              </span>
              {t('preparation')}
            </h2>
            <p className="whitespace-pre-line text-sm leading-6 text-ink-soft">
              {preparation || t('notSpecified')}
            </p>
            {test.fastingRequired ? (
              <p className="mt-2 text-sm text-ink-mute">
                {t('fastingHours')}: {test.fastingHours}
              </p>
            ) : null}
            {test.sampleRequirements ? (
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-ink-soft">
                <span className="font-medium text-ink">{t('sampleRequirementsLabel')}:</span>{' '}
                {test.sampleRequirements}
              </p>
            ) : null}
            {(
              currentLocale === 'bn'
                ? test.preparationInstructionsBn || test.preparationInstructions
                : test.preparationInstructions
            ) ? (
              <div className="mt-3 border-t border-line pt-3">
                <p className="text-xs font-bold uppercase tracking-[.12em] text-ink-mute">
                  {t('additionalInstructions')}
                </p>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-6 text-ink-soft">
                  {currentLocale === 'bn'
                    ? test.preparationInstructionsBn || test.preparationInstructions
                    : test.preparationInstructions}
                </p>
              </div>
            ) : null}
          </section>

          {/* --- Facts strip ------------------------------------------ */}
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-4">
            <Fact label={t('department')} value={department || t('notSpecified')} />
            <Fact
              label={t('sampleType')}
              value={test.specimenType || test.sampleType || t('notSpecified')}
            />
            <Fact
              label={t('reportingTime')}
              value={test.reportingTime || test.reportDeliveryTime || t('notSpecified')}
              icon={<Clock className="size-3.5 text-teal-mid" aria-hidden="true" />}
            />
            <Fact
              label={t('category')}
              value={
                categories
                  .map((x) => pickLocalized(x.name, currentLocale))
                  .filter(Boolean)
                  .join(', ') || t('notSpecified')
              }
            />
          </dl>
        </div>

        {/* --- Booking / price panel --------------------------------- */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="overflow-hidden rounded-card border border-line bg-white">
            <div className="bg-teal-dark px-5 py-4 text-white">
              <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.16em] text-teal-bright">
                <FlaskConical className="size-3.5" aria-hidden="true" />
                {category || t('title')}
              </p>
              <p className="mt-1 text-base font-semibold tracking-[-.02em]">{name}</p>
            </div>
            <div className="space-y-5 p-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.15em] text-ink-mute">
                  {t('price')}
                </p>
                {!priceConfigured ? (
                  <p className="mt-1 text-sm font-medium text-ink-mute">{t('contactForPrice')}</p>
                ) : hasDiscount ? (
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="tnum text-3xl font-semibold tracking-[-.04em] text-ink">
                      {formatCurrency(test.discountPrice!, currency, currentLocale)}
                    </span>
                    <span className="tnum text-sm text-ink-mute line-through">
                      {formatCurrency(test.price!, currency, currentLocale)}
                    </span>
                  </div>
                ) : (
                  <span className="tnum mt-1 inline-block text-3xl font-semibold tracking-[-.04em] text-ink">
                    {formatCurrency(test.price!, currency, currentLocale)}
                  </span>
                )}
              </div>
              {test.availability === false ? (
                <button
                  type="button"
                  disabled
                  className="flex h-12 w-full items-center justify-center rounded-control border border-line bg-muted text-sm font-semibold text-ink-mute"
                >
                  {t('unavailable')}
                </button>
              ) : (
                <Link
                  href={`/contact?subject=${encodeURIComponent(`${t('bookTest')}: ${name}`)}`}
                  className="btn-primary h-12 w-full"
                >
                  {t('bookTest')}
                </Link>
              )}
            </div>
          </div>
          {!priceConfigured ? (
            <div className="flex items-start gap-2 rounded-card border border-teal-deep/15 bg-mint p-4 text-xs leading-5 text-ink-soft">
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-teal-deep" aria-hidden="true" />
              <span>{t('contactForPrice')}</span>
            </div>
          ) : null}
        </aside>
      </div>

      {related.length ? (
        <section className="mt-12 border-t border-line pt-9">
          <SectionHead title={t('related')} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {related.map((x) => (
              <TestCard key={x.id} test={x} currency={currency} />
            ))}
          </div>
        </section>
      ) : null}
    </Container>
  );
}

function Fact({ label, value, icon }: { label: string; value: string; icon?: ReactNode }) {
  return (
    <div className="bg-white p-4">
      <dt className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[.12em] text-ink-mute">
        {icon}
        {label}
      </dt>
      <dd className="mt-1.5 wrap-break-word text-[13px] font-medium leading-5 text-ink">
        {value}
      </dd>
    </div>
  );
}
