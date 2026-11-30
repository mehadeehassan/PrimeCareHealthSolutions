import { SmartImage } from '@/components/shared/SmartImage';
import { StarRating } from '@/components/shared/StarRating';
import { formatDate, pickLocalized } from '@/lib/localized';
import type { Locale, Testimonial } from '@/lib/types';
import { Quote } from 'lucide-react';

function initials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase() || 'P'
  );
}

/**
 * Calm, editorial review card. The quote is the primary content; attribution
 * and date sit under a hairline rule so the card stays readable without heavy
 * decoration.
 */
export function TestimonialCard({
  testimonial,
  locale,
}: {
  testimonial: Testimonial;
  locale: Locale;
}) {
  const message = pickLocalized(testimonial.message, locale);
  const designation = pickLocalized(testimonial.designation, locale);
  const rating = Math.max(0, Math.min(5, Math.round(Number(testimonial.rating) || 0)));
  const date = formatDate(testimonial.createdAt, locale);

  return (
    <figure className="group flex h-full min-w-0 flex-col rounded-card border border-line bg-white p-5 shadow-[0_1px_2px_rgb(8_47_104/.04)] transition-colors duration-200 hover:border-teal-mid/35 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <StarRating rating={rating} label={`${rating} / 5`} size="md" />
        <Quote aria-hidden="true" className="size-6 shrink-0 text-teal-mid/30" />
      </div>

      <blockquote className="mt-4 flex-1 whitespace-pre-wrap break-words text-[15px] leading-7 text-ink-soft">
        {message}
      </blockquote>

      <figcaption className="mt-5 flex items-center gap-3 border-t border-line pt-4">
        <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-mint text-xs font-semibold text-teal-dark">
          {testimonial.image?.url ? (
            <SmartImage
              src={testimonial.image.url}
              alt=""
              fill
              sizes="40px"
              className="object-cover"
              fallback="/images/placeholder.svg"
            />
          ) : (
            initials(testimonial.name)
          )}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-ink">
            {testimonial.name}
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-ink-mute">
            {designation ? <span className="truncate">{designation}</span> : null}
            {designation ? <span aria-hidden="true">·</span> : null}
            <time dateTime={testimonial.createdAt}>{date}</time>
          </span>
        </span>
      </figcaption>
    </figure>
  );
}
