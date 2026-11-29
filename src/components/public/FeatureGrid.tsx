import { pickLocalized } from '@/lib/localized';
import type { FeatureItem, Locale } from '@/lib/types';
import {
  CheckCircle2,
  HeartPulse,
  Languages,
  MessageSquare,
  Microscope,
  ScanLine,
  ShieldCheck,
  Stethoscope,
  type LucideIcon,
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  'check-circle': CheckCircle2,
  languages: Languages,
  'heart-pulse': HeartPulse,
  'flask-conical': Microscope,
  scan: ScanLine,
  armchair: ShieldCheck,
  'messages-square': MessageSquare,
  'message-square': MessageSquare,
};

/**
 * Two distinct treatments for feature lists so "Why choose us" and
 * "Facilities" never read as the same component twice:
 *
 * - `split`  — one dominant lead statement + hairline supporting rows
 * - `index`  — oversized display numerals in a two-column running list
 */
export function FeatureGrid({
  items,
  locale,
  variant = 'split',
}: {
  items: FeatureItem[];
  locale: Locale;
  variant?: 'split' | 'index';
}) {
  if (!items.length) return null;

  if (variant === 'index') {
    return (
      <ol className="grid gap-x-10 sm:grid-cols-2">
        {items.map((item, position) => (
          <li
            key={`${pickLocalized(item.title, locale)}-${position}`}
            className="flex min-w-0 gap-4 border-b border-line py-5 first:pt-0 sm:gap-6 sm:py-6 nth-last-[-n+1]:border-b-0 sm:nth-last-[-n+2]:border-b-0"
          >
            <span className="display-face tnum w-9 shrink-0 text-[1.75rem] leading-none text-teal-mid/45 sm:w-12 sm:text-[2.25rem]">
              {String(position + 1).padStart(2, '0')}
            </span>
            <div className="min-w-0">
              <h3 className="wrap-break-word text-[15px] font-semibold leading-[1.4] tracking-[-.02em] text-ink sm:text-base">
                {pickLocalized(item.title, locale)}
              </h3>
              <p className="mt-1.5 text-[13px] leading-[1.65] text-ink-mute sm:text-sm">
                {pickLocalized(item.description, locale)}
              </p>
            </div>
          </li>
        ))}
      </ol>
    );
  }

  const [lead, ...supporting] = items;
  const LeadIcon = ICONS[lead.icon?.toLowerCase() ?? ''] ?? Stethoscope;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] lg:gap-14">
      <article className="relative flex min-h-56 flex-col justify-between overflow-hidden rounded-card bg-teal-dark p-6 text-white sm:min-h-72 sm:p-8">
        <span
          aria-hidden="true"
          className="absolute -bottom-24 -right-12 size-60 rounded-full border border-white/10"
        />
        <span
          aria-hidden="true"
          className="absolute -bottom-10 -right-28 size-44 rounded-full border border-white/[.07]"
        />
        <span className="relative inline-flex size-11 items-center justify-center rounded-xl bg-white/10 text-teal-bright">
          <LeadIcon aria-hidden="true" className="size-5" />
        </span>
        <div className="relative mt-10">
          <h3 className="max-w-md text-2xl font-semibold leading-[1.2] tracking-[-.03em] sm:text-3xl">
            {pickLocalized(lead.title, locale)}
          </h3>
          <p className="mt-3 max-w-lg text-sm leading-6 text-white/70">
            {pickLocalized(lead.description, locale)}
          </p>
        </div>
      </article>

      {supporting.length ? (
        <div className="divide-y divide-line border-y border-line">
          {supporting.map((item, index) => {
            const Icon = ICONS[item.icon?.toLowerCase() ?? ''] ?? Stethoscope;
            return (
              <article
                key={`${pickLocalized(item.title, locale)}-${index}`}
                className="flex gap-4 py-5 first:pt-5 sm:gap-5"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-mint text-teal-deep">
                  <Icon aria-hidden="true" className="size-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="wrap-break-word text-[15px] font-semibold leading-[1.4] text-ink sm:text-base">
                    {pickLocalized(item.title, locale)}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-[1.65] text-ink-mute sm:text-sm">
                    {pickLocalized(item.description, locale)}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
