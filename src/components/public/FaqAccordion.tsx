'use client';

import { pickLocalized } from '@/lib/localized';
import type { Faq, Locale } from '@/lib/types';
import { ChevronDown, Search, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

/**
 * Single hairline accordion — questions are separated by rules, never boxed
 * into individual cards. Expansion animates on grid-template-rows so the
 * answer pushes content instead of overlaying it.
 */
export function FaqAccordion({ faqs }: { faqs: Faq[] }) {
  const t = useTranslations('faq');
  const tCommon = useTranslations('common');
  const locale = useLocale() as Locale;
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return faqs;
    return faqs.filter((faq) =>
      `${pickLocalized(faq.question, locale)} ${pickLocalized(faq.answer, locale)}`
        .toLowerCase()
        .includes(term),
    );
  }, [faqs, search, locale]);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-12">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <label
          htmlFor="faq-search"
          className="mb-1.5 block text-[10px] font-bold uppercase tracking-[.14em] text-ink-mute"
        >
          {t('searchPlaceholder')}
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-teal-mid"
            aria-hidden="true"
          />
          <input
            id="faq-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('searchPlaceholder')}
            className="h-11 w-full rounded-xl border border-line-strong bg-white pl-10 pr-9 text-sm text-ink outline-none transition placeholder:text-ink-mute focus:border-teal-mid focus:ring-2 focus:ring-teal-mid/20"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label={tCommon('clear')}
              className="absolute right-2.5 top-1/2 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-ink-mute transition hover:bg-mint hover:text-teal-deep"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <p className="tnum mt-2.5 text-[11px] text-ink-mute">
          {filtered.length} / {faqs.length}
        </p>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-card border border-dashed border-line-strong px-6 py-10 text-center text-sm text-ink-mute">
          {t('noResults')}
        </p>
      ) : (
        <div className="border-t border-line">
          {filtered.map((faq) => {
            const question = pickLocalized(faq.question, locale);
            const answer = pickLocalized(faq.answer, locale);
            const open = openId === faq.id;
            return (
              <div key={faq.id} className="border-b border-line">
                <h3>
                  <button
                    type="button"
                    id={`faq-question-${faq.id}`}
                    onClick={() => setOpenId(open ? null : faq.id)}
                    aria-expanded={open}
                    aria-controls={`faq-answer-${faq.id}`}
                    className="flex min-h-14 w-full items-center justify-between gap-5 py-4 text-left text-[15px] font-medium leading-6 text-ink transition-colors hover:text-teal-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                  >
                    <span className="min-w-0 wrap-break-word">{question}</span>
                    <span
                      aria-hidden="true"
                      className={`flex size-7 shrink-0 items-center justify-center rounded-full border transition-[background-color,border-color,transform] duration-300 ${
                        open
                          ? 'rotate-180 border-teal-deep bg-teal-deep text-white'
                          : 'border-line-strong text-teal-deep'
                      }`}
                    >
                      <ChevronDown className="size-4" />
                    </span>
                  </button>
                </h3>
                <div
                  id={`faq-answer-${faq.id}`}
                  role="region"
                  aria-labelledby={`faq-question-${faq.id}`}
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                >
                  <div className="overflow-hidden">
                    <p className="whitespace-pre-line pb-5 pr-10 text-sm leading-[1.75] text-ink-mute">
                      {answer}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
