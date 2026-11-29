import { SmartImage } from '@/components/shared/SmartImage';
import { Link } from '@/i18n/navigation';
import { pickLocalized } from '@/lib/localized';
import type { Department, Locale } from '@/lib/types';
import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  ArrowUpRight,
  Baby,
  Bone,
  Brain,
  Ear,
  Fingerprint,
  FlaskConical,
  HeartPulse,
  Microscope,
  ScanLine,
  Stethoscope,
  Venus,
} from 'lucide-react';
import { useTranslations } from 'next-intl';

const DEPARTMENT_ICONS: Record<string, LucideIcon> = {
  // keyed by admin-provided `icon` first, then by slug
  'heart-pulse': HeartPulse,
  heart: HeartPulse,
  cardiology: HeartPulse,
  stethoscope: Stethoscope,
  medicine: Stethoscope,
  gynecology: Venus,
  venus: Venus,
  baby: Baby,
  pediatrics: Baby,
  bone: Bone,
  orthopedics: Bone,
  brain: Brain,
  neurology: Brain,
  ear: Ear,
  ent: Ear,
  fingerprint: Fingerprint,
  dermatology: Fingerprint,
  microscope: Microscope,
  pathology: Microscope,
  'scan-line': ScanLine,
  scan: ScanLine,
  imaging: ScanLine,
  'flask-conical': FlaskConical,
  laboratory: FlaskConical,
};

// A restrained accent rotation so adjacent tiles read distinctly without
// inventing per-department colors.
const ACCENTS = [
  'var(--brand-teal-deep)',
  'var(--brand-teal-mid)',
  'var(--brand-teal-bright)',
  'var(--brand-teal-dark)',
] as const;

function accentFor(seed: string, index?: number): string {
  if (typeof index === 'number') return ACCENTS[index % ACCENTS.length];
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return ACCENTS[hash % ACCENTS.length];
}

export function DepartmentIcon({
  department,
  className = 'size-6',
}: {
  department: Department;
  className?: string;
}) {
  const key = (department.icon || department.slug || '').toLowerCase().trim();
  const Icon = DEPARTMENT_ICONS[key] ?? DEPARTMENT_ICONS[department.slug] ?? Activity;
  return <Icon aria-hidden="true" className={className} />;
}

/**
 * Icon-led department tile. Its own identity — not a copy of the compact
 * TestCard or the image-focused DoctorCard. A distinct accent rule, a
 * tinted icon plate, an editorial description, honest test count when
 * known, and a single explore affordance.
 */
export function DepartmentCard({
  department,
  locale,
  index,
  testCount,
  variant = 'tile',
  href,
}: {
  department: Department;
  locale: Locale;
  index?: number;
  /** Published test count; renders only when known. */
  testCount?: number | null;
  variant?: 'tile' | 'editorial';
  /** Override destination; defaults to the department detail page. */
  href?: string;
}) {
  const t = useTranslations('departments');
  const name = pickLocalized(department.name, locale, t('notFound'));
  const description = pickLocalized(department.description, locale);
  const accent = accentFor(department.slug, index);
  const count = testCount ?? department.testCount ?? null;
  const linkHref = href ?? `/departments/${department.slug}`;

  const plate = department.image?.url ? (
    <SmartImage
      src={department.image.url}
      alt=""
      fill
      sizes="64px"
      className="object-cover"
      fallback="/images/placeholder.svg"
    />
  ) : (
    <DepartmentIcon department={department} className="size-6 sm:size-7" />
  );

  if (variant === 'editorial') {
    return (
      <Link
        href={linkHref}
        className="group relative flex min-w-0 flex-col gap-4 overflow-hidden rounded-card border border-line bg-white p-5 outline-none transition-[border-color,box-shadow] duration-300 hover:border-teal-mid/45 hover:shadow-soft focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      >
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1"
          style={{ background: accent }}
        />
        <span className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-mint text-teal-deep transition-colors duration-300 group-hover:bg-teal-deep group-hover:text-white">
          {plate}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="min-w-0 wrap-break-word text-base font-semibold leading-6 tracking-[-.02em] text-ink">
            {name}
          </span>
          {description ? (
            <span className="mt-1.5 line-clamp-2 text-[13px] leading-5 text-ink-mute">
              {description}
            </span>
          ) : null}
          <span className="mt-4 flex items-center justify-between gap-2">
            {count != null ? (
              <span className="tnum text-[11px] font-medium text-ink-mute">
                {count} {t('testsCountLabel')}
              </span>
            ) : (
              <span />
            )}
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-widest text-teal-deep">
              {t('viewDepartment')}
              <ArrowUpRight
                className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </span>
          </span>
        </span>
      </Link>
    );
  }

  return (
    <Link
      href={linkHref}
      className="group relative flex min-w-0 gap-4 overflow-hidden rounded-card border border-line bg-white p-4 outline-none transition-[border-color,background-color,box-shadow] duration-300 hover:border-teal-mid/45 hover:bg-[#fcfefd] hover:shadow-soft focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:gap-5 sm:p-5"
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-0.75"
        style={{ background: accent }}
      />

      <span className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-mint text-teal-deep transition-colors duration-300 group-hover:bg-teal-deep group-hover:text-white sm:size-16">
        {plate}
      </span>

      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-2">
          <span className="min-w-0 wrap-break-word text-[15px] font-semibold leading-6 tracking-[-.02em] text-ink sm:text-base">
            {name}
          </span>
          {department.code ? (
            <span className="tnum shrink-0 rounded border border-line px-1.5 py-px text-[9px] font-semibold uppercase tracking-widest text-ink-mute">
              {department.code}
            </span>
          ) : null}
        </span>

        {description ? (
          <span className="mt-1 line-clamp-2 text-[13px] leading-5 text-ink-mute">
            {description}
          </span>
        ) : null}

        <span className="mt-auto flex items-center justify-between gap-2 pt-2.5">
          {count != null ? (
            <span className="tnum text-[10px] font-semibold uppercase tracking-[.08em] text-ink-mute">
              {count} {t('testsCountLabel')}
            </span>
          ) : (
            <span />
          )}
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-teal-deep">
            {t('viewDepartment')}
            <ArrowUpRight
              className="size-3.5 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </span>
        </span>
      </span>
    </Link>
  );
}
