'use client';

import { SmartImage } from '@/components/shared/SmartImage';
import { Link } from '@/i18n/navigation';
import { pickLocalized } from '@/lib/localized';
import type { DoctorHeroSlide, Locale } from '@/lib/types';
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState, type ReactNode } from 'react';

export interface HeroStat {
  label: string;
  value: number;
}

interface HeroSectionProps {
  slides: DoctorHeroSlide[];
  heading: string;
  eyebrow: string;
  introduction: string;
  appointmentLabel: string;
  appointmentHref: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  fallbackImage?: string;
  fallbackImageAlt?: string;
  stats?: HeroStat[];
  /** Docked under the hero — used for the quick test search. */
  children?: ReactNode;
}

function subscribeToMediaQuery(media: MediaQueryList, listener: () => void): () => void {
  if (typeof media.addEventListener === 'function') {
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }
  media.addListener(listener);
  return () => media.removeListener(listener);
}

/**
 * Full-bleed deep-teal hero. Composition (left copy / right portrait / stats
 * rail) stays identical whether or not the admin has configured doctor hero
 * slides — the carousel only changes what occupies the right-hand plate.
 *
 * The quick-test search docks over the bottom edge of this section.
 */
export function HeroSection({
  slides,
  heading,
  eyebrow,
  introduction,
  appointmentLabel,
  appointmentHref,
  secondaryLabel,
  secondaryHref,
  fallbackImage = '/images/placeholder.svg',
  fallbackImageAlt = '',
  stats = [],
  children,
}: HeroSectionProps) {
  const locale = useLocale() as Locale;
  const t = useTranslations('home');
  const tDoctors = useTranslations('doctors');
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [wideScreen, setWideScreen] = useState(false);

  const slide = slides[activeIndex];
  const doctor = slide?.doctor;

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    update();
    return subscribeToMediaQuery(media, update);
  }, []);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(min-width: 1024px)');
    const update = () => setWideScreen(media.matches);
    update();
    return subscribeToMediaQuery(media, update);
  }, []);

  useEffect(() => {
    if (!wideScreen || paused || reducedMotion || slides.length < 2) return;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [slides.length, paused, reducedMotion, wideScreen]);

  const move = (direction: -1 | 1) => {
    setActiveIndex((current) => (current + direction + slides.length) % slides.length);
  };

  const doctorName = doctor ? pickLocalized(doctor.name, locale) : '';
  const designation = doctor ? pickLocalized(doctor.designation, locale) : '';
  const department = doctor?.department ? pickLocalized(doctor.department.name, locale) : '';
  const appointmentUrl = appointmentHref.startsWith('/contact')
    ? `${appointmentHref}${appointmentHref.includes('?') ? '&' : '?'}subject=${encodeURIComponent(doctorName || heading)}`
    : appointmentHref;

  const imageSrc = doctor ? doctor.image?.url : fallbackImage;
  const imageAlt = doctor ? tDoctors('portraitAlt', { name: doctorName }) : fallbackImageAlt;

  return (
    <section
      className="relative isolate overflow-hidden bg-teal-dark text-white"
      aria-label={eyebrow || t('doctorCarouselLabel')}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onKeyDown={(event) => {
        if (!slides.length) return;
        if (event.key === 'ArrowLeft') move(-1);
        if (event.key === 'ArrowRight') move(1);
      }}
    >
      {/* Single restrained wash — no stacked gradients */}
      <span
        aria-hidden="true"
        className="absolute inset-0 -z-10 opacity-70"
        style={{
          background: 'radial-gradient(110% 80% at 8% 12%, rgb(0 169 154 / .42), transparent 55%)',
        }}
      />
      <span
        aria-hidden="true"
        className="absolute -left-24 top-1/3 -z-10 size-104 rounded-full border border-white/6"
      />

      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-stretch gap-0 lg:min-h-132 lg:grid-cols-[1.04fr_.96fr]">
          {/* --- Copy ------------------------------------------------- */}
          <div className="flex flex-col justify-center py-12 sm:py-16 lg:py-20 lg:pr-12 xl:pr-16">
            <p className="motion-enter flex items-center gap-3 text-[11px] font-bold uppercase tracking-[.22em] text-teal-bright">
              <span aria-hidden="true" className="h-px w-8 bg-teal-bright/60" />
              {eyebrow || t('doctorCarouselLabel')}
            </p>

            <h1 className="motion-enter mt-5 max-w-[16ch] text-display font-semibold text-white">
              {heading}
            </h1>

            {introduction ? (
              <p className="motion-enter-delayed mt-5 max-w-[46ch] text-lede text-white/72">
                {introduction}
              </p>
            ) : null}

            {doctor ? (
              <div className="motion-enter-delayed mt-7 max-w-lg border-l-2 border-teal-bright/70 pl-4">
                {designation ? (
                  <p className="text-[11px] font-bold uppercase tracking-[.16em] text-teal-bright">
                    {designation}
                  </p>
                ) : null}
                <p className="mt-1.5 text-lg font-semibold tracking-[-.02em] text-white sm:text-xl">
                  {doctorName}
                </p>
                <p className="mt-1 text-sm text-white/65">
                  {pickLocalized(doctor.specialization, locale)}
                  {department ? <span aria-hidden="true"> · </span> : null}
                  {department}
                </p>
              </div>
            ) : null}

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={appointmentUrl}
                className="inline-flex min-h-12 items-center gap-2 rounded-control bg-white px-6 text-sm font-semibold text-teal-dark transition-colors hover:bg-mint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-teal-dark"
              >
                <CalendarDays className="size-4" aria-hidden="true" />
                {appointmentLabel || t('cta')}
              </Link>
              {(secondaryLabel || secondaryHref) && (
                <Link
                  href={secondaryHref || '/tests'}
                  className="link-quiet min-h-12! rounded-control! border! border-white/25! px-5! text-sm! text-white! hover:bg-white/10! hover:text-white!"
                >
                  {secondaryLabel || t('exploreTests')}
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              )}
            </div>

            {stats.length ? (
              <dl className="mt-10 grid max-w-lg grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-6">
                {stats.map((stat) => (
                  <div key={stat.label} className="min-w-0 px-2 first:pl-0 last:pr-0 sm:px-3">
                    <dd className="tnum text-xl font-semibold leading-none tracking-[-.04em] text-teal-bright sm:text-3xl">
                      {new Intl.NumberFormat(locale === 'bn' ? 'bn-BD' : 'en-US').format(
                        stat.value,
                      )}
                    </dd>
                    <dt className="mt-2 wrap-break-word text-[9.5px] font-semibold uppercase leading-4 tracking-[.08em] text-white/55 sm:text-[10px] sm:tracking-widest">
                      {stat.label}
                    </dt>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>

          {/* --- Portrait plate --------------------------------------- */}
          <div className="relative -mx-4 min-h-76 overflow-hidden bg-teal-deep sm:-mx-6 lg:mx-0 lg:min-h-full">
            <div
              key={`portrait-${doctor?.id ?? 'static'}`}
              className="doctor-hero-enter absolute inset-0"
            >
              <SmartImage
                src={imageSrc}
                alt={imageAlt}
                fill
                fetchPriority="high"
                sizes="(max-width: 1024px) 100vw, 48vw"
                className="object-cover object-[center_18%]"
                fallback="/images/doctor.svg"
              />
            </div>
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-linear-to-t from-teal-dark via-teal-dark/25 to-transparent lg:bg-linear-to-r lg:from-teal-dark lg:via-teal-dark/10 lg:to-transparent"
            />

            {doctor ? (
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 sm:p-6 lg:pl-8">
                <div className="min-w-0">
                  <p className="truncate text-[10px] font-bold uppercase tracking-[.16em] text-teal-bright">
                    {department || t('doctorCarouselLabel')}
                  </p>
                  <p className="mt-1 truncate text-lg font-semibold tracking-[-.02em] text-white sm:text-xl">
                    {doctorName}
                  </p>
                </div>

                {slides.length > 1 ? (
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => move(-1)}
                      aria-label={t('previousDoctor')}
                      className="inline-flex size-9 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <ArrowLeft className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(1)}
                      aria-label={t('nextDoctor')}
                      className="inline-flex size-9 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <ArrowRight className="size-4" />
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}

            {slides.length > 1 ? (
              <div
                className="absolute inset-x-4 top-4 flex items-center justify-end gap-1.5 sm:inset-x-6"
                role="group"
                aria-label={t('doctorCarouselNavigation')}
              >
                {slides.map((item, index) => (
                  <button
                    key={item.doctor.id}
                    type="button"
                    onClick={() => setActiveIndex(index)}
                    aria-label={t('goToDoctor', {
                      number: index + 1,
                      name: pickLocalized(item.doctor.name, locale),
                    })}
                    aria-current={index === activeIndex ? 'true' : undefined}
                    className={`h-1.5 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      index === activeIndex ? 'w-7 bg-white' : 'w-3 bg-white/35 hover:bg-white/60'
                    }`}
                  />
                ))}
                <span
                  className="tnum ml-2 hidden text-[11px] font-semibold text-white/60 sm:inline"
                  aria-live="polite"
                >
                  {String(activeIndex + 1).padStart(2, '0')} /{' '}
                  {String(slides.length).padStart(2, '0')}
                </span>
              </div>
            ) : null}
          </div>
        </div>

        {children ? (
          <div className="relative z-10 pt-5 pb-8 sm:pt-6 sm:pb-10 lg:pt-0 lg:pb-12">
            {children}
          </div>
        ) : null}
      </div>
    </section>
  );
}
