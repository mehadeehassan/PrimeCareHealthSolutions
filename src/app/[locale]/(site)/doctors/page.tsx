import { DoctorCard } from '@/components/public/DoctorCard';
import { PageHeader } from '@/components/shared/PageHeader';
import { PublicDataNotice } from '@/components/shared/PublicDataNotice';
import { EmptyState } from '@/components/shared/States';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { publicDataOrNull, publicResponseOrNull } from '@/lib/api';
import { pickLocalized } from '@/lib/localized';
import { localizedMetadata } from '@/lib/seo';
import type { Department, Doctor, Locale } from '@/lib/types';
import { Search } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'doctors' });
  return localizedMetadata({
    locale: locale as Locale,
    path: '/doctors',
    title: t('title'),
    description: t('subtitle'),
  });
}

async function getDoctors(
  query: Record<string, string | number | undefined>,
): Promise<{ items: Doctor[]; total: number; totalPages: number } | null> {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const response = await publicResponseOrNull<Doctor[]>(`/api/v1/doctors?${search.toString()}`);
  if (!response) return null;
  if (!response.pagination || !Array.isArray(response.data)) {
    console.error('Optional doctors response is missing valid pagination data.');
    return null;
  }
  return {
    items: response.data,
    total: response.pagination.total,
    totalPages: response.pagination.totalPages,
  };
}

async function getDepartments(): Promise<Department[] | null> {
  return publicDataOrNull<Department[]>('/api/v1/departments?limit=100');
}

async function getSpecializations(locale: Locale): Promise<string[] | null> {
  const doctors = await publicDataOrNull<Doctor[]>('/api/v1/doctors?limit=100');
  if (!doctors) return null;
  return [
    ...new Set(
      doctors.map((doctor) => pickLocalized(doctor.specialization, locale)).filter(Boolean),
    ),
  ].sort();
}

const SELECT_CLASS =
  'h-11 w-full rounded-control border border-line-strong bg-white px-3 text-sm text-ink outline-none transition focus:border-teal-mid focus:ring-2 focus:ring-teal-mid/20';

export default async function DoctorsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  const currentLocale = locale as Locale;
  const t = await getTranslations({ locale, namespace: 'doctors' });
  const tCommon = await getTranslations({ locale, namespace: 'common' });

  const page = Math.max(1, Number(typeof sp.page === 'string' ? sp.page : '1') || 1);
  const search = typeof sp.search === 'string' ? sp.search : '';
  const specialization = typeof sp.specialization === 'string' ? sp.specialization : '';
  const department = typeof sp.department === 'string' ? sp.department : '';
  const featured = sp.featured === 'true';
  const limit = 12;

  const [doctorResult, departmentResult, specializationResult] = await Promise.all([
    getDoctors({
      page,
      limit,
      search: search || specialization,
      department,
      featured: featured ? 'true' : undefined,
    }),
    getDepartments(),
    getSpecializations(currentLocale),
  ]);
  const { items, total, totalPages } = doctorResult ?? {
    items: [],
    total: 0,
    totalPages: 0,
  };
  const departments = departmentResult ?? [];
  const specializations = specializationResult ?? [];
  const hasDataErrors =
    doctorResult === null || departmentResult === null || specializationResult === null;

  const baseParams = new URLSearchParams();
  if (search) baseParams.set('search', search);
  if (specialization) baseParams.set('specialization', specialization);
  if (department) baseParams.set('department', department);
  if (featured) baseParams.set('featured', 'true');

  function pageHref(target: number): string {
    const params = new URLSearchParams(baseParams);
    params.set('page', String(target));
    return `?${params.toString()}`;
  }

  return (
    <>
      <PageHeader
        tone="warm"
        eyebrow={t('directoryEyebrow')}
        title={t('title')}
        lede={t('subtitle')}
        breadcrumbs={[{ label: tCommon('home'), href: '/' }, { label: t('title') }]}
        meta={
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-ink-mute">
            <span className="tnum font-semibold text-teal-deep">{total}</span> {tCommon('results')}
          </span>
        }
      />
      {hasDataErrors ? (
        <PublicDataNotice
          title={tCommon('dataLoadErrorTitle')}
          description={tCommon('dataLoadErrorDescription')}
          retryLabel={tCommon('retry')}
        />
      ) : null}
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <section
          aria-label={t('allSpecialties')}
          className="mb-8 rounded-card border border-line bg-warm p-3 sm:p-4"
        >
          <form
            method="get"
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_repeat(2,minmax(0,1fr))_auto]"
          >
            <label className="relative block sm:col-span-2 lg:col-span-1">
              <span className="sr-only">{t('searchPlaceholder')}</span>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-teal-mid"
                aria-hidden="true"
              />
              <Input
                type="search"
                name="search"
                defaultValue={search}
                placeholder={t('searchPlaceholder')}
                aria-label={t('searchPlaceholder')}
                className="h-11 rounded-control border-line-strong bg-white pl-10 shadow-none focus-visible:ring-2 focus-visible:ring-teal-mid/20"
              />
            </label>
            <input type="hidden" name="page" value="1" />
            <select
              name="specialization"
              defaultValue={specialization}
              aria-label={t('allSpecialties')}
              className={SELECT_CLASS}
            >
              <option value="">{t('allSpecialties')}</option>
              {specializations.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <select
              name="department"
              defaultValue={department}
              aria-label={t('allDepartments')}
              className={SELECT_CLASS}
            >
              <option value="">{t('allDepartments')}</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {pickLocalized(d.name, currentLocale)}
                </option>
              ))}
            </select>
            <Button
              type="submit"
              className="h-11 w-full rounded-xl bg-primary px-6 font-semibold hover:bg-primary-hover sm:col-span-2 lg:col-span-1 lg:w-auto"
            >
              <Search className="mr-2 size-4" aria-hidden="true" />
              {tCommon('search')}
            </Button>
            <label className="flex min-h-10 items-center justify-center gap-2 text-sm text-muted-foreground sm:col-span-2 lg:col-span-4">
              <input
                type="checkbox"
                name="featured"
                value="true"
                defaultChecked={featured}
                className="size-4 rounded border-input accent-primary"
              />
              {t('featuredOnly')}
            </label>
          </form>
        </section>

        {items.length === 0 ? (
          <EmptyState title={t('noResults')} description={t('noResultsDescription')} />
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-5">
              <h2 className="text-headline font-semibold tracking-tight text-ink">
                {t('directoryTitle')}
              </h2>
              <p className="tnum text-sm text-muted-foreground">
                {tCommon('showing')} {(page - 1) * limit + 1}–{Math.min(page * limit, total)}{' '}
                {tCommon('results')} {tCommon('of')} {total}
              </p>
            </div>
            <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5 xl:grid-cols-4">
              {items.map((doctor) => (
                <DoctorCard key={doctor.id} doctor={doctor} locale={currentLocale} />
              ))}
            </div>
            {totalPages > 1 ? (
              <nav
                className="mt-8 flex items-center justify-center gap-3"
                aria-label={tCommon('page')}
              >
                {page > 1 ? (
                  <a
                    href={pageHref(page - 1)}
                    className="inline-flex min-h-11 items-center rounded-md border border-border px-4 py-2 text-sm hover:bg-muted"
                  >
                    {tCommon('previous')}
                  </a>
                ) : null}
                <span className="tnum text-sm text-muted-foreground">
                  {tCommon('page')} {page} {tCommon('of')} {totalPages}
                </span>
                {page < totalPages ? (
                  <a
                    href={pageHref(page + 1)}
                    className="inline-flex min-h-11 items-center rounded-md border border-border px-4 py-2 text-sm hover:bg-muted"
                  >
                    {tCommon('next')}
                  </a>
                ) : null}
              </nav>
            ) : null}
          </>
        )}
      </div>
    </>
  );
}
