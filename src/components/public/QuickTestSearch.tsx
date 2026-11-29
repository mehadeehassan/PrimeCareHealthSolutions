import { pickLocalized } from '@/lib/localized';
import type { Department, Locale, TestCategory } from '@/lib/types';
import { FlaskConical, Search } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

/**
 * Quick test search, docked inside the hero. Treated as a lab requisition
 * strip rather than a floating card: white panel, single teal rule on top,
 * four aligned controls. Stacks vertically below the lg breakpoint.
 *
 * Renders bare (no Container) because the hero already supplies the gutter.
 */
export async function QuickTestSearch({
  locale,
  departments,
  categories,
}: {
  locale: Locale;
  departments: Department[];
  categories: TestCategory[];
}) {
  const tTests = await getTranslations({ locale, namespace: 'tests' });
  const tCommon = await getTranslations({ locale, namespace: 'common' });

  const control =
    'h-12 w-full min-w-0 rounded-control border border-line bg-white px-3 text-sm text-ink outline-none transition focus:border-teal-mid focus:ring-2 focus:ring-teal-mid/20';
  const label = 'mb-1.5 block text-[10px] font-bold uppercase tracking-[.14em] text-ink-mute';

  return (
    <form
      method="get"
      action={`/${locale}/tests`}
      aria-label={tTests('searchPlaceholder')}
      className="overflow-hidden rounded-card border border-white/12 bg-white shadow-[0_28px_60px_-40px_rgb(0_0_0/.75)]"
    >
      <span aria-hidden="true" className="block h-1 w-full bg-teal-bright" />

      <div className="flex flex-col gap-2.5 p-3.5 sm:p-4 lg:flex-row lg:items-end lg:gap-3">
        <div className="min-w-0 flex-1">
          <label
            htmlFor="quick-test-search"
            className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[.14em] text-ink-mute"
          >
            <FlaskConical className="size-3 text-teal-mid" aria-hidden="true" />
            {tTests('searchPlaceholder')}
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-teal-mid"
            />
            <input
              id="quick-test-search"
              name="search"
              type="search"
              placeholder={tTests('searchPlaceholder')}
              className={`${control} pl-10`}
            />
          </div>
        </div>

        <div className="min-w-0 lg:w-56">
          <label htmlFor="quick-test-dept" className={label}>
            {tTests('allDepartments')}
          </label>
          <select id="quick-test-dept" name="department" defaultValue="" className={control}>
            <option value="">{tTests('allDepartments')}</option>
            {departments.map((item) => (
              <option key={item.id} value={item.id}>
                {pickLocalized(item.name, locale)}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0 lg:w-56">
          <label htmlFor="quick-test-cat" className={label}>
            {tTests('allCategories')}
          </label>
          <select id="quick-test-cat" name="category" defaultValue="" className={control}>
            <option value="">{tTests('allCategories')}</option>
            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {pickLocalized(item.name, locale)}
              </option>
            ))}
          </select>
        </div>

        <button type="submit" className="btn-primary h-12 shrink-0 lg:w-auto lg:px-7">
          <Search className="size-4" aria-hidden="true" />
          {tCommon('search')}
        </button>
      </div>
    </form>
  );
}
