import { SmartImage } from '@/components/shared/SmartImage';
import { Link } from '@/i18n/navigation';
import { pickLocalized } from '@/lib/localized';
import type { Doctor, Locale } from '@/lib/types';
import { ArrowRight, Award, CalendarDays, CalendarPlus, Sparkles, UserRound } from 'lucide-react';
import { useTranslations } from 'next-intl';

/**
 * Refined, portrait-first medical professional card with clear visual
 * hierarchy, readable credentials, and full-width non-wrapping action buttons.
 */
export function DoctorCard({ doctor, locale }: { doctor: Doctor; locale: Locale }) {
  const t = useTranslations('doctors');
  const tCommon = useTranslations('common');
  const name = pickLocalized(doctor.name, locale, t('notFound'));
  const designation = pickLocalized(doctor.designation, locale);
  const qualification = pickLocalized(doctor.qualification, locale);
  const specialization = pickLocalized(doctor.specialization, locale);
  const department = pickLocalized(doctor.department?.name, locale);
  const availableSlot = doctor.visitingSchedule?.find((slot) => slot.isAvailable);
  const showSpecializationPill = Boolean(specialization && specialization !== designation);

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-line/90 bg-white shadow-[0_2px_14px_-6px_rgb(7_59_55/.1)] transition-all duration-300 hover:-translate-y-1 hover:border-teal-mid/40 hover:shadow-[0_22px_40px_-24px_rgb(7_59_55/.28)]">
      <Link
        href={`/doctors/${doctor.slug}`}
        className="relative block aspect-[4/4.3] shrink-0 overflow-hidden bg-linear-to-b from-[#eaf5f1] to-[#d9eee7]"
        aria-label={t('portraitAlt', { name })}
      >
        <SmartImage
          src={doctor.image?.url}
          alt={pickLocalized(doctor.image?.altText, locale) || t('portraitAlt', { name })}
          fill
          sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 25vw"
          className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          fallback="/images/doctor.svg"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-teal-dark/75 via-teal-dark/20 to-transparent"
        />

        {availableSlot ? (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-teal-deep shadow-sm ring-1 ring-black/5 backdrop-blur-sm">
            <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
            {t('available')}
          </span>
        ) : null}

        {doctor.featured ? (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-teal-dark/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[.08em] text-white ring-1 ring-white/20 backdrop-blur-md">
            <Sparkles className="size-3 text-teal-bright" aria-hidden="true" />
            {t('featured')}
          </span>
        ) : null}

        {department ? (
          <span className="absolute bottom-3 left-3 inline-flex max-w-[calc(100%-1.5rem)] items-center truncate rounded-full border border-white/20 bg-teal-dark/75 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[.12em] text-white backdrop-blur-md">
            {department}
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="wrap-break-word text-[16px] font-semibold leading-[1.3] tracking-[-.02em] text-ink sm:text-[17px]">
          <Link
            href={`/doctors/${doctor.slug}`}
            className="transition-colors hover:text-teal-deep focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            {name}
          </Link>
        </h3>

        {designation ? (
          <p className="mt-1 line-clamp-1 text-[13px] font-medium leading-5 text-teal-deep wrap-anywhere">
            {designation}
          </p>
        ) : specialization ? (
          <p className="mt-1 line-clamp-1 text-[13px] font-medium leading-5 text-teal-deep wrap-anywhere">
            {specialization}
          </p>
        ) : null}

        {qualification ? (
          <p className="mt-0.5 line-clamp-1 text-xs leading-5 text-ink-mute wrap-anywhere">
            {qualification}
          </p>
        ) : null}

        {showSpecializationPill ? (
          <p className="mt-2 inline-flex w-fit max-w-full items-center truncate rounded-lg bg-mint/80 px-2.5 py-1 text-[11px] font-medium text-teal-deep">
            <span className="truncate">{specialization}</span>
          </p>
        ) : null}

        {doctor.experienceYears > 0 || availableSlot ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-xl border border-line/80 bg-warm/80 px-3 py-2 text-[11.5px] leading-4 text-ink-soft">
            {doctor.experienceYears > 0 ? (
              <span className="tnum inline-flex items-center gap-1.5 font-medium">
                <Award className="size-3.5 shrink-0 text-teal-mid" aria-hidden="true" />
                <span>
                  <strong className="font-semibold text-teal-deep">{doctor.experienceYears}</strong>{' '}
                  {t('years')}
                </span>
              </span>
            ) : null}
            {availableSlot ? (
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <CalendarDays className="size-3.5 shrink-0 text-teal-mid" aria-hidden="true" />
                <span className="truncate font-medium">{tCommon(`days.${availableSlot.day}`)}</span>
                {availableSlot.startTime && availableSlot.endTime ? (
                  <span className="tnum whitespace-nowrap text-ink-mute">
                    {availableSlot.startTime}–{availableSlot.endTime}
                  </span>
                ) : null}
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="mt-auto flex flex-col gap-2 pt-4">
          <Link
            href={`/contact?subject=${encodeURIComponent(`${t('bookAppointment')}: ${name}`)}`}
            className="btn-primary w-full min-h-10! rounded-xl! px-4! text-[13px]!"
          >
            <CalendarPlus className="size-4 shrink-0" aria-hidden="true" />
            <span>{t('bookAppointment')}</span>
          </Link>
          <Link
            href={`/doctors/${doctor.slug}`}
            className="btn-soft group/link w-full min-h-9! rounded-xl! px-4! text-xs!"
          >
            <UserRound className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{t('viewProfile')}</span>
            <ArrowRight
              className="size-3.5 shrink-0 transition-transform duration-200 group-hover/link:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </article>
  );
}
