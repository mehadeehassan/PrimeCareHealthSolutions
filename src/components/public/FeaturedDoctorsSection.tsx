import { DoctorCard } from '@/components/public/DoctorCard';
import { Container, Section } from '@/components/shared/Container';
import { Reveal } from '@/components/shared/Reveal';
import { SectionHead } from '@/components/shared/SectionHead';
import { Link } from '@/i18n/navigation';
import type { Doctor, Locale } from '@/lib/types';
import { ArrowUpRight } from 'lucide-react';

interface FeaturedDoctorsSectionProps {
  doctors: Doctor[];
  locale: Locale;
  title: string;
  subtitle: string;
  viewAllLabel: string;
  emptyTitle: string;
  emptyDescription: string;
}

export function FeaturedDoctorsSection({
  doctors,
  locale,
  title,
  subtitle,
  viewAllLabel,
  emptyTitle,
  emptyDescription,
}: FeaturedDoctorsSectionProps) {
  return (
    <Section id="featured-doctors" tone="warm">
      <Container>
        <SectionHead
          eyebrow={subtitle}
          title={title}
          action={
            <Link href="/doctors" className="link-quiet">
              {viewAllLabel}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          }
        />

        {doctors.length ? (
          <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5 xl:grid-cols-4">
            {doctors.map((doctor, index) => (
              <Reveal key={doctor.id} delay={Math.min(index, 4) * 60} className="h-full">
                <DoctorCard doctor={doctor} locale={locale} />
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="rounded-card border border-dashed border-line-strong bg-white px-6 py-12 text-center">
            <p className="text-base font-semibold text-ink">{emptyTitle}</p>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-ink-mute">
              {emptyDescription}
            </p>
            <Link href="/doctors" className="btn-primary mt-5">
              {viewAllLabel}
            </Link>
          </div>
        )}
      </Container>
    </Section>
  );
}
