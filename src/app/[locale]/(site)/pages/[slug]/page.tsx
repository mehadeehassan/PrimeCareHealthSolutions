import { PageHeader } from '@/components/shared/PageHeader';
import { Link } from '@/i18n/navigation';
import { ApiError, publicData } from '@/lib/api';
import { formatDate, pickLocalized } from '@/lib/localized';
import { localizedMetadata } from '@/lib/seo';
import type { Locale, Page } from '@/lib/types';
import {
  ArrowLeft,
  CalendarDays,
  ClipboardCheck,
  FileText,
  HeartPulse,
  LockKeyhole,
  Scale,
} from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';

async function getPage(slug: string): Promise<Page | null> {
  try {
    return await publicData<Page>(`/api/v1/pages/${encodeURIComponent(slug)}`);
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
  const page = await getPage(slug);
  const currentLocale = locale as Locale;
  if (!page) return {};
  return localizedMetadata({
    locale: currentLocale,
    path: `/pages/${slug}`,
    title:
      pickLocalized(page.seo?.metaTitle, currentLocale) || pickLocalized(page.title, currentLocale),
    description:
      pickLocalized(page.seo?.metaDescription, currentLocale) ||
      pickLocalized(page.excerpt, currentLocale),
    image: page.seo?.ogImage?.url,
  });
}

const PARA_SPLIT = /\n\s*\n/;

export default async function CmsPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const currentLocale = locale as Locale;
  const tCommon = await getTranslations({ locale, namespace: 'common' });
  const tPages = await getTranslations({ locale, namespace: 'pages' });

  const page = await getPage(slug);
  if (!page) notFound();

  const title = pickLocalized(page.title, currentLocale);
  const excerpt = pickLocalized(page.excerpt, currentLocale);
  const content = pickLocalized(page.content, currentLocale);
  const lastUpdated = `${tPages('lastUpdated')}: ${formatDate(page.updatedAt, currentLocale)}`;
  const breadcrumbs = [{ label: tCommon('home'), href: '/' }, { label: title }];

  // ---- Patient guide: numbered editorial guidance -------------------
  if (slug === 'patient-guide') {
    const guidance = content
      .split(PARA_SPLIT)
      .map((p) => p.trim())
      .filter(Boolean);
    const guidanceIcons = [FileText, ClipboardCheck, HeartPulse];
    return (
      <>
        <PageHeader
          tone="warm"
          eyebrow={tPages('patientGuideLabel')}
          title={title}
          lede={excerpt || undefined}
          breadcrumbs={breadcrumbs}
        />
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <section
            aria-label={title}
            className="space-y-px overflow-hidden rounded-card border border-line bg-line"
          >
            {guidance.map((paragraph, index) => {
              const Icon = guidanceIcons[index] ?? ClipboardCheck;
              const urgent = index === guidance.length - 1 && guidance.length > 1;
              return (
                <article
                  key={`${index}-${paragraph.slice(0, 24)}`}
                  className={`flex gap-4 bg-white p-5 sm:gap-5 sm:p-6 ${urgent ? 'border-l-2 border-warning' : ''}`}
                >
                  <span
                    className={`inline-flex size-10 shrink-0 items-center justify-center rounded-xl sm:size-11 ${urgent ? 'bg-warning-soft text-warning' : 'bg-mint text-primary'}`}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <p className="pt-1 text-sm leading-7 text-ink-soft sm:text-base sm:leading-8">
                    {paragraph}
                  </p>
                </article>
              );
            })}
          </section>
          <div className="mt-7 flex flex-col gap-3 border-t border-line pt-5 text-xs text-ink-mute sm:flex-row sm:items-center sm:justify-between">
            <p className="inline-flex items-center gap-2">
              <CalendarDays className="size-3.5" />
              {lastUpdated}
            </p>
            <Link
              href="/tests"
              className="inline-flex items-center gap-2 font-semibold text-primary transition hover:text-teal-dark"
            >
              {tPages('viewTests')} <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </>
    );
  }

  // ---- Legal pages: clean numbered reading measure ------------------
  if (slug === 'privacy-policy' || slug === 'terms') {
    const paragraphs = content
      .split(PARA_SPLIT)
      .map((p) => p.trim())
      .filter(Boolean);
    const isPrivacy = slug === 'privacy-policy';
    const Icon = isPrivacy ? LockKeyhole : Scale;
    return (
      <>
        <PageHeader
          tone="warm"
          eyebrow={
            <span className="inline-flex items-center gap-2">
              <Icon className="size-4" aria-hidden="true" />
              PrimeCare Health Solutions
            </span>
          }
          title={title}
          lede={excerpt || undefined}
          breadcrumbs={breadcrumbs}
        />
        <article className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <ol className="space-y-px overflow-hidden rounded-card border border-line bg-line">
            {paragraphs.map((paragraph, index) => (
              <li
                key={`${index}-${paragraph.slice(0, 24)}`}
                className="flex gap-4 bg-white p-5 sm:gap-5 sm:p-6"
              >
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-line bg-warm text-xs font-bold tabular-nums text-primary">
                  {index + 1}
                </span>
                <p className="pt-0.5 text-sm leading-7 text-ink-soft sm:text-base sm:leading-8">
                  {paragraph}
                </p>
              </li>
            ))}
          </ol>
          <p className="mt-8 flex items-center gap-2 border-t border-line pt-5 text-xs text-ink-mute">
            <CalendarDays className="size-3.5" />
            {lastUpdated}
          </p>
        </article>
      </>
    );
  }

  // ---- Generic CMS page --------------------------------------------
  return (
    <>
      <PageHeader tone="warm" title={title} lede={excerpt || undefined} breadcrumbs={breadcrumbs} />
      <article className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="whitespace-pre-line text-[15px] leading-8 text-ink-soft">
          {content || tPages('notFoundDescription')}
        </div>
        <p className="mt-8 border-t border-line pt-4 text-xs text-ink-mute">{lastUpdated}</p>
        <p className="mt-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-teal-dark"
          >
            <ArrowLeft className="size-3.5" /> {tCommon('home')}
          </Link>
        </p>
      </article>
    </>
  );
}
