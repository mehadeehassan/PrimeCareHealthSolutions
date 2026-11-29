import { CtaBand } from '@/components/public/CtaBand';
import { FaqAccordion } from '@/components/public/FaqAccordion';
import { PageHeader } from '@/components/shared/PageHeader';
import { publicData } from '@/lib/api';
import { localizedMetadata } from '@/lib/seo';
import type { Faq, Locale } from '@/lib/types';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'faq' });
  return localizedMetadata({
    locale: locale as Locale,
    path: '/faqs',
    title: t('title'),
    description: t('subtitle'),
  });
}

export default async function FaqsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'faq' });
  const tCommon = await getTranslations({ locale, namespace: 'common' });
  const tNav = await getTranslations({ locale, namespace: 'nav' });

  const faqs = await publicData<Faq[]>('/api/v1/faqs?limit=100');

  return (
    <>
      <div className="bg-white">
        <PageHeader
          tone="warm"
          eyebrow={t('title')}
          title={t('title')}
          lede={t('subtitle')}
          breadcrumbs={[{ label: tCommon('home'), href: '/' }, { label: tNav('faq') }]}
        />
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <FaqAccordion faqs={faqs} />
        </div>
      </div>
      <CtaBand
        eyebrow={tNav('contact')}
        title={tNav('bookNow')}
        primaryLabel={tNav('bookNow')}
        primaryHref="/contact"
      />
    </>
  );
}
