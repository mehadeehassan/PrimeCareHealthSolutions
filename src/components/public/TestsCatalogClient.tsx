'use client';

import { TestCard } from '@/components/public/TestCard';
import { SmartImage } from '@/components/shared/SmartImage';
import { EmptyState } from '@/components/shared/States';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Link } from '@/i18n/navigation';
import { publicGet } from '@/lib/api';
import { formatCurrency, pickLocalized } from '@/lib/localized';
import type { Department, DiagnosticTest, Locale, TestCategory } from '@/lib/types';
import {
  ArrowRight,
  ArrowUpRight,
  Calculator,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Droplets,
  Eye,
  FlaskConical,
  LayoutGrid,
  List,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';

interface FilterState {
  search: string;
  department: string;
  category: string;
  specimen: string;
  sort: string;
  page: number;
}

interface TestsCatalogClientProps {
  locale: Locale;
  initialItems: DiagnosticTest[];
  initialTotal: number;
  initialTotalPages: number;
  popularTests: DiagnosticTest[];
  departments: Department[];
  allCategories: TestCategory[];
  specimens: string[];
  categoryCounts: Record<string, number>;
  departmentCounts: Record<string, number>;
  currency: string;
  defaultSort: string;
  initialFilters: FilterState;
}

const ESTIMATE_STORAGE_KEY = 'primecare_test_estimate_v1';
const ESTIMATE_EVENT = 'primecare:estimate-change';
const EMPTY_ESTIMATE: DiagnosticTest[] = [];
const PAGE_LIMIT = 12;

let cachedRawEstimate: string | null = null;
let cachedParsedEstimate: DiagnosticTest[] = EMPTY_ESTIMATE;

function getEstimateSnapshot(): DiagnosticTest[] {
  if (typeof window === 'undefined') return EMPTY_ESTIMATE;
  try {
    const raw = window.localStorage.getItem(ESTIMATE_STORAGE_KEY);
    if (raw === cachedRawEstimate) return cachedParsedEstimate;
    cachedRawEstimate = raw;
    if (!raw) {
      cachedParsedEstimate = EMPTY_ESTIMATE;
      return cachedParsedEstimate;
    }
    const parsed = JSON.parse(raw);
    cachedParsedEstimate = Array.isArray(parsed) ? (parsed as DiagnosticTest[]) : EMPTY_ESTIMATE;
    return cachedParsedEstimate;
  } catch {
    return EMPTY_ESTIMATE;
  }
}

function getEstimateServerSnapshot(): DiagnosticTest[] {
  return EMPTY_ESTIMATE;
}

function subscribeEstimate(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => callback();
  window.addEventListener('storage', handler);
  window.addEventListener(ESTIMATE_EVENT, handler);
  return () => {
    window.removeEventListener('storage', handler);
    window.removeEventListener(ESTIMATE_EVENT, handler);
  };
}

function writeEstimateStorage(next: DiagnosticTest[]) {
  if (typeof window === 'undefined') return;
  try {
    const raw = JSON.stringify(next);
    cachedRawEstimate = raw;
    cachedParsedEstimate = next;
    window.localStorage.setItem(ESTIMATE_STORAGE_KEY, raw);
    window.dispatchEvent(new Event(ESTIMATE_EVENT));
  } catch {
    // Ignore storage errors
  }
}

function resolveSortParams(sort: string): [string | undefined, string | undefined] {
  if (sort === 'popular') return ['popularity', 'desc'];
  if (sort === 'newest') return ['createdAt', 'desc'];
  if (sort === 'fastest-report' || sort === 'report-time') return ['reportMinutes', 'asc'];
  if (sort === 'recommended') return ['displayOrder', 'asc'];
  if (sort === 'name-asc') return ['name', 'asc'];
  if (sort === 'name-desc') return ['name', 'desc'];
  if (sort === 'price-asc') return ['price', 'asc'];
  if (sort === 'price-desc') return ['price', 'desc'];
  if (sort === 'featured') return ['featured', 'desc'];
  const [sortBy, sortDirection] = sort.split('-');
  return [sortBy, sortDirection];
}

function getCategoryDeptId(cat: TestCategory): string | undefined {
  const value = cat.departmentId;
  return typeof value === 'string' ? value : value?.id;
}

function buildPageNumbers(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: Array<number | 'ellipsis'> = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);
  if (left > 2) pages.push('ellipsis');
  for (let p = left; p <= right; p += 1) pages.push(p);
  if (right < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export function TestsCatalogClient({
  locale,
  initialItems,
  initialTotal,
  initialTotalPages,
  popularTests,
  departments,
  allCategories,
  specimens,
  categoryCounts,
  departmentCounts,
  currency,
  defaultSort,
  initialFilters,
}: TestsCatalogClientProps) {
  const t = useTranslations('tests');
  const tCommon = useTranslations('common');

  const [filters, setFilters] = useState<FilterState>(initialFilters);
  const [searchInput, setSearchInput] = useState(initialFilters.search);
  const [items, setItems] = useState<DiagnosticTest[]>(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [quickViewTest, setQuickViewTest] = useState<DiagnosticTest | null>(null);
  const estimateList = useSyncExternalStore(
    subscribeEstimate,
    getEstimateSnapshot,
    getEstimateServerSnapshot,
  );
  const [estimateExpanded, setEstimateExpanded] = useState(false);

  const requestSeq = useRef(0);
  const isFirstRender = useRef(true);
  const resultsTopRef = useRef<HTMLDivElement | null>(null);

  const syncUrl = useCallback(
    (next: FilterState) => {
      if (typeof window === 'undefined') return;
      const params = new URLSearchParams();
      if (next.search) params.set('search', next.search);
      if (next.department) params.set('department', next.department);
      if (next.category) params.set('category', next.category);
      if (next.specimen) params.set('specimen', next.specimen);
      if (next.sort && next.sort !== defaultSort) params.set('sort', next.sort);
      if (next.page > 1) params.set('page', String(next.page));
      const qs = params.toString();
      const nextUrl = `/${locale}/tests${qs ? `?${qs}` : ''}`;
      window.history.replaceState(null, '', nextUrl);
    },
    [defaultSort, locale],
  );

  const fetchTests = useCallback(async (next: FilterState) => {
    const seq = ++requestSeq.current;
    setIsLoading(true);
    setFetchError(false);

    const [sortBy, sortDirection] = resolveSortParams(next.sort);
    const query = new URLSearchParams();
    query.set('page', String(next.page));
    query.set('limit', String(PAGE_LIMIT));
    if (next.search) query.set('search', next.search);
    if (next.department) query.set('department', next.department);
    if (next.category) query.set('category', next.category);
    if (next.specimen) query.set('specimen', next.specimen);
    if (sortBy) query.set('sortBy', sortBy);
    if (sortDirection) query.set('sortDirection', sortDirection);

    try {
      const res = await publicGet<DiagnosticTest[]>(`/api/v1/tests?${query.toString()}`);
      if (seq !== requestSeq.current) return;
      setItems(res.data ?? []);
      setTotal(res.pagination?.total ?? 0);
      setTotalPages(res.pagination?.totalPages ?? 1);
    } catch {
      if (seq !== requestSeq.current) return;
      setFetchError(true);
    } finally {
      if (seq === requestSeq.current) setIsLoading(false);
    }
  }, []);

  const applyFilters = useCallback(
    (partial: Partial<FilterState>, options?: { scrollToResults?: boolean }) => {
      setFilters((prev) => {
        const next: FilterState = {
          ...prev,
          ...partial,
          page: partial.page !== undefined ? partial.page : 1,
        };
        syncUrl(next);
        void fetchTests(next);
        return next;
      });
      if (options?.scrollToResults && resultsTopRef.current) {
        resultsTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [fetchTests, syncUrl],
  );

  // Debounced live search when typing
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const trimmed = searchInput.trim();
    if (trimmed === filters.search) return;
    const timer = window.setTimeout(() => {
      applyFilters({ search: trimmed });
    }, 260);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  // Scoped categories based on selected department (Department → Category → Test)
  const scopedCategories = useMemo(() => {
    const filtered = allCategories.filter((cat) => {
      if (!filters.department) return true;
      const deptId = getCategoryDeptId(cat);
      return !deptId || deptId === filters.department;
    });
    // Prefer featured categories first, then by displayOrder
    return [...filtered].sort((a, b) => {
      if (Boolean(b.featured) !== Boolean(a.featured))
        return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
      return (a.displayOrder ?? 0) - (b.displayOrder ?? 0);
    });
  }, [allCategories, filters.department]);

  const hasFilters = Boolean(
    filters.search || filters.department || filters.category || filters.specimen,
  );
  const showPopularSpotlight = filters.page === 1 && !hasFilters && popularTests.length > 0;

  const estimatedSet = useMemo(() => new Set(estimateList.map((item) => item.id)), [estimateList]);

  const toggleEstimate = useCallback((test: DiagnosticTest) => {
    const prev = getEstimateSnapshot();
    const exists = prev.some((item) => item.id === test.id);
    writeEstimateStorage(exists ? prev.filter((item) => item.id !== test.id) : [...prev, test]);
  }, []);

  const clearEstimate = useCallback(() => {
    writeEstimateStorage([]);
    setEstimateExpanded(false);
  }, []);

  const estimateSummary = useMemo(() => {
    let totalAmount = 0;
    let unpricedCount = 0;
    let hasFasting = false;
    for (const test of estimateList) {
      if (test.fastingRequired) hasFasting = true;
      if (test.price == null) {
        unpricedCount += 1;
      } else {
        const effective =
          test.discountPrice != null && test.discountPrice < test.price
            ? test.discountPrice
            : test.price;
        totalAmount += effective;
      }
    }
    const names = estimateList.map((item) => pickLocalized(item.name, locale));
    const subject = `${t('bookSelectedTests')}: ${names.join(', ')}`;
    return { totalAmount, unpricedCount, hasFasting, subject };
  }, [estimateList, locale, t]);

  const activeDepartmentName = useMemo(
    () => pickLocalized(departments.find((d) => d.id === filters.department)?.name, locale),
    [departments, filters.department, locale],
  );
  const activeCategoryName = useMemo(
    () => pickLocalized(allCategories.find((c) => c.id === filters.category)?.name, locale),
    [allCategories, filters.category, locale],
  );

  const clearAllFilters = () => {
    setSearchInput('');
    applyFilters({ search: '', department: '', category: '', specimen: '', page: 1 });
  };

  const handleDepartmentSelect = (deptId: string) => {
    const nextDept = filters.department === deptId ? '' : deptId;
    // Clear selected category if it does not belong to the newly chosen department
    let nextCategory = filters.category;
    if (nextDept && nextCategory) {
      const cat = allCategories.find((c) => c.id === nextCategory);
      const catDept = cat ? getCategoryDeptId(cat) : undefined;
      if (catDept && catDept !== nextDept) nextCategory = '';
    }
    applyFilters({ department: nextDept, category: nextCategory });
  };

  const handleCategorySelect = (catId: string) => {
    applyFilters({ category: filters.category === catId ? '' : catId });
  };

  const pageNumbers = useMemo(
    () => buildPageNumbers(filters.page, totalPages),
    [filters.page, totalPages],
  );

  return (
    <div className={estimateList.length > 0 ? 'pb-44 sm:pb-32' : 'pb-14'}>
      {/* --- Elevated Dynamic Search & Filter Workbench ---------------- */}
      <section
        aria-label={t('searchPlaceholder')}
        className="relative z-10 -mt-7 mb-8 rounded-2xl border border-line bg-white p-4 shadow-[0_20px_44px_-28px_rgb(7_59_55/.28)] sm:p-5"
      >
        {/* Top Row: Search + Specimen + Sort + View Mode */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyFilters({ search: searchInput.trim() });
          }}
          className="grid gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(150px,.65fr)_minmax(170px,.75fr)_auto]"
        >
          <label className="relative block">
            <span className="sr-only">{t('searchPlaceholder')}</span>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-teal-mid"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('searchPlaceholder')}
              aria-label={t('searchPlaceholder')}
              className="h-11 w-full rounded-xl border border-line-strong bg-warm/50 pl-10 pr-10 text-sm text-ink outline-none transition placeholder:text-ink-mute focus:border-teal-mid focus:bg-white focus:ring-2 focus:ring-teal-mid/20"
            />
            {isLoading ? (
              <Loader2
                className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-teal-mid"
                aria-hidden="true"
              />
            ) : searchInput ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  applyFilters({ search: '' });
                }}
                aria-label={tCommon('clear')}
                className="absolute right-2.5 top-1/2 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-ink-mute transition hover:bg-mint hover:text-teal-deep"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </label>

          <select
            value={filters.specimen}
            onChange={(e) => applyFilters({ specimen: e.target.value })}
            aria-label={t('specimenType')}
            className="h-11 w-full cursor-pointer rounded-xl border border-line-strong bg-white px-3 text-sm text-ink outline-none transition focus:border-teal-mid focus:ring-2 focus:ring-teal-mid/20"
          >
            <option value="">{t('allSpecimens')}</option>
            {specimens.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <select
            value={filters.sort}
            onChange={(e) => applyFilters({ sort: e.target.value })}
            aria-label={t('sortBy')}
            className="h-11 w-full cursor-pointer rounded-xl border border-line-strong bg-white px-3 text-sm text-ink outline-none transition focus:border-teal-mid focus:ring-2 focus:ring-teal-mid/20"
          >
            <option value="recommended">{t('sortRecommended')}</option>
            <option value="popular">{t('sortPopular')}</option>
            <option value="fastest-report">{t('sortFastestReport')}</option>
            <option value="price-asc">{t('sortPriceLow')}</option>
            <option value="price-desc">{t('sortPriceHigh')}</option>
            <option value="name-asc">{t('sortNameAsc')}</option>
            <option value="name-desc">{t('sortNameDesc')}</option>
            <option value="featured">{t('sortFeatured')}</option>
            <option value="newest">{t('sortNewest')}</option>
          </select>

          <div className="flex items-center justify-between gap-2 lg:justify-end">
            <div
              role="group"
              aria-label={t('viewDetails')}
              className="inline-flex h-11 items-center gap-1 rounded-xl border border-line-strong bg-warm/60 p-1"
            >
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-pressed={viewMode === 'grid'}
                aria-label={t('gridView')}
                title={t('gridView')}
                className={`inline-flex size-9 cursor-pointer items-center justify-center rounded-lg transition ${
                  viewMode === 'grid'
                    ? 'bg-white text-teal-deep shadow-xs'
                    : 'text-ink-mute hover:text-ink'
                }`}
              >
                <LayoutGrid className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-pressed={viewMode === 'list'}
                aria-label={t('listView')}
                title={t('listView')}
                className={`inline-flex size-9 cursor-pointer items-center justify-center rounded-lg transition ${
                  viewMode === 'list'
                    ? 'bg-white text-teal-deep shadow-xs'
                    : 'text-ink-mute hover:text-ink'
                }`}
              >
                <List className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </form>

        {/* Department filter pill strip */}
        {departments.length > 0 ? (
          <div className="mt-4 border-t border-line/80 pt-3.5">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[.14em] text-ink-mute">
              {t('departmentsLabel')}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => applyFilters({ department: '', category: '' })}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  !filters.department
                    ? 'border-teal-deep bg-teal-deep text-white shadow-xs'
                    : 'border-line-strong bg-white text-ink-soft hover:border-teal-mid/50 hover:bg-mint/60 hover:text-teal-dark'
                }`}
              >
                {t('allDepartments')}
              </button>
              {departments.map((dept) => {
                const active = filters.department === dept.id;
                const count = departmentCounts[dept.id];
                return (
                  <button
                    key={dept.id}
                    type="button"
                    onClick={() => handleDepartmentSelect(dept.id)}
                    aria-pressed={active}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                      active
                        ? 'border-teal-deep bg-teal-deep text-white shadow-xs'
                        : 'border-line-strong bg-white text-ink-soft hover:border-teal-mid/50 hover:bg-mint/60 hover:text-teal-dark'
                    }`}
                  >
                    <span>{pickLocalized(dept.name, locale)}</span>
                    {count ? (
                      <span
                        className={`tnum rounded-full px-1.5 py-px text-[10px] ${
                          active ? 'bg-white/20 text-white' : 'bg-mint text-teal-deep'
                        }`}
                      >
                        {count}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Interactive Category Chips (dynamically scoped to selected department) */}
        {scopedCategories.length > 0 ? (
          <div className="mt-3.5 border-t border-line/80 pt-3.5">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[.14em] text-ink-mute">
              {t('categoriesLabel')}
            </p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {scopedCategories.slice(0, 8).map((cat) => {
                const active = filters.category === cat.id;
                const count = categoryCounts[cat.id];
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategorySelect(cat.id)}
                    aria-pressed={active}
                    className={`group flex min-w-0 cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-all ${
                      active
                        ? 'border-teal-deep bg-teal-deep text-white shadow-sm'
                        : 'border-line bg-warm/40 text-ink hover:border-teal-mid/50 hover:bg-mint/70'
                    }`}
                  >
                    <span
                      className={`flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                        active ? 'bg-white/15 text-white' : 'bg-mint text-teal-deep'
                      }`}
                    >
                      <FlaskConical className="size-3.5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold">
                        {pickLocalized(cat.name, locale)}
                      </span>
                      {count != null ? (
                        <span
                          className={`tnum block text-[10.5px] ${
                            active ? 'text-white/75' : 'text-ink-mute'
                          }`}
                        >
                          {t('catalogueStats', { count })}
                        </span>
                      ) : null}
                    </span>
                    {active ? (
                      <Check className="size-3.5 shrink-0 text-white" aria-hidden="true" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Active filter chips */}
        {hasFilters ? (
          <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-line/80 pt-3.5">
            {filters.department && activeDepartmentName ? (
              <button
                type="button"
                onClick={() => applyFilters({ department: '', category: '' })}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-teal-mid/25 bg-mint px-3 py-1 text-xs font-semibold text-teal-deep transition hover:bg-mint-deep"
              >
                <span>{activeDepartmentName}</span>
                <X className="size-3" aria-hidden="true" />
              </button>
            ) : null}
            {filters.category && activeCategoryName ? (
              <button
                type="button"
                onClick={() => applyFilters({ category: '' })}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-teal-mid/25 bg-mint px-3 py-1 text-xs font-semibold text-teal-deep transition hover:bg-mint-deep"
              >
                <span>{activeCategoryName}</span>
                <X className="size-3" aria-hidden="true" />
              </button>
            ) : null}
            {filters.specimen ? (
              <button
                type="button"
                onClick={() => applyFilters({ specimen: '' })}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line-strong bg-warm px-3 py-1 text-xs font-semibold text-ink-soft transition hover:border-teal-mid/40"
              >
                <span>{filters.specimen}</span>
                <X className="size-3" aria-hidden="true" />
              </button>
            ) : null}
            {filters.search ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  applyFilters({ search: '' });
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line-strong bg-warm px-3 py-1 text-xs font-semibold text-ink-soft transition hover:border-teal-mid/40"
              >
                <span>“{filters.search}”</span>
                <X className="size-3" aria-hidden="true" />
              </button>
            ) : null}

            <button
              type="button"
              onClick={clearAllFilters}
              className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-teal-deep transition hover:bg-mint"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              <span>{t('clearFilters')}</span>
            </button>
          </div>
        ) : null}
      </section>

      {/* --- Popular Tests Spotlight (unfiltered page 1) --------------- */}
      {showPopularSpotlight ? (
        <section
          aria-label={t('popularTests')}
          className="mb-10 rounded-2xl border border-teal-mid/20 bg-linear-to-br from-[#f1f8fb] via-white to-[#f6f8fc] p-5 sm:p-6"
        >
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow mb-1.5 flex items-center gap-1.5">
                <Sparkles className="size-3.5 text-teal-mid" aria-hidden="true" />
                {t('popularTests')}
              </p>
              <h2 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                {t('popularTests')}
              </h2>
              <p className="mt-1 text-sm text-ink-mute">{t('popularTestsSubtitle')}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {popularTests.map((test) => (
              <TestCard
                key={`popular-${test.id}`}
                test={test}
                currency={currency}
                onQuickView={setQuickViewTest}
                onToggleEstimate={toggleEstimate}
                isEstimated={estimatedSet.has(test.id)}
              />
            ))}
          </div>
        </section>
      ) : null}

      {/* --- Main Test Results ----------------------------------------- */}
      <div ref={resultsTopRef} id="tests-results-top" className="scroll-mt-24">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
              {t('allTests')}
            </h2>
            {isLoading ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-mint px-2.5 py-0.5 text-xs font-medium text-teal-deep">
                <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                {tCommon('loading')}
              </span>
            ) : null}
          </div>
          <p className="tnum text-sm text-ink-mute">
            {total > 0
              ? `${tCommon('showing')} ${(filters.page - 1) * PAGE_LIMIT + 1}–${Math.min(filters.page * PAGE_LIMIT, total)} ${tCommon('of')} ${total} ${tCommon('results')}`
              : `0 ${tCommon('results')}`}
          </p>
        </div>

        {fetchError ? (
          <div className="rounded-2xl border border-dashed border-line-strong bg-warm/60 px-6 py-10 text-center">
            <p className="text-base font-semibold text-ink">{tCommon('error')}</p>
            <button
              type="button"
              onClick={() => void fetchTests(filters)}
              className="btn-primary mt-4"
            >
              {tCommon('retry')}
            </button>
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title={t('noResults')}
            description={tCommon('noResultsDescription')}
            action={
              hasFilters ? (
                <button type="button" onClick={clearAllFilters} className="btn-secondary">
                  <RotateCcw className="size-4" aria-hidden="true" />
                  {t('clearFilters')}
                </button>
              ) : undefined
            }
          />
        ) : viewMode === 'grid' ? (
          <div
            className={`grid grid-cols-1 items-stretch gap-4 transition-opacity duration-200 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${
              isLoading ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            {items.map((test) => (
              <TestCard
                key={test.id}
                test={test}
                currency={currency}
                onQuickView={setQuickViewTest}
                onToggleEstimate={toggleEstimate}
                isEstimated={estimatedSet.has(test.id)}
              />
            ))}
          </div>
        ) : (
          <div
            className={`divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white shadow-[0_2px_12px_-6px_rgb(7_59_55/.08)] transition-opacity duration-200 ${
              isLoading ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            {items.map((test) => {
              const name = pickLocalized(test.name, locale, t('notFound'));
              const category = pickLocalized(
                test.categoryIds?.[0]?.name ?? test.category?.name,
                locale,
              );
              const department = pickLocalized(test.departmentId?.name, locale);
              const specimen = test.specimenType || test.sampleType;
              const reporting = test.reportingTime || test.reportDeliveryTime;
              const hasDiscount =
                test.price != null && test.discountPrice != null && test.discountPrice < test.price;
              const displayPrice =
                test.price == null ? null : hasDiscount ? test.discountPrice! : test.price;
              const unavailable = test.availability === false;
              const estimated = estimatedSet.has(test.id);

              return (
                <article
                  key={test.id}
                  className="flex flex-col gap-4 p-4 transition-colors hover:bg-warm/45 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {category ? (
                        <span className="rounded-full bg-mint px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[.08em] text-teal-deep">
                          {category}
                        </span>
                      ) : null}
                      {department ? (
                        <span className="text-[11px] font-medium text-ink-mute">{department}</span>
                      ) : null}
                      {test.code ? (
                        <span className="tnum text-[11px] text-ink-mute">#{test.code}</span>
                      ) : null}
                      {test.fastingRequired ? (
                        <span className="rounded-full bg-warning-soft px-2 py-0.5 text-[10px] font-semibold text-warning">
                          {t('fasting')}
                        </span>
                      ) : null}
                    </div>

                    <h3 className="mt-1.5 text-[15px] font-semibold leading-snug text-ink">
                      <Link
                        href={`/tests/${test.slug}`}
                        className="transition-colors hover:text-teal-deep"
                      >
                        {name}
                      </Link>
                    </h3>

                    {specimen || reporting ? (
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-mute">
                        {specimen ? (
                          <span className="inline-flex items-center gap-1">
                            <Droplets className="size-3.5 text-teal-mid" aria-hidden="true" />
                            {specimen}
                          </span>
                        ) : null}
                        {reporting ? (
                          <span className="tnum inline-flex items-center gap-1">
                            <Clock className="size-3.5 text-teal-mid" aria-hidden="true" />
                            {reporting}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                    <div className="text-left sm:mr-2 sm:text-right">
                      {displayPrice != null ? (
                        <div className="flex items-baseline gap-1.5 sm:justify-end">
                          <span className="tnum text-base font-bold text-teal-deep">
                            {formatCurrency(displayPrice, currency, locale)}
                          </span>
                          {hasDiscount ? (
                            <span className="tnum text-xs text-ink-mute line-through">
                              {formatCurrency(test.price!, currency, locale)}
                            </span>
                          ) : null}
                        </div>
                      ) : (
                        <span className="text-xs font-medium text-ink-mute">
                          {t('contactForPrice')}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setQuickViewTest(test)}
                        className="btn-secondary min-h-9! rounded-xl! px-3! text-xs!"
                      >
                        <Eye className="size-3.5" aria-hidden="true" />
                        <span>{t('quickView')}</span>
                      </button>

                      {!unavailable ? (
                        <>
                          <button
                            type="button"
                            onClick={() => toggleEstimate(test)}
                            aria-pressed={estimated}
                            aria-label={estimated ? t('removeFromEstimate') : t('addToEstimate')}
                            className={`inline-flex size-9 cursor-pointer items-center justify-center rounded-xl border transition ${
                              estimated
                                ? 'border-teal-deep bg-teal-deep text-white'
                                : 'border-line-strong bg-warm/70 text-teal-deep hover:border-teal-mid hover:bg-mint'
                            }`}
                          >
                            {estimated ? <Check className="size-4" /> : <Plus className="size-4" />}
                          </button>
                          <Link
                            href={`/contact?subject=${encodeURIComponent(`${t('bookTest')}: ${name}`)}`}
                            className="btn-primary min-h-9! rounded-xl! px-3.5! text-xs!"
                          >
                            {t('bookTest')}
                          </Link>
                        </>
                      ) : (
                        <span className="inline-flex h-9 items-center rounded-xl border border-line bg-muted px-3 text-xs font-medium text-ink-mute">
                          {t('unavailable')}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Interactive Pagination */}
        {totalPages > 1 ? (
          <nav
            className="mt-8 flex flex-wrap items-center justify-center gap-2"
            aria-label={tCommon('page')}
          >
            <button
              type="button"
              disabled={filters.page <= 1 || isLoading}
              onClick={() => applyFilters({ page: filters.page - 1 }, { scrollToResults: true })}
              className="btn-secondary min-h-10! px-3.5! disabled:pointer-events-none disabled:opacity-45"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
              <span>{tCommon('previous')}</span>
            </button>

            <div className="flex items-center gap-1">
              {pageNumbers.map((entry, idx) =>
                entry === 'ellipsis' ? (
                  <span key={`e-${idx}`} className="px-2 text-sm text-ink-mute">
                    …
                  </span>
                ) : (
                  <button
                    key={entry}
                    type="button"
                    disabled={isLoading}
                    onClick={() => applyFilters({ page: entry }, { scrollToResults: true })}
                    aria-current={filters.page === entry ? 'page' : undefined}
                    className={`tnum inline-flex size-10 cursor-pointer items-center justify-center rounded-xl border text-sm font-semibold transition ${
                      filters.page === entry
                        ? 'border-teal-deep bg-teal-deep text-white shadow-xs'
                        : 'border-line bg-white text-ink-soft hover:border-teal-mid/40 hover:bg-mint'
                    }`}
                  >
                    {entry}
                  </button>
                ),
              )}
            </div>

            <button
              type="button"
              disabled={filters.page >= totalPages || isLoading}
              onClick={() => applyFilters({ page: filters.page + 1 }, { scrollToResults: true })}
              className="btn-secondary min-h-10! px-3.5! disabled:pointer-events-none disabled:opacity-45"
            >
              <span>{tCommon('next')}</span>
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </nav>
        ) : null}
      </div>

      {/* --- Quick View Modal ------------------------------------------ */}
      <Dialog
        open={Boolean(quickViewTest)}
        onOpenChange={(open) => !open && setQuickViewTest(null)}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl border border-line bg-white p-0 sm:max-w-xl">
          {quickViewTest ? (
            <QuickViewBody
              test={quickViewTest}
              locale={locale}
              currency={currency}
              isEstimated={estimatedSet.has(quickViewTest.id)}
              onToggleEstimate={() => toggleEstimate(quickViewTest)}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      {/* --- Floating Test Cost Estimator Bar -------------------------- */}
      {estimateList.length > 0 ? (
        <div className="fixed inset-x-0 bottom-4 z-30 mx-auto w-full max-w-4xl px-4">
          <div className="overflow-hidden rounded-2xl border border-teal-mid/30 bg-teal-dark text-white shadow-[0_24px_48px_-16px_rgb(7_59_55/.65)]">
            {estimateExpanded ? (
              <div className="max-h-60 overflow-y-auto border-b border-white/15 bg-black/15 px-4 py-3 sm:px-5">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-[.12em] text-teal-bright">
                    {t('estimateDrawerTitle')}
                  </p>
                  <button
                    type="button"
                    onClick={clearEstimate}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-white/70 transition hover:text-white"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    <span>{t('clearSelection')}</span>
                  </button>
                </div>
                <ul className="divide-y divide-white/10">
                  {estimateList.map((item) => {
                    const itemName = pickLocalized(item.name, locale);
                    const hasDisc =
                      item.price != null &&
                      item.discountPrice != null &&
                      item.discountPrice < item.price;
                    const p =
                      item.price == null ? null : hasDisc ? item.discountPrice! : item.price;
                    return (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 py-2 text-xs"
                      >
                        <span className="min-w-0 truncate font-medium text-white/90">
                          {itemName}
                        </span>
                        <div className="flex shrink-0 items-center gap-3">
                          <span className="tnum font-semibold text-teal-bright">
                            {p != null ? formatCurrency(p, currency, locale) : t('contactForPrice')}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleEstimate(item)}
                            aria-label={`${t('removeFromEstimate')}: ${itemName}`}
                            className="inline-flex size-6 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white/80 transition hover:bg-white/20 hover:text-white"
                          >
                            <X className="size-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            <div className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setEstimateExpanded((prev) => !prev)}
                  className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white/12 text-teal-bright transition hover:bg-white/20"
                  aria-expanded={estimateExpanded}
                  aria-label={t('estimateDrawerTitle')}
                >
                  <Calculator className="size-5" aria-hidden="true" />
                </button>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-white/80">
                      {t('selectedTests', { count: estimateList.length })}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEstimateExpanded((prev) => !prev)}
                      className="inline-flex cursor-pointer items-center gap-0.5 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-medium text-teal-bright transition hover:bg-white/20"
                    >
                      {estimateExpanded ? (
                        <ChevronDown className="size-3" aria-hidden="true" />
                      ) : (
                        <ChevronUp className="size-3" aria-hidden="true" />
                      )}
                      <span>{t('estimateDrawerTitle')}</span>
                    </button>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
                    <span className="tnum text-lg font-bold tracking-[-.02em] text-white">
                      {t('estimatedTotal')}:{' '}
                      {formatCurrency(estimateSummary.totalAmount, currency, locale)}
                    </span>
                    {estimateSummary.unpricedCount > 0 ? (
                      <span className="text-[11px] text-white/70">
                        {t('priceIncludesNote', { count: estimateSummary.unpricedCount })}
                      </span>
                    ) : null}
                  </div>
                  {estimateSummary.hasFasting ? (
                    <p className="mt-0.5 text-[11px] text-[#f4cf88]">{t('fastingNote')}</p>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={clearEstimate}
                  className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl border border-white/25 px-3 text-xs font-semibold text-white/85 transition hover:bg-white/10 hover:text-white"
                >
                  {t('clearSelection')}
                </button>
                <Link
                  href={`/contact?subject=${encodeURIComponent(estimateSummary.subject)}`}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-xs font-semibold text-teal-dark shadow-sm transition hover:bg-mint sm:flex-initial"
                >
                  <span>{t('bookSelectedTests')}</span>
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function QuickViewBody({
  test,
  locale,
  currency,
  isEstimated,
  onToggleEstimate,
}: {
  test: DiagnosticTest;
  locale: Locale;
  currency: string;
  isEstimated: boolean;
  onToggleEstimate: () => void;
}) {
  const t = useTranslations('tests');
  const name = pickLocalized(test.name, locale, t('notFound'));
  const category = pickLocalized(test.categoryIds?.[0]?.name ?? test.category?.name, locale);
  const department = pickLocalized(test.departmentId?.name, locale);
  const description = pickLocalized(test.description, locale);
  const preparation = pickLocalized(test.preparation, locale);
  const extraPrep =
    locale === 'bn'
      ? test.preparationInstructionsBn || test.preparationInstructions
      : test.preparationInstructions;
  const specimen = test.specimenType || test.sampleType;
  const reporting = test.reportingTime || test.reportDeliveryTime;
  const hasDiscount =
    test.price != null && test.discountPrice != null && test.discountPrice < test.price;
  const displayPrice = test.price == null ? null : hasDiscount ? test.discountPrice! : test.price;
  const discountPercent =
    hasDiscount && test.price ? Math.round((1 - test.discountPrice! / test.price) * 100) : 0;
  const unavailable = test.availability === false;

  return (
    <div>
      <div className="bg-teal-dark px-6 py-5 pr-12 text-white">
        <div className="flex flex-wrap items-center gap-2">
          {category ? (
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-teal-bright">
              {category}
            </span>
          ) : null}
          {department ? (
            <span className="text-[11px] font-medium text-white/75">{department}</span>
          ) : null}
          {test.code ? (
            <span className="tnum rounded-full border border-white/20 px-2 py-0.5 text-[10px] text-white/80">
              {test.code}
            </span>
          ) : null}
        </div>
        <DialogHeader className="mt-2.5">
          <DialogTitle className="text-xl font-semibold leading-snug tracking-[-.02em] text-white">
            {name}
          </DialogTitle>
          {description ? (
            <DialogDescription className="line-clamp-3 pt-1 text-sm leading-6 text-white/75">
              {description}
            </DialogDescription>
          ) : (
            <DialogDescription className="sr-only">{name}</DialogDescription>
          )}
        </DialogHeader>
      </div>

      <div className="space-y-4 p-6">
        {test.image?.url ? (
          <div className="relative aspect-16/8 w-full overflow-hidden rounded-xl bg-mint">
            <SmartImage
              src={test.image.url}
              alt={name}
              fill
              sizes="540px"
              className="object-cover"
              fallback="/images/test.svg"
            />
          </div>
        ) : null}

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-line bg-warm/60 p-3">
            <dt className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-mute">
              {t('sampleType')}
            </dt>
            <dd className="mt-1 text-xs font-semibold text-ink">{specimen || t('notSpecified')}</dd>
          </div>
          <div className="rounded-xl border border-line bg-warm/60 p-3">
            <dt className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-mute">
              {t('reportingTime')}
            </dt>
            <dd className="tnum mt-1 text-xs font-semibold text-ink">
              {reporting || t('notSpecified')}
            </dd>
          </div>
          <div className="col-span-2 rounded-xl border border-line bg-warm/60 p-3 sm:col-span-1">
            <dt className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-mute">
              {t('fasting')}
            </dt>
            <dd className="mt-1 text-xs font-semibold text-ink">
              {test.fastingRequired
                ? `${t('fastingRequired')}${test.fastingHours ? ` (${test.fastingHours}h)` : ''}`
                : t('notSpecified')}
            </dd>
          </div>
        </dl>

        {preparation || extraPrep ? (
          <div className="rounded-xl border border-line bg-mint/40 p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-[.12em] text-teal-deep">
              {t('preparation')}
            </p>
            {preparation ? (
              <p className="mt-1 text-xs leading-5 text-ink-soft">{preparation}</p>
            ) : null}
            {extraPrep ? (
              <p className="mt-1.5 text-xs leading-5 text-ink-soft">{extraPrep}</p>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-mute">
              {t('price')}
            </p>
            {displayPrice != null ? (
              <div className="mt-0.5 flex items-baseline gap-2">
                <span className="tnum text-2xl font-bold tracking-[-.03em] text-teal-deep">
                  {formatCurrency(displayPrice, currency, locale)}
                </span>
                {hasDiscount ? (
                  <>
                    <span className="tnum text-xs text-ink-mute line-through">
                      {formatCurrency(test.price!, currency, locale)}
                    </span>
                    {discountPercent > 0 ? (
                      <span className="rounded-full bg-warning-soft px-2 py-0.5 text-[10px] font-bold text-warning">
                        {t('savePercent', { percent: discountPercent })}
                      </span>
                    ) : null}
                  </>
                ) : null}
              </div>
            ) : (
              <p className="mt-0.5 text-sm font-medium text-ink-mute">{t('contactForPrice')}</p>
            )}
          </div>

          <Link
            href={`/tests/${test.slug}`}
            className="link-quiet rounded-lg px-2 py-1 hover:bg-mint"
          >
            <span>{t('openFullPage')}</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          {!unavailable ? (
            <>
              <button
                type="button"
                onClick={onToggleEstimate}
                className={isEstimated ? 'btn-soft flex-1' : 'btn-secondary flex-1'}
              >
                {isEstimated ? (
                  <Check className="size-4" aria-hidden="true" />
                ) : (
                  <Plus className="size-4" aria-hidden="true" />
                )}
                <span>{isEstimated ? t('addedToEstimate') : t('addToEstimate')}</span>
              </button>
              <Link
                href={`/contact?subject=${encodeURIComponent(`${t('bookTest')}: ${name}`)}`}
                className="btn-primary flex-1"
              >
                {t('bookTest')}
              </Link>
            </>
          ) : (
            <span className="flex h-11 w-full items-center justify-center rounded-xl border border-line bg-muted text-sm font-semibold text-ink-mute">
              {t('unavailable')}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
