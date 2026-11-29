import { CtaBand } from '@/components/public/CtaBand';
import { DoctorCard } from '@/components/public/DoctorCard';
import { FeatureGrid } from '@/components/public/FeatureGrid';
import { Breadcrumb } from '@/components/shared/Breadcrumb';
import { Container } from '@/components/shared/Container';
import { SmartImage } from '@/components/shared/SmartImage';
import { Link } from '@/i18n/navigation';
import { publicData } from '@/lib/api';
import { pickLocalized } from '@/lib/localized';
import { localizedMetadata } from '@/lib/seo';
import type { Doctor, Homepage, Locale, Page, Settings } from '@/lib/types';
import { ArrowUpRight, Building2, Eye, HeartHandshake, MapPin, Target } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'about' });
  return localizedMetadata({
    locale: locale as Locale,
    path: '/about',
    title: t('title'),
    description: t('subtitle'),
  });
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const currentLocale = locale as Locale;
  const t = await getTranslations({ locale, namespace: 'about' });
  const tCommon = await getTranslations({ locale, namespace: 'common' });
  const tNav = await getTranslations({ locale, namespace: 'nav' });

  const [page, settings, homepage, doctors] = await Promise.all([
    publicData<Page>('/api/v1/pages/about-primecare'),
    publicData<Settings>('/api/v1/settings/public'),
    publicData<Homepage>('/api/v1/homepage'),
    publicData<Doctor[]>('/api/v1/doctors?limit=4'),
  ]);

  const pageTitle = pickLocalized(page?.title, currentLocale) || t('title');
  const pageContent = pickLocalized(page?.content, currentLocale);
  const address = pickLocalized(settings?.address, currentLocale);
  const facilities = homepage?.facilities ?? [];
  const mission = pickLocalized(homepage?.about?.mission, currentLocale) || t('missionText');
  const vision = pickLocalized(homepage?.about?.vision, currentLocale) || t('visionText');
  const paragraphs = pageContent
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <>
      <div className="bg-warm">
        <Container className="py-9 sm:py-12 lg:py-14">
          <Breadcrumb
            className="mb-6"
            items={[{ label: tCommon('home'), href: '/' }, { label: t('title') }]}
          />

          {/* --- Editorial header ------------------------------------- */}
          <header className="mb-10 grid items-center gap-8 border-b border-line pb-10 lg:grid-cols-[minmax(0,1fr)_minmax(280px,.85fr)] lg:gap-14">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.14em] text-primary">
                <HeartHandshake className="size-4" />
                PrimeCare Health Solutions
              </span>
              <h1 className="mt-4 text-display font-semibold tracking-[-.02em] text-ink wrap-anywhere">
                {pageTitle}
              </h1>
              <p className="mt-3 max-w-2xl text-lede text-ink-mute">{t('subtitle')}</p>
            </div>
            <div className="relative aspect-16/10 overflow-hidden rounded-panel bg-mint">
              <SmartImage
                src={homepage?.about?.image?.url || '/images/placeholder.svg'}
                alt={
                  pickLocalized(homepage?.about?.image?.altText, currentLocale) ||
                  pickLocalized(homepage?.about?.imageAlt, currentLocale) ||
                  pageTitle
                }
                fill
                sizes="(max-width: 1023px) 100vw, 42vw"
                className="object-cover"
                fallback="/images/placeholder.svg"
              />
            </div>
          </header>

          {/* --- Story ------------------------------------------------ */}
          {paragraphs.length ? (
            <section
              aria-label={pageTitle}
              className="mb-10 grid gap-x-12 gap-y-5 lg:grid-cols-[minmax(0,.4fr)_minmax(0,.6fr)]"
            >
              <div>
                <p className="eyebrow mb-2">{t('title')}</p>
                <h2 className="text-headline font-semibold tracking-[-.02em] text-ink">
                  {t('storyTitle')}
                </h2>
              </div>
              <div className="max-w-3xl space-y-4">
                {paragraphs.map((paragraph, index) => (
                  <p
                    key={`${index}-${paragraph.slice(0, 24)}`}
                    className={`text-[15px] leading-8 ${index === 0 ? 'font-medium text-ink' : 'text-ink-soft'}`}
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ) : null}

          {/* --- Mission / vision: distinct editorial pair ------------ */}
          <section className="mb-10 grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2">
            <article className="bg-white p-6 sm:p-8">
              <span className="inline-flex size-11 items-center justify-center rounded-xl bg-mint text-primary">
                <Target className="size-5" />
              </span>
              <h2 className="mb-2 mt-5 text-headline font-semibold tracking-[-.02em] text-ink">
                {t('mission')}
              </h2>
              <p className="text-sm leading-7 text-ink-soft">{mission}</p>
            </article>
            <article className="bg-white p-6 sm:p-8">
              <span className="inline-flex size-11 items-center justify-center rounded-xl bg-mint text-primary">
                <Eye className="size-5" />
              </span>
              <h2 className="mb-2 mt-5 text-headline font-semibold tracking-[-.02em] text-ink">
                {t('vision')}
              </h2>
              <p className="text-sm leading-7 text-ink-soft">{vision}</p>
            </article>
          </section>

          {/* --- Centre info + facilities ----------------------------- */}
          <section className="mb-10 grid gap-8 lg:grid-cols-[.8fr_1.2fr]">
            <div className="rounded-card border border-line bg-white p-6 sm:p-7">
              <span className="inline-flex size-11 items-center justify-center rounded-xl bg-mint text-primary">
                <Building2 className="size-5" />
              </span>
              <h2 className="mb-4 mt-5 text-headline font-semibold tracking-[-.02em] text-ink">
                {t('centerInfo')}
              </h2>
              <ul className="space-y-3 text-sm leading-6 text-ink-soft">
                <li className="font-semibold text-ink">
                  {settings?.centerName || 'PrimeCare Health Solutions'}
                </li>
                {address ? (
                  <li className="flex items-start gap-2">
                    <MapPin className="mt-1 size-4 shrink-0 text-primary" />
                    {address}
                  </li>
                ) : null}
                {settings?.phone ? <li>{settings.phone}</li> : null}
                {settings?.email ? <li className="break-all">{settings.email}</li> : null}
              </ul>
            </div>
            {facilities.length ? (
              <div className="lg:border-l lg:border-line lg:pl-8">
                <h2 className="text-headline font-semibold tracking-[-.02em] text-ink">
                  {t('facilities')}
                </h2>
                <div className="mt-5">
                  <FeatureGrid items={facilities} locale={currentLocale} />
                </div>
              </div>
            ) : null}
          </section>
        </Container>
      </div>

      {/* --- Team ---------------------------------------------------- */}
      <section className="bg-white py-section">
        <Container>
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-2">PrimeCare</p>
              <h2 className="text-headline font-semibold tracking-[-.02em] text-ink sm:text-title">
                {t('team')}
              </h2>
            </div>
            <Link
              href="/doctors"
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary transition hover:text-teal-dark"
            >
              {t('team')}
              <ArrowUpRight className="size-4" />
            </Link>
          </div>
          {doctors.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5 xl:grid-cols-4">
              {doctors.map((doctor) => (
                <DoctorCard key={doctor.id} doctor={doctor} locale={currentLocale} />
              ))}
            </div>
          ) : (
            <p className="border-y border-line py-5 text-sm text-muted-foreground">{t('noTeam')}</p>
          )}
        </Container>
      </section>

      <CtaBand
        eyebrow={t('title')}
        title={tNav('bookNow')}
        text={t('subtitle')}
        primaryLabel={tNav('bookNow')}
        primaryHref="/contact"
      />
    </>
  );
}
