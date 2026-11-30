import { Container } from '@/components/shared/Container';
import { SmartImage } from '@/components/shared/SmartImage';
import { Link } from '@/i18n/navigation';
import { BRAND_LOGOS, siteBrandLogoSource } from '@/lib/brand';
import { formatTimeOfDay, pickLocalized, telHref, whatsappHref } from '@/lib/localized';
import type { Department, DiagnosticTest, Homepage, Locale, Settings } from '@/lib/types';
import { ArrowUpRight, Clock, Mail, MapPin, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

export function SiteFooter({
  settings,
  tests,
  departments,
  homepage,
}: {
  settings: Settings | null;
  tests: DiagnosticTest[];
  departments: Department[];
  homepage: Homepage | null;
}) {
  const t = useTranslations('footer');
  const tNav = useTranslations('nav');
  const tCommon = useTranslations('common');
  const tContact = useTranslations('contact');
  const locale = useLocale() as Locale;

  const address = pickLocalized(settings?.address, locale);
  const phoneLink = settings?.phone ? telHref(settings.phone) : null;
  const whatsappLink = settings?.whatsapp ? whatsappHref(settings.whatsapp) : null;

  const configuredNav = [...(homepage?.navigation ?? [])]
    .filter((item) => item.enabled)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const navigation =
    configuredNav.length > 0
      ? configuredNav.map((item) => ({
          href: item.href,
          label: pickLocalized(item.label, locale),
        }))
      : [
          { href: '/', label: tNav('home') },
          { href: '/doctors', label: tNav('doctors') },
          { href: '/tests', label: tNav('tests') },
          { href: '/departments', label: tNav('departments') },
          { href: '/services', label: tNav('services') },
          { href: '/contact', label: tNav('contact') },
        ];

  const socialItems = [
    settings?.socialLinks?.facebook
      ? { label: 'Facebook', href: settings.socialLinks.facebook }
      : null,
    settings?.socialLinks?.instagram
      ? { label: 'Instagram', href: settings.socialLinks.instagram }
      : null,
    settings?.socialLinks?.youtube
      ? { label: 'YouTube', href: settings.socialLinks.youtube }
      : null,
    settings?.socialLinks?.linkedin
      ? { label: 'LinkedIn', href: settings.socialLinks.linkedin }
      : null,
    settings?.socialLinks?.x ? { label: 'X', href: settings.socialLinks.x } : null,
  ].filter((item): item is { label: string; href: string } => Boolean(item));

  const bookingHref = homepage?.hero?.ctaLink || '/contact';
  const bookingLabel = pickLocalized(homepage?.hero?.ctaLabel, locale) || tNav('bookNow');
  const logoSrc = siteBrandLogoSource(settings?.logo);

  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-teal-dark text-white">
      {/* Subtle atmospheric teal wash */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-80"
        style={{
          background:
            'radial-gradient(70% 55% at 12% 0%, rgb(0 169 154 / .18), transparent 62%), radial-gradient(60% 50% at 92% 100%, rgb(65 138 201 / .18), transparent 65%)',
        }}
      />

      <Container className="relative z-10 py-10 sm:py-14">
        {/* Top Quick-Action & Location Strip */}
        <div className="mb-10 flex flex-col justify-between gap-4 rounded-2xl border border-white/12 bg-white/4 p-4 backdrop-blur-sm sm:p-5 lg:flex-row lg:items-center">
          <div className="flex min-w-0 items-start gap-3 sm:items-center">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-bright/15 text-teal-bright ring-1 ring-teal-bright/25">
              <MapPin className="size-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[.14em] text-teal-bright">
                {settings?.centerName || tCommon('appName')}
              </p>
              <p className="mt-0.5 text-sm leading-5 text-white/80">{address || t('aboutText')}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
            {phoneLink && settings?.phone ? (
              <a
                href={phoneLink}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/20 bg-white/6 px-3.5 text-xs font-semibold text-white transition hover:border-teal-bright/45 hover:bg-white/12"
              >
                <Phone className="size-3.5 text-teal-bright" aria-hidden="true" />
                <span className="tnum">{settings.phone}</span>
              </a>
            ) : null}
            {whatsappLink ? (
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/20 bg-white/6 px-3.5 text-xs font-semibold text-white transition hover:border-teal-bright/45 hover:bg-white/12"
              >
                <MessageCircle className="size-3.5 text-teal-bright" aria-hidden="true" />
                <span>{tContact('whatsapp')}</span>
              </a>
            ) : null}
            <Link
              href={bookingHref}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-white px-4 text-xs font-semibold text-teal-dark shadow-sm transition hover:bg-mint"
            >
              <span>{bookingLabel}</span>
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Balanced 4-column Main Grid */}
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.3fr_.9fr_.9fr_1.2fr]">
          {/* Column 1: Brand + Social */}
          <div className="space-y-4">
            <Link
              href="/"
              className="inline-flex w-fit items-center rounded-xl bg-white px-3.5 py-2 shadow-sm transition hover:opacity-95"
            >
              <SmartImage
                src={logoSrc}
                alt={settings?.centerName || tCommon('appName')}
                width={BRAND_LOGOS.primary.width}
                height={BRAND_LOGOS.primary.height}
                className="h-9 w-auto max-w-full object-contain sm:h-10"
                fallback={BRAND_LOGOS.primary.src}
              />
            </Link>

            <p className="max-w-sm text-sm leading-6 text-white/70">
              {pickLocalized(homepage?.about?.overview, locale) || t('aboutText')}
            </p>

            {socialItems.length > 0 ? (
              <div className="pt-1">
                <p className="mb-2.5 text-[10px] font-bold uppercase tracking-[.16em] text-white/50">
                  {t('followUs')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {socialItems.map((social) => (
                    <a
                      key={social.label}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/6 px-3 py-1.5 text-xs font-medium text-white/80 transition hover:border-teal-bright/45 hover:bg-teal-bright/15 hover:text-white"
                    >
                      <span>{social.label}</span>
                      <ArrowUpRight className="size-3 opacity-70" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          {/* Column 2: Quick Links & Patient Guide */}
          <div className="space-y-7">
            <div>
              <h2 className="mb-3.5 text-[11px] font-bold uppercase tracking-[.16em] text-teal-bright/90">
                {t('quickLinks')}
              </h2>
              <ul className="space-y-2.5 text-sm text-white/75">
                {navigation.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1 transition-all hover:translate-x-0.5 hover:text-white"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="mb-3 text-[11px] font-bold uppercase tracking-[.16em] text-teal-bright/90">
                {t('patientGuide')}
              </h3>
              <ul className="space-y-2 text-sm text-white/75">
                <li>
                  <Link href="/pages/patient-guide" className="transition-colors hover:text-white">
                    {t('patientGuide')}
                  </Link>
                </li>
                <li>
                  <Link href="/pages/privacy-policy" className="transition-colors hover:text-white">
                    {t('privacy')}
                  </Link>
                </li>
                <li>
                  <Link href="/pages/terms" className="transition-colors hover:text-white">
                    {t('terms')}
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Column 3: Tests & Departments */}
          <div className="space-y-7">
            <div>
              <h2 className="mb-3.5 text-[11px] font-bold uppercase tracking-[.16em] text-teal-bright/90">
                {tNav('tests')}
              </h2>
              <ul className="space-y-2.5 text-sm text-white/75">
                {tests.slice(0, 5).map((test) => (
                  <li key={test.id}>
                    <Link
                      href={`/tests/${test.slug}`}
                      className="line-clamp-1 transition-colors hover:text-white"
                    >
                      {pickLocalized(test.name, locale)}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href="/tests"
                    className="inline-flex items-center gap-1 font-semibold text-teal-bright transition-colors hover:text-white"
                  >
                    <span>{tCommon('viewAll')}</span>
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="mb-3.5 text-[11px] font-bold uppercase tracking-[.16em] text-teal-bright/90">
                {tNav('departments')}
              </h2>
              <ul className="space-y-2.5 text-sm text-white/75">
                {departments.slice(0, 4).map((department) => (
                  <li key={department.id}>
                    <Link
                      href={`/departments/${department.slug}`}
                      className="line-clamp-1 transition-colors hover:text-white"
                    >
                      {pickLocalized(department.name, locale)}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href="/departments"
                    className="inline-flex items-center gap-1 font-semibold text-teal-bright transition-colors hover:text-white"
                  >
                    <span>{tCommon('viewAll')}</span>
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Column 4: Contact & Opening Hours Card */}
          <div className="rounded-2xl border border-white/12 bg-white/4 p-5">
            <h2 className="mb-3.5 text-[11px] font-bold uppercase tracking-[.16em] text-teal-bright/90">
              {t('contact')}
            </h2>
            <ul className="space-y-2.5 text-sm leading-6 text-white/80">
              {address ? (
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-1 size-4 shrink-0 text-teal-bright" aria-hidden="true" />
                  <span>{address}</span>
                </li>
              ) : null}
              {phoneLink && settings?.phone ? (
                <li className="flex items-center gap-2.5">
                  <Phone className="size-4 shrink-0 text-teal-bright" aria-hidden="true" />
                  <a href={phoneLink} className="tnum transition-colors hover:text-white">
                    {settings.phone}
                  </a>
                </li>
              ) : null}
              {settings?.email ? (
                <li className="flex items-center gap-2.5">
                  <Mail className="size-4 shrink-0 text-teal-bright" aria-hidden="true" />
                  <a
                    href={`mailto:${settings.email}`}
                    className="break-all transition-colors hover:text-white"
                  >
                    {settings.email}
                  </a>
                </li>
              ) : null}
            </ul>

            <div className="mt-5 border-t border-white/12 pt-4">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[.14em] text-teal-bright/90">
                  <Clock className="size-3.5" aria-hidden="true" />
                  <span>{t('openingHours')}</span>
                </h3>
                <span className="text-[10px] text-white/50">{t('bangladeshTime')}</span>
              </div>

              <ul className="space-y-1.5 text-xs text-white/75">
                {(settings?.openingHours ?? []).length === 0 ? (
                  <li>{tCommon('notAvailable')}</li>
                ) : (
                  settings!.openingHours.map((hour) => (
                    <li
                      key={hour.day}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3"
                    >
                      <span className="whitespace-nowrap text-white/70">
                        {tCommon(`days.${hour.day}`)}
                      </span>
                      <span
                        className={`tnum whitespace-nowrap text-right font-medium ${
                          hour.closed ? 'text-white/45' : 'text-white/90'
                        }`}
                      >
                        {hour.closed
                          ? t('closed')
                          : `${formatTimeOfDay(hour.open, locale)}–${formatTimeOfDay(hour.close, locale)}`}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Admin Bar */}
        <div className="mt-10 flex flex-col gap-4 border-t border-white/12 pt-6 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {settings?.centerName || tCommon('appName')}. {t('rights')}
          </p>

          <Link
            href="/admin/login"
            className="group inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/6 px-3.5 py-2 font-medium text-white/80 shadow-sm transition hover:border-teal-bright/40 hover:bg-white/12 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-bright focus-visible:ring-offset-2 focus-visible:ring-offset-teal-dark"
          >
            <ShieldCheck
              className="size-3.5 text-teal-bright transition-colors group-hover:text-white"
              aria-hidden="true"
            />
            <span>{t('adminLogin')}</span>
            <ArrowUpRight
              className="size-3.5 text-white/50 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white"
              aria-hidden="true"
            />
          </Link>
        </div>
      </Container>
    </footer>
  );
}
