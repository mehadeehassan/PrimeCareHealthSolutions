import { DepartmentIcon } from '@/components/public/DepartmentCard';
import { DoctorCard } from '@/components/public/DoctorCard';
import { TestCard } from '@/components/public/TestCard';
import { TestCategoryTile } from '@/components/public/TestCategoryTile';
import { Breadcrumb } from '@/components/shared/Breadcrumb';
import { Container } from '@/components/shared/Container';
import { PublicDataNotice } from '@/components/shared/PublicDataNotice';
import { SectionHead } from '@/components/shared/SectionHead';
import { SmartImage } from '@/components/shared/SmartImage';
import { EmptyState } from '@/components/shared/States';
import { Link } from '@/i18n/navigation';
import { ApiError, publicData, publicDataOrNull } from '@/lib/api';
import { pickLocalized } from '@/lib/localized';
import { localizedMetadata } from '@/lib/seo';
import type {
  Department,
  DiagnosticTest,
  Doctor,
  Locale,
  Settings,
  TestCategory,
} from '@/lib/types';
import { ArrowUpRight } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';

async function getDepartment(slug: string): Promise<Department | null> {
  try {
    return await publicData<Department>(`/api/v1/departments/${encodeURIComponent(slug)}`);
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
  const department = await getDepartment(slug);
  const currentLocale = locale as Locale;
  if (!department) return {};
  return localizedMetadata({
    locale: currentLocale,
    path: `/departments/${slug}`,
    title: pickLocalized(department.name, currentLocale),
    description: pickLocalized(department.description, currentLocale),
  });
}

export default async function DepartmentDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const currentLocale = locale as Locale;
  const t = await getTranslations({ locale, namespace: 'departments' });
  const tTests = await getTranslations({ locale, namespace: 'tests' });
  const tCommon = await getTranslations({ locale, namespace: 'common' });
  const department = await getDepartment(slug);
  if (!department) notFound();

  const name = pickLocalized(department.name, currentLocale);
  const description = pickLocalized(department.description, currentLocale);

  const [doctorData, testData, categoryData, settings] = await Promise.all([
    publicDataOrNull<Doctor[]>(`/api/v1/doctors?department=${department.id}&limit=12`),
    publicDataOrNull<DiagnosticTest[]>(`/api/v1/tests?department=${department.id}&limit=100`),
    publicDataOrNull<TestCategory[]>('/api/v1/test-categories?limit=100'),
    publicDataOrNull<Settings>('/api/v1/settings/public'),
  ]);
  const doctors = doctorData ?? [];
  const tests = testData ?? [];
  const categories = (categoryData ?? []).filter((category) => {
    const value = category.departmentId;
    const id = typeof value === 'string' ? value : value?.id;
    return id === department.id;
  });
  const hasDataErrors =
    doctorData === null || testData === null || categoryData === null || settings === null;

  const currency = settings?.currency || 'BDT';

  return (
    <Container className="py-8 sm:py-12">
      <Breadcrumb
        className="mb-6"
        items={[
          { label: tCommon('home'), href: '/' },
          { label: t('title'), href: '/departments' },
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

      {/* --- Department hero ------------------------------------------ */}
      <header className="grid items-center gap-7 border-b border-line pb-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,.8fr)] lg:gap-12">
        <div className="min-w-0">
          <p className="eyebrow mb-2 flex items-center gap-2">
            <DepartmentIcon department={department} className="size-4" />
            {t('title')}
          </p>
          <h1 className="wrap-break-word text-title font-semibold tracking-tight text-ink">
            {name}
          </h1>
          {department.code ? (
            <span className="tnum mt-2 inline-block rounded border border-line px-1.5 py-px text-[10px] font-semibold uppercase tracking-widest text-ink-mute">
              {department.code}
            </span>
          ) : null}
          {description ? (
            <>
              <h2 className="mb-2 mt-5 text-base font-semibold text-ink">{t('aboutDepartment')}</h2>
              <p className="whitespace-pre-line text-sm leading-7 text-ink-soft">{description}</p>
            </>
          ) : null}
          <Link
            href={`/tests?department=${encodeURIComponent(department.id)}`}
            className="link-quiet mt-5"
          >
            {tTests('allTests')} <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
        <div className="relative aspect-16/10 w-full overflow-hidden rounded-card bg-mint">
          {department.image?.url ? (
            <SmartImage
              src={department.image.url}
              alt={pickLocalized(department.image.altText, currentLocale) || name}
              fill
              sizes="320px"
              className="object-cover"
              fallback="/images/placeholder.svg"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-primary">
              <DepartmentIcon department={department} className="size-20" />
            </div>
          )}
        </div>
      </header>

      {/* --- Categories in this department ---------------------------- */}
      {categories.length ? (
        <section className="mt-10">
          <SectionHead eyebrow={name} title={tTests('allCategories')} />
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((item) => (
              <TestCategoryTile
                key={item.id}
                category={item}
                locale={currentLocale}
                testCount={
                  tests.filter(
                    (test) =>
                      (test.categoryIds ?? []).some((c) => c.id === item.id) ||
                      test.category?.id === item.id,
                  ).length || null
                }
              />
            ))}
          </div>
        </section>
      ) : null}

      {/* --- Diagnostic tests in this department ---------------------- */}
      <section className="mt-10">
        <SectionHead
          eyebrow={name}
          title={tTests('allTests')}
          action={
            tests.length ? (
              <Link
                href={`/tests?department=${encodeURIComponent(department.id)}`}
                className="link-quiet"
              >
                {tCommon('viewAll')} <ArrowUpRight className="size-4" />
              </Link>
            ) : undefined
          }
        />
        {tests.length ? (
          <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {tests.slice(0, 8).map((test) => (
              <TestCard key={test.id} test={test} currency={currency} />
            ))}
          </div>
        ) : (
          <EmptyState title={tTests('noResults')} description={tCommon('noResultsDescription')} />
        )}
      </section>

      {/* --- Doctors in this department ------------------------------- */}
      <section className="mt-12 border-t border-line pt-10">
        <SectionHead title={t('associatedDoctors')} />
        {doctors.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5 xl:grid-cols-4">
            {doctors.map((doctor) => (
              <DoctorCard key={doctor.id} doctor={doctor} locale={currentLocale} />
            ))}
          </div>
        ) : (
          <EmptyState title={t('noDoctors')} />
        )}
      </section>
    </Container>
  );
}
