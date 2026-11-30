import { Providers } from '@/components/providers';
import { routing } from '@/i18n/routing';
import { SITE_ORIGIN } from '@/lib/seo';
import type { Metadata } from 'next';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { Fraunces, Hind_Siliguri, Inter } from 'next/font/google';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import '../globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
});

const hindSiliguri = Hind_Siliguri({
  subsets: ['bengali', 'latin'],
  variable: '--font-hind',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
});

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
  weight: 'variable',
  axes: ['opsz'],
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

async function LocaleContent({ children }: { children: React.ReactNode }) {
  const messages = await getMessages();

  return (
    <NextIntlClientProvider messages={messages}>
      <Providers>{children}</Providers>
    </NextIntlClientProvider>
  );
}

function LocaleLoading() {
  return (
    <main
      role="status"
      aria-live="polite"
      className="flex min-h-svh items-center justify-center bg-background px-6 text-center text-ink"
    >
      <p className="max-w-md text-sm leading-6">
        Loading PrimeCare Health Solutions… / প্রাইমকেয়ার হেলথ সলিউশনস লোড হচ্ছে…
      </p>
    </main>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  const localeCode = locale === 'bn' ? 'bn_BD' : 'en_US';
  const alternateLocale = locale === 'bn' ? 'en_US' : 'bn_BD';
  return {
    metadataBase: new URL(SITE_ORIGIN),
    title: {
      default: t('title'),
      template: `%s | ${t('siteName')}`,
    },
    description: t('description'),
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
    openGraph: {
      type: 'website',
      siteName: t('siteName'),
      title: t('title'),
      description: t('description'),
      locale: localeCode,
      alternateLocale,
    },
    twitter: {
      card: 'summary',
      title: t('title'),
      description: t('description'),
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  return (
    <html
      lang={locale}
      className={`${inter.variable} ${hindSiliguri.variable} ${fraunces.variable}`}
      suppressHydrationWarning
      data-scroll-behavior="smooth"
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-background text-foreground"
      >
        <Suspense fallback={<LocaleLoading />}>
          <LocaleContent>{children}</LocaleContent>
        </Suspense>
      </body>
    </html>
  );
}
