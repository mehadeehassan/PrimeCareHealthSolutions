import { TestsCatalogClient } from '@/components/public/TestsCatalogClient';
import { Container } from '@/components/shared/Container';
import { PageHeader } from '@/components/shared/PageHeader';
import { PublicDataNotice } from '@/components/shared/PublicDataNotice';
import { publicDataOrNull, publicResponseOrNull } from '@/lib/api';
import { localizedMetadata } from '@/lib/seo';
import type { Department, DiagnosticTest, Locale, Settings, TestCategory } from '@/lib/types';
import { Building2, FlaskConical, Layers } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'tests' });
  return localizedMetadata({
    locale: locale as Locale,
    path: '/tests',
    title: t('title'),
    description: t('subtitle'),
  });
}

async function getTests(
  query: Record<string, string | number | undefined>,
): Promise<{ items: DiagnosticTest[]; total: number; totalPages: number } | null> {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const response = await publicResponseOrNull<DiagnosticTest[]>(
    `/api/v1/tests?${search.toString()}`,
  );
  if (!response) return null;
  if (!response.pagination || !Array.isArray(response.data)) {
    console.error('Optional tests response is missing valid pagination data.');
    return null;
  }
  return {
    items: response.data,
    total: response.pagination.total,
    totalPages: response.pagination.totalPages,
  };
}

async function getCategories(): Promise<TestCategory[] | null> {
  return publicDataOrNull<TestCategory[]>('/api/v1/test-categories?limit=100');
}

async function getDepartments(): Promise<Department[] | null> {
  return publicDataOrNull<Department[]>(
    '/api/v1/departments?limit=100&sortBy=displayOrder&sortDirection=asc',
  );
}

async function getCatalogSettings(): Promise<{ currency: string; defaultSort: string } | null> {
  const settings = await publicDataOrNull<Settings>('/api/v1/settings/public');
  if (!settings) return null;
  return {
    currency: settings.currency || 'BDT',
    defaultSort: settings.testCatalogDefaultSort || 'recommended',
  };
}

export default async function TestsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  const currentLocale = locale as Locale;
  const t = await getTranslations({ locale, namespace: 'tests' });
  const tCommon = await getTranslations({ locale, namespace: 'common' });

  const page = Math.max(1, Number(typeof sp.page === 'string' ? sp.page : '1') || 1);
  const search = typeof sp.search === 'string' ? sp.search : '';
  const category = typeof sp.category === 'string' ? sp.category : '';
  const department = typeof sp.department === 'string' ? sp.department : '';
  const specimen = typeof sp.specimen === 'string' ? sp.specimen : '';
  const settingsResult = await getCatalogSettings();
  const settings = settingsResult ?? { currency: 'BDT', defaultSort: 'recommended' };
  const sort = typeof sp.sort === 'string' ? sp.sort : settings.defaultSort;
  const [sortBy, sortDirection] = sort.split('-');

  const resolvedSort =
    sort === 'popular'
      ? ['popularity', 'desc']
      : sort === 'newest'
        ? ['createdAt', 'desc']
        : sort === 'fastest-report' || sort === 'report-time'
          ? ['reportMinutes', 'asc']
          : sort === 'recommended'
            ? ['displayOrder', 'asc']
            : sort === 'name-asc'
              ? ['name', 'asc']
              : sort === 'name-desc'
                ? ['name', 'desc']
                : sort === 'price-asc'
                  ? ['price', 'asc']
                  : sort === 'price-desc'
                    ? ['price', 'desc']
                    : sort === 'featured'
                      ? ['featured', 'desc']
                      : [sortBy, sortDirection];

  const limit = 12;

  const [initialResult, categoryResult, departmentResult, snapshotResult, popularResultData] =
    await Promise.all([
      getTests({
        page,
        limit,
        search,
        category,
        department,
        specimen,
        sortBy: resolvedSort[0],
        sortDirection: resolvedSort[1],
      }),
      getCategories(),
      getDepartments(),
      getTests({ limit: 100 }),
      getTests({ page: 1, limit: 4, popular: 'true', sortBy: 'popularity', sortDirection: 'desc' }),
    ]);
  const { items, total, totalPages } = initialResult ?? {
    items: [],
    total: 0,
    totalPages: 0,
  };
  const allCategories = categoryResult ?? [];
  const departments = departmentResult ?? [];
  const fullSnapshot = snapshotResult ?? { items: [], total: 0, totalPages: 0 };
  const popularResult = popularResultData ?? {
    items: [],
    total: 0,
    totalPages: 0,
  };
  const hasDataErrors =
    settingsResult === null ||
    initialResult === null ||
    categoryResult === null ||
    departmentResult === null ||
    snapshotResult === null ||
    popularResultData === null;

  const specimens = [
    ...new Set(
      fullSnapshot.items.map((test) => test.specimenType || test.sampleType).filter(Boolean),
    ),
  ].sort((a, b) => a.localeCompare(b));

  const categoryCounts: Record<string, number> = {};
  const departmentCounts: Record<string, number> = {};
  for (const test of fullSnapshot.items) {
    const cats = test.categoryIds?.length ? test.categoryIds : test.category ? [test.category] : [];
    for (const cat of cats) {
      if (cat.id) categoryCounts[cat.id] = (categoryCounts[cat.id] ?? 0) + 1;
    }
    const deptId = test.departmentId?.id;
    if (deptId) {
      departmentCounts[deptId] = (departmentCounts[deptId] ?? 0) + 1;
    }
  }

  return (
    <>
      <PageHeader
        tone="mint"
        eyebrow={t('directoryEyebrow')}
        title={t('title')}
        lede={t('subtitle')}
        breadcrumbs={[{ label: tCommon('home'), href: '/' }, { label: t('title') }]}
        className="pb-6 sm:pb-8"
        meta={
          <>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-ink-mute shadow-2xs">
              <FlaskConical className="size-3.5 text-teal-mid" aria-hidden="true" />
              <span className="tnum font-semibold text-teal-deep">
                {fullSnapshot.total || total}
              </span>
              <span>{tCommon('results')}</span>
            </span>
            {departments.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-ink-mute shadow-2xs">
                <Building2 className="size-3.5 text-teal-mid" aria-hidden="true" />
                <span className="tnum font-semibold text-teal-deep">{departments.length}</span>
                <span>{t('department')}</span>
              </span>
            ) : null}
            {allCategories.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-ink-mute shadow-2xs">
                <Layers className="size-3.5 text-teal-mid" aria-hidden="true" />
                <span className="tnum font-semibold text-teal-deep">{allCategories.length}</span>
                <span>{t('category')}</span>
              </span>
            ) : null}
          </>
        }
      />

      {hasDataErrors ? (
        <PublicDataNotice
          title={tCommon('dataLoadErrorTitle')}
          description={tCommon('dataLoadErrorDescription')}
          retryLabel={tCommon('retry')}
        />
      ) : null}

      <Container>
        <TestsCatalogClient
          locale={currentLocale}
          initialItems={items}
          initialTotal={total}
          initialTotalPages={totalPages}
          popularTests={popularResult.items.slice(0, 4)}
          departments={departments}
          allCategories={allCategories}
          specimens={specimens}
          categoryCounts={categoryCounts}
          departmentCounts={departmentCounts}
          currency={settings.currency}
          defaultSort={settings.defaultSort}
          initialFilters={{
            search,
            department,
            category,
            specimen,
            sort,
            page,
          }}
        />
      </Container>
    </>
  );
}
