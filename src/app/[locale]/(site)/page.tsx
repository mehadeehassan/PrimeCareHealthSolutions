import { ContactForm } from '@/components/public/ContactForm';
import { DepartmentCard } from '@/components/public/DepartmentCard';
import { FaqAccordion } from '@/components/public/FaqAccordion';
import { FeaturedDoctorsSection } from '@/components/public/FeaturedDoctorsSection';
import { FeatureGrid } from '@/components/public/FeatureGrid';
import { GalleryGrid } from '@/components/public/GalleryGrid';
import { HealthPackageCard } from '@/components/public/HealthPackageCard';
import { HeroSection } from '@/components/public/HeroSection';
import { QuickTestSearch } from '@/components/public/QuickTestSearch';
import { ServiceCard } from '@/components/public/ServiceCard';
import { TestCard } from '@/components/public/TestCard';
import { TestimonialCard } from '@/components/public/TestimonialCard';
import { TestimonialSubmission } from '@/components/public/TestimonialSubmission';
import { Container, Section } from '@/components/shared/Container';
import { PublicDataNotice } from '@/components/shared/PublicDataNotice';
import { Reveal } from '@/components/shared/Reveal';
import { SectionHead } from '@/components/shared/SectionHead';
import { SmartImage } from '@/components/shared/SmartImage';
import { Link } from '@/i18n/navigation';
import { publicDataOrNull, publicResponseOrNull } from '@/lib/api';
import { formatTimeOfDay, pickLocalized, telHref, whatsappHref } from '@/lib/localized';
import { getMapEmbedUrl } from '@/lib/maps';
import { localizedMetadata } from '@/lib/seo';
import type {
  Department,
  DiagnosticTest,
  DoctorHeroSlide,
  HealthPackage,
  Homepage,
  Locale,
  Settings,
  TestCategory,
} from '@/lib/types';
import { ArrowUpRight, Clock, Info, Mail, MapPin, MessageCircle, MessageSquareQuote, Phone } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

async function getCount(path: string): Promise<number | null> {
  const response = await publicResponseOrNull<unknown[]>(path);
  if (!response) return null;
  if (!response.pagination) {
    console.error(`Optional homepage count response had no pagination: ${path}`);
    return null;
  }
  return response.pagination.total;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const [homepage, t] = await Promise.all([
    publicDataOrNull<Homepage>('/api/v1/homepage'),
    getTranslations({ locale, namespace: 'meta' }),
  ]);
  const language = locale as Locale;
  const title = pickLocalized(homepage?.seo?.metaTitle, language) || t('title');
  const description = pickLocalized(homepage?.seo?.metaDescription, language) || t('description');
  const image = homepage?.seo?.ogImage?.url;
  return localizedMetadata({
    locale: language,
    path: '',
    title,
    description,
    image,
  });
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'home' });
  const tNav = await getTranslations({ locale, namespace: 'nav' });
  const tTests = await getTranslations({ locale, namespace: 'tests' });
  const tContact = await getTranslations({ locale, namespace: 'contact' });
  const tCommon = await getTranslations({ locale, namespace: 'common' });
  const currentLocale = locale as Locale;

  const [homepage, settings, departments, categories, popularTests, counts] = await Promise.all([
    publicDataOrNull<Homepage>('/api/v1/homepage'),
    publicDataOrNull<Settings>('/api/v1/settings/public'),
    publicDataOrNull<Department[]>('/api/v1/departments?limit=9'),
    publicDataOrNull<TestCategory[]>('/api/v1/test-categories?limit=100'),
    publicDataOrNull<DiagnosticTest[]>(
      '/api/v1/tests?limit=10&sortBy=popularity&sortDirection=desc',
    ),
    Promise.all([
      getCount('/api/v1/doctors?limit=1'),
      getCount('/api/v1/tests?limit=1'),
      getCount('/api/v1/departments?limit=1'),
    ]),
  ]);
  const availableDepartments = departments ?? [];
  const availableCategories = categories ?? [];
  const availablePopularTests = popularTests ?? [];
  const hasDataErrors =
    homepage === null ||
    settings === null ||
    departments === null ||
    categories === null ||
    popularTests === null ||
    counts.some((count) => count === null);

  const hero = homepage?.hero;
  const heroTitle = pickLocalized(hero?.title, currentLocale) || t('heroFallbackTitle');
  const heroSubtitle = pickLocalized(hero?.subtitle, currentLocale) || t('heroFallbackSubtitle');
  const heroDescription =
    pickLocalized(hero?.description, currentLocale) || t('heroFallbackDescription');
  const heroCtaLabel = pickLocalized(hero?.ctaLabel, currentLocale) || t('cta');
  const heroCtaLink = hero?.ctaLink || '/contact';
  const heroSecondaryLabel =
    pickLocalized(hero?.secondaryCtaLabel, currentLocale) || t('exploreTests');
  const heroSecondaryLink = hero?.secondaryCtaLink || '/tests';

  const homepageDoctors =
    homepage?.featuredDoctors?.filter((doctor) => doctor.status === 'published') ?? [];
  const doctors = homepageDoctors;
  const carouselSlides: DoctorHeroSlide[] = (homepage?.doctorHeroSlides ?? [])
    .filter((slide) => slide.enabled && slide.doctor?.status === 'published')
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const publicCounts = [
    { label: tNav('doctors'), value: counts[0] },
    { label: tNav('tests'), value: counts[1] },
    { label: tNav('departments'), value: counts[2] },
  ].filter((item): item is { label: string; value: number } => item.value !== null);

  // Curated first, then filled from the API so the section is genuinely
  // browsable rather than a token row of four.
  const testPool: DiagnosticTest[] = [];
  for (const candidate of [...(homepage?.featuredTests ?? []), ...availablePopularTests]) {
    if (!testPool.some((item) => item.id === candidate.id)) testPool.push(candidate);
  }
  const tests = testPool.slice(0, 10);

  const services = homepage?.services ?? [];
  const gallery = homepage?.gallery ?? [];
  const testimonials = homepage?.testimonials ?? [];
  const faqs = homepage?.faqs ?? [];
  const whyChooseUs = homepage?.whyChooseUs ?? [];
  const facilities = homepage?.facilities ?? [];
  const healthPackages = (homepage?.healthPackages ?? []).filter(
    (item: HealthPackage) => item.status === 'published',
  );
  const about = homepage?.about;

  // Admin owns section visibility and order; "stats" has no CMS entry so it
  // is slotted in after the about/services block whenever counts exist.
  const keys = (
    homepage?.sectionOrder?.length
      ? homepage.sectionOrder
      : [
          'hero',
          'featuredDoctors',
          'featuredTests',
          'departments',
          'services',
          'healthPackages',
          'about',
          'whyChooseUs',
          'facilities',
          'gallery',
          'testimonials',
          'faq',
        ]
  ).filter((key) => key !== 'hero');

  if (publicCounts.length) {
    const anchorIndex = ['about', 'services', 'healthPackages']
      .map((key) => keys.indexOf(key))
      .find((index) => index >= 0);
    keys.splice(anchorIndex !== undefined ? anchorIndex + 1 : keys.length, 0, 'stats');
  }

  const viewAllAction = (href: string, label: string) => (
    <Link href={href} className="link-quiet">
      {label}
      <ArrowUpRight className="size-4" aria-hidden="true" />
    </Link>
  );

  const renderSection = (key: string) => {
    switch (key) {
      case 'featuredDoctors':
        return (
          <FeaturedDoctorsSection
            key={key}
            doctors={doctors}
            locale={currentLocale}
            title={t('featuredDoctors')}
            subtitle={t('eyebrowDoctors')}
            viewAllLabel={t('viewAllDoctors')}
            emptyTitle={t('doctorProfilesEmpty')}
            emptyDescription={t('doctorProfilesEmptyDescription')}
          />
        );

      case 'featuredTests':
        if (!tests.length) return null;
        return (
          <Section key={key} id="featured-tests" tone="shell">
            <Container>
              <SectionHead
                eyebrow={t('eyebrowTests')}
                title={tTests('popularTests')}
                lede={tTests('popularTestsSubtitle')}
                action={viewAllAction('/tests', t('viewAll'))}
              />
              <Reveal>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  {tests.map((test) => (
                    <TestCard key={test.id} test={test} currency={settings?.currency || 'BDT'} />
                  ))}
                </div>
              </Reveal>
            </Container>
          </Section>
        );

      case 'departments':
        if (!availableDepartments.length) return null;
        return (
          <Section key={key} id="departments" tone="mint">
            <Container>
              <SectionHead
                eyebrow={t('eyebrowDepartments')}
                title={t('departments')}
                lede={t('departmentsSubtitle')}
                action={viewAllAction('/departments', t('viewAll'))}
              />
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3">
                {availableDepartments.map((department, index) => (
                  <Reveal key={department.id} delay={Math.min(index, 5) * 50} className="h-full">
                    <DepartmentCard
                      department={department}
                      locale={currentLocale}
                      index={index}
                      variant="editorial"
                    />
                  </Reveal>
                ))}
              </div>
            </Container>
          </Section>
        );

      case 'services':
        if (!services.length) return null;
        return (
          <Section key={key} id="services" tone="warm">
            <Container>
              <SectionHead
                eyebrow={t('eyebrowServices')}
                title={t('services')}
                lede={t('servicesSubtitle')}
                action={viewAllAction('/services', t('viewAll'))}
              />
              <div className="mx-auto max-w-5xl border-t border-line">
                {services.map((service, index) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    locale={currentLocale}
                    layout="compact"
                    index={index}
                  />
                ))}
              </div>
            </Container>
          </Section>
        );

      case 'healthPackages':
        if (!healthPackages.length) return null;
        return (
          <Section key={key} id="health-packages" tone="shell">
            <Container>
              <SectionHead
                eyebrow={t('eyebrowPackages')}
                title={t('packages')}
                lede={t('packagesSubtitle')}
                action={viewAllAction('/contact', t('askAboutPackages'))}
              />
              <div className="grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {[...healthPackages]
                  .sort(
                    (a, b) =>
                      Number((b as HealthPackage & { featured?: boolean }).featured === true) -
                      Number((a as HealthPackage & { featured?: boolean }).featured === true),
                  )
                  .map((item: HealthPackage) => (
                    <Reveal key={item.slug} className="h-full">
                      <HealthPackageCard
                        healthPackage={item}
                        currency={settings?.currency || 'BDT'}
                      />
                    </Reveal>
                  ))}
              </div>
            </Container>
          </Section>
        );

      case 'about':
        if (!about?.overview?.en && !about?.overview?.bn) return null;
        return (
          <Section key={key} id="about-primecare" tone="dark">
            <Container>
              <div className="grid items-center gap-9 lg:grid-cols-[.95fr_1.05fr] lg:gap-14">
                <div className="relative aspect-4/3 overflow-hidden rounded-card bg-teal-deep lg:aspect-5/4">
                  <SmartImage
                    src={about.image?.url || '/images/placeholder.svg'}
                    alt={
                      pickLocalized(about.image?.altText, currentLocale) ||
                      pickLocalized(about.imageAlt, currentLocale) ||
                      t('aboutImageAlt')
                    }
                    fill
                    sizes="(max-width: 1024px) 100vw, 45vw"
                    className="object-cover"
                    fallback="/images/placeholder.svg"
                  />
                </div>
                <div>
                  <p className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[.2em] text-teal-bright">
                    <span aria-hidden="true" className="h-px w-8 bg-teal-bright/60" />
                    {t('aboutEyebrow')}
                  </p>
                  <h2 className="mt-4 max-w-xl text-title font-semibold text-white">
                    {t('aboutTitle')}
                  </h2>
                  <p className="mt-4 max-w-2xl text-lede text-white/70">
                    {pickLocalized(about.overview, currentLocale)}
                  </p>
                  <div className="mt-7 grid gap-5 sm:grid-cols-2">
                    {about.mission?.[currentLocale] ? (
                      <div className="border-l-2 border-teal-bright pl-4">
                        <h3 className="text-xs font-bold uppercase tracking-[.14em] text-teal-bright">
                          {t('mission')}
                        </h3>
                        <p className="mt-2 text-sm leading-6 text-white/65">
                          {pickLocalized(about.mission, currentLocale)}
                        </p>
                      </div>
                    ) : null}
                    {about.vision?.[currentLocale] ? (
                      <div className="border-l-2 border-white/25 pl-4">
                        <h3 className="text-xs font-bold uppercase tracking-[.14em] text-white/70">
                          {t('vision')}
                        </h3>
                        <p className="mt-2 text-sm leading-6 text-white/65">
                          {pickLocalized(about.vision, currentLocale)}
                        </p>
                      </div>
                    ) : null}
                  </div>
                  <Link
                    href="/about"
                    className="link-quiet mt-7 text-teal-bright! hover:text-white!"
                  >
                    {t('aboutMore')}
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </Container>
          </Section>
        );

      case 'stats':
        if (!publicCounts.length) return null;
        return (
          <Section key={key} id="stats" tone="warm" rhythm="tight">
            <Container>
              <SectionHead eyebrow={t('statsEyebrow')} title={t('statsTitle')} align="center" />
              <Reveal>
                <dl className="grid grid-cols-1 divide-y divide-line border-y border-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                  {publicCounts.map(({ label, value }) => (
                    <div key={label} className="px-6 py-9 text-center sm:py-12">
                      <dd className="stat-num text-[clamp(2.75rem,7vw,4.25rem)] text-teal-deep">
                        {new Intl.NumberFormat(currentLocale === 'bn' ? 'bn-BD' : 'en-US').format(
                          value,
                        )}
                      </dd>
                      <dt className="mt-3.5 text-[11px] font-semibold uppercase tracking-[.16em] text-ink-mute">
                        {label}
                      </dt>
                    </div>
                  ))}
                </dl>
              </Reveal>
            </Container>
          </Section>
        );

      case 'whyChooseUs':
        if (!whyChooseUs.length) return null;
        return (
          <Section key={key} id="why-choose-us" tone="mint">
            <Container>
              <SectionHead eyebrow={t('eyebrowWhy')} title={t('whyChooseUs')} />
              <Reveal>
                <FeatureGrid items={whyChooseUs} locale={currentLocale} variant="split" />
              </Reveal>
            </Container>
          </Section>
        );

      case 'facilities':
        if (!facilities.length) return null;
        return (
          <Section key={key} id="facilities" tone="shell">
            <Container>
              <SectionHead eyebrow={t('eyebrowFacilities')} title={t('facilities')} />
              <Reveal>
                <FeatureGrid items={facilities} locale={currentLocale} variant="index" />
              </Reveal>
            </Container>
          </Section>
        );

      case 'gallery':
        if (!gallery.length) return null;
        return (
          <Section key={key} id="gallery" tone="warm">
            <Container>
              <SectionHead
                eyebrow={t('eyebrowGallery')}
                title={t('gallery')}
                action={viewAllAction('/gallery', t('viewAll'))}
              />
              <GalleryGrid items={gallery} locale={currentLocale} />
            </Container>
          </Section>
        );

      case 'testimonials':
        return (
          <Section key={key} id="testimonials" tone="shell">
            <Container>
              <SectionHead
                eyebrow={t('eyebrowTestimonials')}
                title={t('testimonials')}
              />
              {testimonials.length ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
                  {testimonials.map((item, index) => (
                    <Reveal key={item.id} delay={Math.min(index, 3) * 70} className="h-full">
                      <TestimonialCard testimonial={item} locale={currentLocale} />
                    </Reveal>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center rounded-card border border-dashed border-line-strong bg-white px-6 py-12 text-center">
                  <span className="flex size-12 items-center justify-center rounded-xl bg-mint text-teal-mid">
                    <MessageSquareQuote aria-hidden="true" className="size-5" />
                  </span>
                  <h3 className="mt-4 font-heading text-lg font-semibold text-ink">
                    {t('testimonialsEmptyTitle')}
                  </h3>
                  <p className="mt-1 max-w-md text-sm leading-6 text-ink-soft">
                    {t('testimonialsEmptyDescription')}
                  </p>
                </div>
              )}
              <div className="mt-8">
                <TestimonialSubmission />
              </div>
              <p className="mt-6 flex max-w-4xl items-start gap-2 text-xs leading-5 text-ink-mute">
                <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-teal-mid" />
                <span>{t('testimonialDisclaimer')}</span>
              </p>
            </Container>
          </Section>
        );

      case 'faq':
      case 'faqs':
        if (!faqs.length) return null;
        return (
          <Section key={key} id="faqs" tone="warm">
            <Container>
              <SectionHead eyebrow={t('eyebrowFaq')} title={t('faqs')} />
              <FaqAccordion faqs={faqs} />
            </Container>
          </Section>
        );

      default:
        return null;
    }
  };

  const address = pickLocalized(settings?.address, currentLocale);
  const mapEmbed = getMapEmbedUrl(settings?.mapLink, address);
  const phoneHref = settings?.phone ? telHref(settings.phone) : null;
  const whatsappLink = settings?.whatsapp ? whatsappHref(settings.whatsapp) : null;

  return (
    <>
      {hasDataErrors ? (
        <PublicDataNotice
          title={tCommon('dataLoadErrorTitle')}
          description={tCommon('dataLoadErrorDescription')}
          retryLabel={tCommon('retry')}
        />
      ) : null}
      <HeroSection
        slides={carouselSlides}
        heading={heroTitle}
        eyebrow={heroSubtitle}
        introduction={heroDescription}
        appointmentLabel={heroCtaLabel}
        appointmentHref={heroCtaLink}
        secondaryLabel={heroSecondaryLabel}
        secondaryHref={heroSecondaryLink}
        fallbackImage={hero?.image?.url || '/images/placeholder.svg'}
        fallbackImageAlt={
          pickLocalized(hero?.image?.altText, currentLocale) ||
          pickLocalized(hero?.imageAlt, currentLocale) ||
          ''
        }
        stats={publicCounts}
      >
        <QuickTestSearch
          locale={currentLocale}
          departments={availableDepartments}
          categories={availableCategories}
        />
      </HeroSection>

      {keys.map((key) => renderSection(key))}

      {/* --- Closing appointment CTA ---------------------------------- */}
      <Section id="book" tone="dark">
        <Container>
          <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[.2em] text-teal-bright">
                <span aria-hidden="true" className="h-px w-8 bg-teal-bright/60" />
                {t('finalCtaEyebrow')}
              </p>
              <h2 className="mt-4 text-title font-semibold text-white">{t('finalCtaTitle')}</h2>
              <p className="mt-3 max-w-xl text-lede text-white/70">{t('finalCtaText')}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/contact"
                className="inline-flex min-h-12 items-center gap-2 rounded-control bg-white px-6 text-sm font-semibold text-teal-dark transition-colors hover:bg-mint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-teal-dark"
              >
                {tNav('bookNow')}
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
              {phoneHref ? (
                <a
                  href={phoneHref}
                  className="inline-flex min-h-12 items-center gap-2 rounded-control border border-white/30 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Phone className="size-4" aria-hidden="true" />
                  {tContact('callUs')}
                </a>
              ) : null}
              {whatsappLink ? (
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-12 items-center gap-2 rounded-control border border-white/30 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <MessageCircle className="size-4" aria-hidden="true" />
                  {tContact('whatsapp')}
                </a>
              ) : null}
            </div>
          </div>
        </Container>
      </Section>

      {/* --- Contact / appointment ------------------------------------- */}
      <Section id="contact" tone="shell">
        <Container>
          <SectionHead
            eyebrow={t('eyebrowContact')}
            title={t('contact')}
            lede={t('contactSubtitle')}
          />

          <div className="grid overflow-hidden rounded-card border border-line lg:grid-cols-[.85fr_1.15fr]">
            <div className="section-tint-warm p-6 sm:p-8 lg:p-10">
              <ul className="space-y-5 text-sm">
                {address ? (
                  <li className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-mint text-teal-deep">
                      <MapPin className="size-4" aria-hidden="true" />
                    </span>
                    <span className="pt-1 leading-6 text-ink-soft">{address}</span>
                  </li>
                ) : null}
                {settings?.phone ? (
                  <li className="flex items-center gap-3">
                    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-mint text-teal-deep">
                      <Phone className="size-4" aria-hidden="true" />
                    </span>
                    <a
                      href={telHref(settings.phone)}
                      className="font-medium text-ink transition-colors hover:text-teal-deep"
                    >
                      {settings.phone}
                    </a>
                  </li>
                ) : null}
                {settings?.email ? (
                  <li className="flex items-center gap-3">
                    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-mint text-teal-deep">
                      <Mail className="size-4" aria-hidden="true" />
                    </span>
                    <a
                      href={`mailto:${settings.email}`}
                      className="break-all font-medium text-ink transition-colors hover:text-teal-deep"
                    >
                      {settings.email}
                    </a>
                  </li>
                ) : null}
                {settings?.openingHours?.length ? (
                  <li className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-mint text-teal-deep">
                      <Clock className="size-4" aria-hidden="true" />
                    </span>
                    <span className="grid flex-1 gap-1.5 pt-1">
                      {settings.openingHours.map((hour) => (
                        <span
                          key={hour.day}
                          className="tnum grid grid-cols-[minmax(0,1fr)_auto] gap-3 text-xs text-ink-mute"
                        >
                          <span>{tCommon(`days.${hour.day}`)}</span>
                          <span className="text-right">
                            {hour.closed
                              ? t('closed')
                              : `${formatTimeOfDay(hour.open, currentLocale)}–${formatTimeOfDay(hour.close, currentLocale)}`}
                          </span>
                        </span>
                      ))}
                    </span>
                  </li>
                ) : null}
              </ul>

              {mapEmbed ? (
                <div className="relative mt-7 aspect-video overflow-hidden rounded-card border border-line">
                  <iframe
                    title={t('map')}
                    src={mapEmbed}
                    className="h-full w-full"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              ) : null}
            </div>

            <div className="bg-white p-5 sm:p-7 lg:p-9">
              <ContactForm />
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
