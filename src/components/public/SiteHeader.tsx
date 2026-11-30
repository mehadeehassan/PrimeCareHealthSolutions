'use client';

import { Container } from '@/components/shared/Container';
import { LanguageSwitcher } from '@/components/shared/LanguageSwitcher';
import { SmartImage } from '@/components/shared/SmartImage';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Link, usePathname } from '@/i18n/navigation';
import { BRAND_LOGOS, siteBrandLogoSource } from '@/lib/brand';
import { pickLocalized, telHref } from '@/lib/localized';
import type { Homepage, Locale, Settings } from '@/lib/types';
import { CalendarPlus, ChevronRight, Menu, Phone } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

const FOOTER_ONLY_PATHS = new Set(['/about', '/gallery', '/faqs']);

export function SiteHeader({
  settings,
  homepage,
}: {
  settings: Settings | null;
  homepage: Homepage | null;
}) {
  const t = useTranslations('nav');
  const tCommon = useTranslations('common');
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 6);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const configuredNav = [...(homepage?.navigation ?? [])]
    .filter((item) => {
      const path = `/${item.href.split(/[?#]/, 1)[0].split('/').filter(Boolean).join('/')}`;
      return item.enabled && !FOOTER_ONLY_PATHS.has(path);
    })
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const navItems =
    configuredNav.length > 0
      ? configuredNav.map((item) => ({
          href: item.href,
          label: pickLocalized(item.label, locale),
        }))
      : [
          { href: '/', label: t('home') },
          { href: '/doctors', label: t('doctors') },
          { href: '/tests', label: t('tests') },
          { href: '/departments', label: t('departments') },
          { href: '/services', label: t('services') },
          { href: '/contact', label: t('contact') },
        ];

  const bookingHref = homepage?.hero?.ctaLink || '/contact';
  const bookingLabel = pickLocalized(homepage?.hero?.ctaLabel, locale) || t('bookNow');
  const logoSrc = siteBrandLogoSource(settings?.logo);

  return (
    <header
      className={`sticky top-0 z-40 border-b bg-white/95 backdrop-blur-xl transition-all duration-300 ${
        scrolled ? 'border-line shadow-[0_10px_30px_-24px_rgb(7_59_55/.45)]' : 'border-line/50'
      }`}
    >
      <Container className="flex h-16 items-center justify-between gap-3 sm:h-17 lg:h-18 lg:gap-4">
        <Link
          href="/"
          className="flex min-w-0 shrink items-center overflow-hidden rounded-lg py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <SmartImage
            src={logoSrc}
            alt={settings?.centerName || tCommon('appName')}
            width={BRAND_LOGOS.primary.width}
            height={BRAND_LOGOS.primary.height}
            className="h-9 w-auto max-w-41.25 object-contain object-left sm:h-10 sm:max-w-51.25 lg:h-11 lg:max-w-58.75"
            fallback={BRAND_LOGOS.primary.src}
          />
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden lg:flex lg:items-center lg:gap-1" aria-label={tCommon('menu')}>
          {navItems.map((item) => {
            const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`relative whitespace-nowrap rounded-lg px-3 py-2 text-[13px] font-semibold transition-colors duration-200 ${
                  active ? 'text-teal-deep' : 'text-ink-mute hover:bg-warm/70 hover:text-ink'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-3 bottom-1 h-0.5 rounded-full bg-teal-deep transition-transform duration-200 ${
                    active ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {settings?.phone ? (
            <>
              <a
                href={telHref(settings.phone)}
                className="hidden items-center gap-1.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold text-ink transition-colors hover:bg-warm hover:text-teal-deep xl:inline-flex"
              >
                <Phone className="size-3.5 text-teal-mid" aria-hidden="true" />
                <span className="tnum">{settings.phone}</span>
              </a>
              <a
                href={telHref(settings.phone)}
                aria-label={t('callNow')}
                className="inline-flex size-9 items-center justify-center rounded-full border border-line bg-warm/70 text-teal-deep transition-colors hover:border-teal-mid/40 hover:bg-mint md:hidden"
              >
                <Phone className="size-4" aria-hidden="true" />
              </a>
            </>
          ) : null}

          <div className="hidden min-[440px]:block sm:hidden">
            <LanguageSwitcher compact />
          </div>
          <div className="hidden sm:block">
            <LanguageSwitcher />
          </div>

          {/* Mobile compact Book pill */}
          <div className="md:hidden">
            <Link
              href={bookingHref}
              aria-label={bookingLabel}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full bg-linear-to-b from-[#1659b5] to-[#0e4b9f] px-3.5 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/.18),0_4px_12px_-4px_rgb(14_75_159/.45)] transition hover:from-[#0e4b9f] hover:to-[#082f68] active:scale-[0.98]"
            >
              <CalendarPlus className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden min-[340px]:inline">{t('bookShort')}</span>
            </Link>
          </div>

          {/* Tablet & Desktop full Book CTA */}
          <div className="hidden md:block">
            <Link
              href={bookingHref}
              className="btn-primary min-h-10! rounded-xl! px-4! text-[13px]!"
            >
              <CalendarPlus className="size-4 shrink-0" aria-hidden="true" />
              <span>{bookingLabel}</span>
            </Link>
          </div>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                className="inline-flex size-9 items-center justify-center rounded-full border border-line-strong bg-white text-ink shadow-2xs transition-colors hover:border-teal-mid/50 hover:bg-mint hover:text-teal-deep sm:size-10 sm:rounded-xl lg:hidden"
                aria-label={tCommon('menu')}
              >
                <Menu className="size-4.5 sm:size-5" aria-hidden="true" />
              </button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="flex h-full w-[min(86vw,21rem)] flex-col gap-0 border-l border-line bg-white p-0 shadow-2xl"
            >
              <SheetTitle className="sr-only">{tCommon('menu')}</SheetTitle>

              {/* Drawer header */}
              <div className="flex h-16 shrink-0 items-center border-b border-line bg-warm/60 pl-5 pr-14">
                <SmartImage
                  src={logoSrc}
                  alt={settings?.centerName || tCommon('appName')}
                  width={BRAND_LOGOS.primary.width}
                  height={BRAND_LOGOS.primary.height}
                  className="h-9 w-auto max-w-full object-contain object-left"
                  fallback={BRAND_LOGOS.primary.src}
                />
              </div>

              {/* Scrollable mobile links */}
              <div className="flex-1 overflow-y-auto px-4 py-4">
                <nav className="flex flex-col gap-1" aria-label={tCommon('menu')}>
                  {navItems.map((item) => {
                    const active =
                      item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpen(false)}
                        aria-current={active ? 'page' : undefined}
                        className={`flex items-center justify-between rounded-xl px-3.5 py-3 text-[15px] font-semibold transition-all ${
                          active
                            ? 'bg-mint text-teal-deep shadow-[inset_3px_0_0_var(--brand-teal-deep)]'
                            : 'text-ink-soft hover:bg-warm hover:text-ink'
                        }`}
                      >
                        <span>{item.label}</span>
                        <ChevronRight
                          className={`size-4 shrink-0 ${active ? 'text-teal-deep' : 'text-ink-mute/60'}`}
                          aria-hidden="true"
                        />
                      </Link>
                    );
                  })}
                </nav>

                <div className="mt-5 flex items-center justify-between rounded-xl border border-line bg-warm/60 px-3.5 py-2.5">
                  <span className="text-xs font-semibold text-ink-mute">{tCommon('language')}</span>
                  <LanguageSwitcher />
                </div>
              </div>

              {/* Drawer footer CTAs */}
              <div className="shrink-0 space-y-2.5 border-t border-line bg-warm/50 p-4">
                <Link
                  href={bookingHref}
                  onClick={() => setOpen(false)}
                  className="btn-primary min-h-11! w-full rounded-xl!"
                >
                  <CalendarPlus className="size-4 shrink-0" aria-hidden="true" />
                  <span>{bookingLabel}</span>
                </Link>
                {settings?.phone ? (
                  <a
                    href={telHref(settings.phone)}
                    className="btn-secondary min-h-10! w-full rounded-xl!"
                  >
                    <Phone className="size-4 shrink-0 text-teal-mid" aria-hidden="true" />
                    <span className="tnum">{settings.phone}</span>
                  </a>
                ) : null}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </Container>
    </header>
  );
}
