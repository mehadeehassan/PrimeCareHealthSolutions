import { ContactForm } from '@/components/public/ContactForm';
import { Breadcrumb } from '@/components/shared/Breadcrumb';
import { Container } from '@/components/shared/Container';
import { PublicDataNotice } from '@/components/shared/PublicDataNotice';
import { publicDataOrNull } from '@/lib/api';
import { formatTimeOfDay, pickLocalized, telHref, whatsappHref } from '@/lib/localized';
import { getMapEmbedUrl } from '@/lib/maps';
import { localizedMetadata } from '@/lib/seo';
import type { Locale, Settings } from '@/lib/types';
import { ArrowUpRight, Clock, Mail, MapPin, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'contact' });
  return localizedMetadata({
    locale: locale as Locale,
    path: '/contact',
    title: t('title'),
    description: t('subtitle'),
  });
}

export default async function ContactPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  const defaultSubject = typeof query.subject === 'string' ? query.subject : '';
  const currentLocale = locale as Locale;
  const t = await getTranslations({ locale, namespace: 'contact' });
  const tCommon = await getTranslations({ locale, namespace: 'common' });
  const tFooter = await getTranslations({ locale, namespace: 'footer' });

  const settings = await publicDataOrNull<Settings>('/api/v1/settings/public');

  const address = pickLocalized(settings?.address, currentLocale);
  const mapEmbed = getMapEmbedUrl(settings?.mapLink, address);

  return (
    <div className="bg-warm">
      <Container className="py-8 sm:py-11 lg:py-14">
        <Breadcrumb
          className="mb-6"
          items={[{ label: tCommon('home'), href: '/' }, { label: t('title') }]}
        />
        {settings === null ? (
          <PublicDataNotice
            title={tCommon('dataLoadErrorTitle')}
            description={tCommon('dataLoadErrorDescription')}
            retryLabel={tCommon('retry')}
          />
        ) : null}

        <header className="mb-9 border-b border-line pb-7 sm:mb-10">
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.14em] text-teal-deep">
            <MessageCircle className="size-4" />
            PrimeCare Health Solutions
          </span>
          <h1 className="mt-3 text-title font-semibold tracking-tight text-ink wrap-anywhere">
            {t('title')}
          </h1>
          <p className="mt-2 max-w-2xl text-lede text-ink-mute">{t('subtitle')}</p>
        </header>

        {/* --- Form first-class; contact info in a side rail ---------- */}
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(260px,.78fr)] lg:gap-12">
          <section className="order-2 min-w-0 rounded-panel border border-line bg-white p-5 sm:p-7 lg:order-1">
            <div className="mb-5 border-b border-line pb-4">
              <span className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.12em] text-teal-deep">
                <ShieldCheck className="size-4" />
                PrimeCare
              </span>
              <h2 className="text-headline font-semibold tracking-[-.02em] text-ink">
                {t('formTitle')}
              </h2>
              <p className="mt-1.5 text-sm leading-6 text-ink-mute">{t('formSubtitle')}</p>
            </div>
            <ContactForm defaultSubject={defaultSubject} />
          </section>

          <aside className="order-1 space-y-7 lg:order-2">
            <section className="border-t border-line-strong pt-4">
              <h2 className="mb-4 text-base font-semibold tracking-tight text-ink">
                {t('address')}
              </h2>
              <ul className="space-y-3 text-sm leading-6 text-ink-soft">
                {address ? (
                  <li className="flex items-start gap-3">
                    <MapPin className="mt-1 size-4 shrink-0 text-teal-deep" />
                    <span>{address}</span>
                  </li>
                ) : null}
                {settings?.phone ? (
                  <li className="flex items-center gap-3">
                    <Phone className="size-4 shrink-0 text-teal-deep" />
                    <a
                      href={telHref(settings.phone)}
                      className="font-medium transition-colors hover:text-primary"
                    >
                      {settings.phone}
                    </a>
                  </li>
                ) : null}
                {settings?.whatsapp ? (
                  <li className="flex items-center gap-3">
                    <MessageCircle className="size-4 shrink-0 text-teal-deep" />
                    <a
                      href={whatsappHref(settings.whatsapp)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium transition-colors hover:text-primary"
                    >
                      {t('whatsapp')}: {settings.whatsapp}
                    </a>
                  </li>
                ) : null}
                {settings?.email ? (
                  <li className="flex items-center gap-3">
                    <Mail className="size-4 shrink-0 text-teal-deep" />
                    <a
                      href={`mailto:${settings.email}`}
                      className="break-all font-medium transition-colors hover:text-primary"
                    >
                      {settings.email}
                    </a>
                  </li>
                ) : null}
                {!address && !settings?.phone && !settings?.email ? (
                  <li>{tCommon('notAvailable')}</li>
                ) : null}
              </ul>
            </section>

            <section className="border-t border-line-strong pt-4">
              <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight text-ink">
                <Clock className="size-4 text-teal-deep" />
                {t('openingHours')}
              </h2>
              <p className="mb-3 mt-1 text-xs text-ink-mute">{tFooter('bangladeshTime')}</p>
              {(settings?.openingHours ?? []).length ? (
                <ul className="space-y-2 text-sm text-ink-soft">
                  {(settings?.openingHours ?? []).map((hour) => (
                    <li
                      key={hour.day}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-line pb-2 last:border-0 last:pb-0"
                    >
                      <span className="whitespace-nowrap">{tCommon(`days.${hour.day}`)}</span>
                      <span className="tnum whitespace-nowrap text-right font-medium text-ink">
                        {hour.closed
                          ? t('closed')
                          : `${formatTimeOfDay(hour.open, currentLocale)}–${formatTimeOfDay(hour.close, currentLocale)}`}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-mute">{tCommon('notAvailable')}</p>
              )}
            </section>

            {mapEmbed ? (
              <section className="overflow-hidden border-t border-line-strong pt-4">
                <div className="aspect-video w-full overflow-hidden rounded-card border border-line">
                  <iframe
                    title={t('map')}
                    src={mapEmbed}
                    className="h-full w-full"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
                {settings?.mapLink ? (
                  <a
                    href={settings.mapLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-card border border-line px-4 py-3 text-sm font-semibold text-primary transition hover:bg-mint"
                  >
                    <span>{t('openMap')}</span>
                    <ArrowUpRight className="size-4" />
                  </a>
                ) : null}
              </section>
            ) : null}
          </aside>
        </div>
      </Container>
    </div>
  );
}
