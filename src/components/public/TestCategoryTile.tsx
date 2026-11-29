import { SmartImage } from '@/components/shared/SmartImage';
import { Link } from '@/i18n/navigation';
import { pickLocalized } from '@/lib/localized';
import type { Locale, TestCategory } from '@/lib/types';
import { Check, Microscope } from 'lucide-react';

/**
 * Category is a *navigation* control, not content: it reads as a grouped
 * filter tile with an unmistakable selected state, and always shows which
 * department it belongs to so Department → Category → Test stays legible.
 */
export function TestCategoryTile({
  category,
  locale,
  selected = false,
  testCount,
}: {
  category: TestCategory;
  locale: Locale;
  selected?: boolean;
  /** Number of tests in this category; renders only when known. */
  testCount?: number | null;
}) {
  const name = pickLocalized(category.name, locale);
  const department =
    typeof category.departmentId === 'object' && category.departmentId
      ? pickLocalized(category.departmentId.name, locale)
      : '';

  return (
    <Link
      href={`/tests?category=${encodeURIComponent(category.id)}`}
      aria-current={selected ? 'page' : undefined}
      className={`group flex min-w-0 items-center gap-3 rounded-control border px-3 py-2.5 outline-none transition-[background-color,border-color,color] duration-200 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
        selected
          ? 'border-teal-deep bg-teal-deep text-white'
          : 'border-line bg-white hover:border-teal-mid/50 hover:bg-mint'
      }`}
    >
      <span
        className={`relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg transition-colors ${
          selected ? 'bg-white/15 text-white' : 'bg-mint text-teal-deep'
        }`}
      >
        {category.image?.url ? (
          <SmartImage
            src={category.image.url}
            alt=""
            fill
            sizes="36px"
            className="object-cover"
            fallback="/images/test.svg"
          />
        ) : (
          <Microscope aria-hidden="true" className="size-4" />
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span
          className={`block truncate text-[13px] font-semibold leading-5 ${selected ? 'text-white' : 'text-ink'}`}
        >
          {name}
        </span>
        {department ? (
          <span
            className={`block truncate text-[11px] leading-4 ${selected ? 'text-white/70' : 'text-ink-mute'}`}
          >
            {department}
          </span>
        ) : category.code ? (
          <span
            className={`block truncate text-[11px] leading-4 ${selected ? 'text-white/70' : 'text-ink-mute'}`}
          >
            {category.code}
          </span>
        ) : null}
        {testCount != null ? (
          <span
            aria-label={`${testCount} tests`}
            className={`tnum mt-0.5 block text-[10px] font-semibold ${selected ? 'text-white/75' : 'text-teal-deep'}`}
          >
            {testCount}
          </span>
        ) : null}
      </span>

      {selected ? (
        <Check className="size-4 shrink-0 text-white" aria-hidden="true" />
      ) : (
        <span
          aria-hidden="true"
          className="size-1.5 shrink-0 rounded-full bg-teal-mid/40 transition-colors group-hover:bg-teal-mid"
        />
      )}
    </Link>
  );
}
