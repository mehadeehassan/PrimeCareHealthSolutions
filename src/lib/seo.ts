import type { Locale } from '@/i18n/routing';
import type { Metadata } from 'next';

const PRODUCTION_SITE_ORIGIN = 'https://prime-care-health-solutions.vercel.app';

export const SITE_ORIGIN = PRODUCTION_SITE_ORIGIN;

function localizedUrl(locale: Locale, path: string): string {
  const normalizedPath = path ? `/${path.replace(/^\/+|\/+$/g, '')}` : '';
  return `${SITE_ORIGIN}/${locale}${normalizedPath}`;
}

export function localizedMetadata({
  locale,
  path,
  title,
  description,
  image,
}: {
  locale: Locale;
  path: string;
  title: string;
  description: string;
  image?: string;
}): Metadata {
  const languageUrls = {
    en: localizedUrl('en', path),
    bn: localizedUrl('bn', path),
  };
  const pageDescription = description.trim() || title;
  const pageUrl = languageUrls[locale];
  const localeCode = locale === 'bn' ? 'bn_BD' : 'en_US';
  const alternateLocale = locale === 'bn' ? 'en_US' : 'bn_BD';

  return {
    title,
    description: pageDescription,
    alternates: {
      canonical: pageUrl,
      languages: {
        ...languageUrls,
        'x-default': languageUrls.en,
      },
    },
    openGraph: {
      type: 'website',
      url: pageUrl,
      siteName: 'PrimeCare Health Solutions',
      title,
      description: pageDescription,
      locale: localeCode,
      alternateLocale,
      ...(image ? { images: [image] } : {}),
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title,
      description: pageDescription,
      ...(image ? { images: [image] } : {}),
    },
  };
}
