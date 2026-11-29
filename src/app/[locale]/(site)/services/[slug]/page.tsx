import { CtaBand } from '@/components/public/CtaBand';
import { ServiceCard } from '@/components/public/ServiceCard';
import { Breadcrumb } from '@/components/shared/Breadcrumb';
import { Container } from '@/components/shared/Container';
import { PublicDataNotice } from '@/components/shared/PublicDataNotice';
import { SectionHead } from '@/components/shared/SectionHead';
import { SmartImage } from '@/components/shared/SmartImage';
import { Link } from '@/i18n/navigation';
import { ApiError, publicData, publicDataOrNull } from '@/lib/api';
import { pickLocalized } from '@/lib/localized';
import { localizedMetadata } from '@/lib/seo';
import type { Locale, Service } from '@/lib/types';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';

async function getService(slug: string): Promise<Service | null> {
  try {
    return await publicData<Service>(`/api/v1/services/${encodeURIComponent(slug)}`);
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
  const service = await getService(slug);
  const currentLocale = locale as Locale;
  if (!service) return {};
  return localizedMetadata({
    locale: currentLocale,
    path: `/services/${slug}`,
    title:
      pickLocalized(service.seo?.metaTitle, currentLocale) ||
      pickLocalized(service.title, currentLocale),
    description:
      pickLocalized(service.seo?.metaDescription, currentLocale) ||
      pickLocalized(service.shortDescription, currentLocale),
    image: service.seo?.ogImage?.url,
  });
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const currentLocale = locale as Locale;
  const t = await getTranslations({ locale, namespace: 'services' });
  const tCommon = await getTranslations({ locale, namespace: 'common' });
  const tNav = await getTranslations({ locale, namespace: 'nav' });

  const service = await getService(slug);
  if (!service) notFound();

  const title = pickLocalized(service.title, currentLocale);
  const shortDescription = pickLocalized(service.shortDescription, currentLocale);
  const description = pickLocalized(service.description, currentLocale);

  const relatedData = await publicDataOrNull<Service[]>('/api/v1/services?limit=8');
  const related = (relatedData ?? []).filter((item) => item.slug !== service.slug).slice(0, 3);

  return (
    <>
      <Container className="py-8 sm:py-12">
        <Breadcrumb
          className="mb-6"
          items={[
            { label: tCommon('home'), href: '/' },
            { label: t('title'), href: '/services' },
            { label: title },
          ]}
        />
        {relatedData === null ? (
          <PublicDataNotice
            title={tCommon('dataLoadErrorTitle')}
            description={tCommon('dataLoadErrorDescription')}
            retryLabel={tCommon('retry')}
          />
        ) : null}

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] lg:items-start lg:gap-12">
          <div className="min-w-0">
            <p className="eyebrow mb-3">{t('title')}</p>
            <h1 className="text-title font-semibold tracking-tight text-ink wrap-anywhere">
              {title}
            </h1>
            {shortDescription ? (
              <p className="mt-3 text-lede text-ink-mute">{shortDescription}</p>
            ) : null}
            {description ? (
              <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
                {description}
              </p>
            ) : null}
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/contact" className="btn-primary">
                {tNav('bookNow')}
              </Link>
            </div>
          </div>
          <div className="relative aspect-4/3 w-full overflow-hidden rounded-panel bg-mint">
            <SmartImage
              src={service.image?.url}
              alt={title}
              fill
              sizes="(max-width: 1024px) 100vw, 45vw"
              className="object-cover"
              fallback="/images/placeholder.svg"
            />
          </div>
        </div>

        {related.length ? (
          <section className="mt-12 border-t border-line pt-10">
            <SectionHead title={t('related')} />
            <div className="border-y border-line">
              {related.map((s, index) => (
                <ServiceCard
                  key={s.id}
                  service={s}
                  locale={currentLocale}
                  layout="compact"
                  index={index}
                />
              ))}
            </div>
          </section>
        ) : null}
      </Container>

      <CtaBand
        eyebrow={t('title')}
        title={t('ctaTitle')}
        text={t('ctaText')}
        primaryLabel={tNav('bookNow')}
        primaryHref="/contact"
      />
    </>
  );
}
