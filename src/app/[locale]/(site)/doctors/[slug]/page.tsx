import { DoctorCard } from '@/components/public/DoctorCard';
import { Breadcrumb } from '@/components/shared/Breadcrumb';
import { Container } from '@/components/shared/Container';
import { PublicDataNotice } from '@/components/shared/PublicDataNotice';
import { SectionHead } from '@/components/shared/SectionHead';
import { SmartImage } from '@/components/shared/SmartImage';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { ApiError, publicData, publicDataOrNull } from '@/lib/api';
import { pickLocalized, telHref, whatsappHref } from '@/lib/localized';
import { localizedMetadata } from '@/lib/seo';
import type { Doctor, Locale } from '@/lib/types';
import { Award, Building2, Clock, Mail, MessageCircle, Phone } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';

const WEEK_DAYS = ['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday'];

async function getDoctor(slug: string): Promise<Doctor | null> {
  try {
    return await publicData<Doctor>(`/api/v1/doctors/${encodeURIComponent(slug)}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const doctor = await getDoctor(slug);
  const currentLocale = locale as Locale;
  if (!doctor) return {};
  return localizedMetadata({
    locale: currentLocale,
    path: `/doctors/${slug}`,
    title:
      pickLocalized(doctor.seo?.metaTitle, currentLocale) ||
      pickLocalized(doctor.name, currentLocale),
    description:
      pickLocalized(doctor.seo?.metaDescription, currentLocale) ||
      pickLocalized(doctor.specialization, currentLocale),
    image: doctor.seo?.ogImage?.url,
  });
}

export default async function DoctorDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const currentLocale = locale as Locale;
  const t = await getTranslations({ locale, namespace: 'doctors' });
  const tCommon = await getTranslations({ locale, namespace: 'common' });

  const doctor = await getDoctor(slug);
  if (!doctor) notFound();

  const name = pickLocalized(doctor.name, currentLocale);
  const designation = pickLocalized(doctor.designation, currentLocale);
  const specialization = pickLocalized(doctor.specialization, currentLocale);
  const qualification = pickLocalized(doctor.qualification, currentLocale);
  const biography = pickLocalized(doctor.biography, currentLocale);
  const departmentName = doctor.department
    ? pickLocalized(doctor.department.name, currentLocale)
    : '';
  const departmentId = doctor.department?.id;
  const search = new URLSearchParams({ limit: '5' });
  if (departmentId) search.set('department', departmentId);
  const relatedData = await publicDataOrNull<Doctor[]>(`/api/v1/doctors?${search.toString()}`);
  const related = (relatedData ?? []).filter((item) => item.slug !== doctor.slug).slice(0, 4);
  const hasDataErrors = relatedData === null;

  const phone = doctor.appointmentPhone || '';
  const whatsapp = doctor.whatsapp || '';

  return (
    <Container className="py-8 sm:py-12">
      <Breadcrumb
        className="mb-8"
        items={[
          { label: tCommon('home'), href: '/' },
          { label: t('title'), href: '/doctors' },
          { label: name },
        ]}
      />
      {hasDataErrors ? (
        <PublicDataNotice
          title={tCommon('dataLoadErrorTitle')}
          description={tCommon('dataLoadErrorDescription')}
          retryLabel={tCommon('retry')}
        />
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[minmax(280px,380px)_1fr] lg:gap-12">
        {/* --- Portrait + contact rail -------------------------------- */}
        <div className="space-y-4 self-start lg:sticky lg:top-24">
          <div className="relative aspect-4/4.5 w-full overflow-hidden rounded-card bg-mint">
            <SmartImage
              src={doctor.image?.url}
              alt={
                pickLocalized(doctor.image?.altText, currentLocale) || t('portraitAlt', { name })
              }
              fill
              sizes="320px"
              className="object-cover object-top"
              fallback="/images/doctor.svg"
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {phone ? (
              <Button asChild className="w-full">
                <a href={telHref(phone)}>
                  <Phone className="size-4" /> {t('call')}
                </a>
              </Button>
            ) : null}
            {whatsapp ? (
              <Button asChild variant="outline" className="w-full">
                <a href={whatsappHref(whatsapp)} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="size-4" /> {t('whatsapp')}
                </a>
              </Button>
            ) : null}
            {doctor.email ? (
              <Button asChild variant="outline" className="w-full">
                <a href={`mailto:${doctor.email}`}>
                  <Mail className="size-4" /> {doctor.email}
                </a>
              </Button>
            ) : null}
            {!phone && !whatsapp ? (
              <p className="text-xs text-muted-foreground">{t('noPhone')}</p>
            ) : null}
            <Button asChild variant="outline" className="w-full">
              <Link href="/contact">{t('bookAppointment')}</Link>
            </Button>
          </div>
        </div>

        {/* --- Profile ------------------------------------------------ */}
        <div className="min-w-0 space-y-7">
          <div className="border-b border-line pb-6">
            <p className="eyebrow mb-3">{t('specialization')}</p>
            <h1 className="wrap-break-word text-title font-semibold tracking-tight text-ink">
              {name}
            </h1>
            {designation ? (
              <p className="mt-2 text-lg font-medium text-teal-deep">{designation}</p>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              {doctor.featured ? <Badge>{t('featured')}</Badge> : null}
              {doctor.department ? (
                <Badge variant="secondary">
                  <Building2 className="mr-1 size-3" />
                  {departmentName}
                </Badge>
              ) : null}
              {doctor.experienceYears > 0 ? (
                <Badge variant="outline">
                  <Award className="mr-1 size-3" />
                  {doctor.experienceYears} {t('years')}
                </Badge>
              ) : null}
            </div>
          </div>

          {specialization || qualification ? (
            <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
              {specialization ? (
                <div>
                  <p className="eyebrow">{t('specialization')}</p>
                  <p className="mt-1.5 text-sm font-medium leading-6 text-ink-soft">
                    {specialization}
                  </p>
                </div>
              ) : null}
              {qualification ? (
                <div>
                  <p className="eyebrow">{t('qualification')}</p>
                  <p className="mt-1.5 text-sm font-medium leading-6 text-ink-soft">
                    {qualification}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}

          {biography ? (
            <section>
              <h2 className="mb-3 text-headline font-semibold tracking-[-.02em] text-ink">
                {t('biography')}
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-ink-mute">
                {biography}
              </p>
            </section>
          ) : null}

          <section>
            <h2 className="mb-4 flex items-center gap-2 text-headline font-semibold tracking-[-.02em] text-ink">
              <Clock className="size-4 text-primary" aria-hidden="true" /> {t('schedule')}
            </h2>
            {doctor.visitingSchedule?.length ? (
              <div className="overflow-x-auto rounded-card border border-line">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-left text-xs uppercase tracking-[.06em] text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">{tCommon('day')}</th>
                      <th className="px-4 py-2.5 font-semibold">{tCommon('time')}</th>
                      <th className="px-4 py-2.5 font-semibold">{t('chamber')}</th>
                      <th className="px-4 py-2.5 font-semibold">{tCommon('status')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {WEEK_DAYS.map((day) => {
                      const slots = doctor.visitingSchedule.filter((s) => s.day === day);
                      if (!slots.length) return null;
                      return slots.map((slot, i) => (
                        <tr key={`${day}-${i}`}>
                          <td className="px-4 py-2.5 font-medium">{tCommon(`days.${day}`)}</td>
                          <td className="tnum px-4 py-2.5">
                            {slot.startTime || '—'}–{slot.endTime || '—'}
                          </td>
                          <td className="px-4 py-2.5">{slot.room || tCommon('notAvailable')}</td>
                          <td className="px-4 py-2.5">
                            {slot.isAvailable ? (
                              <span className="inline-flex items-center gap-1.5 font-medium text-teal-deep">
                                <span className="size-1.5 rounded-full bg-success" />
                                {t('available')}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">{t('unavailable')}</span>
                            )}
                          </td>
                        </tr>
                      ));
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{tCommon('notAvailable')}</p>
            )}
          </section>
        </div>
      </div>

      {related.length ? (
        <section className="mt-12 border-t border-line pt-10">
          <SectionHead title={t('related')} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5 xl:grid-cols-4">
            {related.map((d) => (
              <DoctorCard key={d.id} doctor={d} locale={currentLocale} />
            ))}
          </div>
        </section>
      ) : null}
    </Container>
  );
}
