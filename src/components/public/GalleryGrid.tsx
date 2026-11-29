'use client';

import { SmartImage } from '@/components/shared/SmartImage';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { pickLocalized } from '@/lib/localized';
import type { GalleryItem, Locale } from '@/lib/types';
import { ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

/**
 * Asymmetric mosaic with a keyboard-navigable lightbox.
 * First tile spans 2×2, every seventh spans two rows — the grid reads as a
 * composed wall rather than a row of identical rounded cards.
 */
export function GalleryGrid({ items, locale }: { items: GalleryItem[]; locale: Locale }) {
  const [index, setIndex] = useState<number | null>(null);

  const step = useCallback(
    (direction: -1 | 1) => {
      setIndex((current) => {
        if (current == null) return current;
        return (current + direction + items.length) % items.length;
      });
    },
    [items.length],
  );

  if (!items.length) return null;

  const selected = index != null ? items[index] : null;
  const selectedTitle = selected ? pickLocalized(selected.title, locale) : '';
  const selectedCaption = selected ? pickLocalized(selected.caption, locale) : '';

  return (
    <>
      <div className="grid auto-rows-26 grid-cols-2 gap-2 sm:auto-rows-34 sm:grid-cols-3 sm:gap-2.5 lg:auto-rows-38 lg:grid-cols-4">
        {items.map((item, position) => {
          const title = pickLocalized(item.title, locale);
          const caption = pickLocalized(item.caption, locale);
          const span =
            position === 0 ? 'col-span-2 row-span-2' : position % 7 === 4 ? 'row-span-2' : '';
          return (
            <figure key={item.id} className={`group relative overflow-hidden bg-mint ${span}`}>
              <SmartImage
                src={item.image?.url}
                alt={pickLocalized(item.image?.altText, locale) || title || caption}
                fill
                sizes={
                  position === 0
                    ? '(max-width: 640px) 100vw, 50vw'
                    : '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw'
                }
                className="object-cover transition-transform duration-650 ease-out group-hover:scale-[1.05]"
                fallback="/images/gallery.svg"
              />
              <button
                type="button"
                onClick={() => setIndex(position)}
                className="absolute inset-0 z-10 flex cursor-zoom-in items-end justify-between bg-linear-to-t from-teal-dark/0 via-teal-dark/0 to-teal-dark/0 p-3 text-white transition-[background-color] duration-300 hover:from-teal-dark/85 hover:via-teal-dark/25 focus-visible:bg-teal-dark/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
                aria-label={`${title || caption} — ${position + 1}/${items.length}`}
              >
                <span className="pointer-events-none translate-y-1 text-left text-xs font-semibold opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100">
                  {title || caption ? (
                    <span className="line-clamp-2 block">{title || caption}</span>
                  ) : null}
                </span>
                <span className="pointer-events-none hidden size-8 shrink-0 items-center justify-center rounded-full bg-white/20 opacity-0 backdrop-blur transition duration-300 group-hover:opacity-100 group-focus-within:opacity-100 sm:inline-flex">
                  <ZoomIn className="size-4" aria-hidden="true" />
                </span>
              </button>
            </figure>
          );
        })}
      </div>

      <Dialog open={selected != null} onOpenChange={(open) => !open && setIndex(null)}>
        <DialogContent className="max-w-5xl overflow-hidden border-0 bg-teal-dark p-2 text-white sm:p-3">
          <DialogTitle className="sr-only">{selectedTitle}</DialogTitle>
          <DialogDescription className="sr-only">{selectedCaption}</DialogDescription>

          {selected ? (
            <div className="relative h-[min(70vh,720px)] overflow-hidden rounded-xl bg-teal-deep">
              <SmartImage
                src={selected.image?.url}
                alt={
                  pickLocalized(selected.image?.altText, locale) || selectedTitle || selectedCaption
                }
                fill
                sizes="90vw"
                className="object-contain"
                fallback="/images/gallery.svg"
              />

              {items.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label="Previous image"
                    className="absolute left-2 top-1/2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur transition hover:bg-black/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <ChevronLeft className="size-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label="Next image"
                    className="absolute right-2 top-1/2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur transition hover:bg-black/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <ChevronRight className="size-5" />
                  </button>
                  <span className="tnum absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/45 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur">
                    {(index ?? 0) + 1} / {items.length}
                  </span>
                </>
              ) : null}
            </div>
          ) : null}

          {selectedTitle || selectedCaption ? (
            <div className="px-3 pb-1 pt-2 sm:px-4">
              <p className="text-sm font-semibold">{selectedTitle}</p>
              {selectedCaption ? (
                <p className="mt-1 text-xs leading-5 text-white/65">{selectedCaption}</p>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Arrow-key navigation while the lightbox is open */}
      <DialogArrowKeys active={selected != null} onStep={step} />
    </>
  );
}

function DialogArrowKeys({
  active,
  onStep,
}: {
  active: boolean;
  onStep: (direction: -1 | 1) => void;
}) {
  useEffect(() => {
    if (!active) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') onStep(-1);
      if (event.key === 'ArrowRight') onStep(1);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [active, onStep]);
  return null;
}
