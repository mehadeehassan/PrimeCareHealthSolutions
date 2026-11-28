import { Container } from '@/components/shared/Container';
import { SmartImage } from '@/components/shared/SmartImage';
import { Link } from '@/i18n/navigation';
import { formatTimeOfDay, pickLocalized } from '@/lib/localized';
import type { Department, DiagnosticTest, Homepage, Locale, Settings } from '@/lib/types';
import { ArrowUpRight, Mail, MapPin, Phone, ShieldCheck, X } from 'lucide-react';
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
  const locale = useLocale() as Locale;
  const address = pickLocalized(settings?.address, locale);
  const navigation = [...(homepage?.navigation ?? [])]
    .filter((item) => item.enabled)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  return (
    <footer className="border-t border-white/10 bg-teal-dark text-white">
      <Container className="py-10 sm:py-12">
        <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-[1.2fr_1fr_1fr_1fr_1.2fr]">
          <div className="space-y-3">
            <Link
              href="/"
              className="inline-flex w-fit items-center gap-2 rounded-lg bg-white px-3 py-1.5 font-semibold text-foreground"
            >
              <SmartImage
                src={settings?.logo?.url || '/images/logo.svg'}
                alt={settings?.centerName || tCommon('appName')}
                width={240}
                height={56}
                className="h-9 w-auto max-w-full object-contain"
                fallback="/images/logo.svg"
              />
            </Link>
            <p className="max-w-xs text-sm leading-6 text-teal-100/65">
              {pickLocalized(homepage?.about?.overview, locale) || t('aboutText')}
            </p>
          </div>

          <div>
            <h2 className="mb-4 text-xs font-bold uppercase tracking-[.16em] text-teal-100/55">
              {t('quickLinks')}
            </h2>
            <ul className="space-y-2.5 text-sm text-teal-50/75">
              {navigation.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="transition-colors hover:text-white">
                    {pickLocalized(item.label, locale)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="mb-4 text-xs font-bold uppercase tracking-[.16em] text-teal-100/55">
              {tNav('tests')}
            </h2>
            <ul className="space-y-2.5 text-sm text-teal-50/75">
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
                  className="font-semibold text-teal-200 transition-colors hover:text-white"
                >
                  {tCommon('viewAll')}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="mb-4 text-xs font-bold uppercase tracking-[.16em] text-teal-100/55">
              {tNav('departments')}
            </h2>
            <ul className="space-y-2.5 text-sm text-teal-50/75">
              {departments.slice(0, 5).map((department) => (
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
                  className="font-semibold text-teal-200 transition-colors hover:text-white"
                >
                  {tCommon('viewAll')}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="mb-4 text-xs font-bold uppercase tracking-[.16em] text-teal-100/55">
              {t('contact')}
            </h2>
            <ul className="space-y-3 text-sm leading-6 text-teal-50/75">
              {address ? (
                <li className="flex items-start gap-2">
                  <MapPin className="mt-1 size-4 shrink-0 text-teal-300" />
                  <span>{address}</span>
                </li>
              ) : null}
              {settings?.phone ? (
                <li className="flex items-center gap-2">
                  <Phone className="size-4 shrink-0 text-teal-300" />
                  <a
                    href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`}
                    className="transition-colors hover:text-white"
                  >
                    {settings.phone}
                  </a>
                </li>
              ) : null}
              {settings?.email ? (
                <li className="flex items-center gap-2">
                  <Mail className="size-4 shrink-0 text-teal-300" />
                  <a
                    href={`mailto:${settings.email}`}
                    className="break-all transition-colors hover:text-white"
                  >
                    {settings.email}
                  </a>
                </li>
              ) : null}
            </ul>
            <h3 className="mb-2 mt-5 text-xs font-bold uppercase tracking-[.16em] text-teal-100/55">
              {t('openingHours')}
            </h3>
            <p className="mb-2 text-[10px] text-teal-100/50">{t('bangladeshTime')}</p>
            <ul className="space-y-1 text-xs text-teal-50/70">
              {(settings?.openingHours ?? []).length === 0 ? (
                <li className="text-xs">{tCommon('notAvailable')}</li>
              ) : (
                settings!.openingHours.map((hour) => (
                  <li
                    key={hour.day}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3"
                  >
                    <span className="whitespace-nowrap">{tCommon(`days.${hour.day}`)}</span>
                    <span className="whitespace-nowrap tabular-nums text-right">
                      {hour.closed
                        ? t('closed')
                        : `${formatTimeOfDay(hour.open, locale)}–${formatTimeOfDay(hour.close, locale)}`}
                    </span>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div>
            <h2 className="mb-4 text-xs font-bold uppercase tracking-[.16em] text-teal-100/55">
              {t('followUs')}
            </h2>
            <ul className="space-y-2.5 text-sm text-teal-50/75">
              {settings?.socialLinks?.facebook ? (
                <li>
                  <a
                    href={settings.socialLinks.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-primary"
                  >
                    Facebook
                  </a>
                </li>
              ) : null}
              {settings?.socialLinks?.instagram ? (
                <li>
                  <a
                    href={settings.socialLinks.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-primary"
                  >
                    Instagram
                  </a>
                </li>
              ) : null}
              {settings?.socialLinks?.youtube ? (
                <li>
                  <a
                    href={settings.socialLinks.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-primary"
                  >
                    YouTube
                  </a>
                </li>
              ) : null}
              {settings?.socialLinks?.linkedin ? (
                <li>
                  <a
                    href={settings.socialLinks.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-primary"
                  >
                    LinkedIn
                  </a>
                </li>
              ) : null}
              {settings?.socialLinks?.x ? (
                <li className="flex items-center gap-1">
                  <X className="size-3.5" />
                  <a
                    href={settings.socialLinks.x}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-primary"
                  >
                    X
                  </a>
                </li>
              ) : null}
            </ul>
            <h3 className="mb-3 mt-5 text-xs font-bold uppercase tracking-[.16em] text-teal-100/55">
              {t('patientGuide')}
            </h3>
            <ul className="space-y-2.5 text-sm text-teal-50/75">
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
              <li>
                <Link href="/pages/patient-guide" className="transition-colors hover:text-white">
                  {t('patientGuide')}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-9 flex flex-col gap-4 border-t border-white/10 pt-5 text-xs text-teal-100/55 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {settings?.centerName || tCommon('appName')}. {t('rights')}
          </p>
          <Link
            href="/admin/login"
            className="group inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/6 px-3.5 py-2 font-medium text-teal-50/80 shadow-sm transition hover:border-teal-200/35 hover:bg-white/11 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-200/70 focus-visible:ring-offset-2 focus-visible:ring-offset-teal-dark"
          >
            <ShieldCheck className="size-3.5 text-teal-200 transition-colors group-hover:text-white" />
            {t('adminLogin')}
            <ArrowUpRight className="size-3.5 text-teal-100/45 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
          </Link>
        </div>
      </Container>
    </footer>
  );
}
