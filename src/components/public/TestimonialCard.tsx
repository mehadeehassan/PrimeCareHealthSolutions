import { SmartImage } from '@/components/shared/SmartImage';
import { pickLocalized } from '@/lib/localized';
import type { Locale, Testimonial } from '@/lib/types';
import { Star } from 'lucide-react';

/**
 * Editorial pull-quote — no card, no border box, no shadow. The quotation
 * itself is the visual; attribution sits under a hairline rule. Stars are
 * rendered only when the record actually carries a rating.
 */
export function TestimonialCard({
  testimonial,
  locale,
  featured = false,
}: {
  testimonial: Testimonial;
  locale: Locale;
  featured?: boolean;
}) {
  const message = pickLocalized(testimonial.message, locale);
  const designation = pickLocalized(testimonial.designation, locale);
  const rating = Number.isFinite(testimonial.rating)
    ? Math.max(0, Math.min(5, Math.round(testimonial.rating)))
    : 0;

  return (
    <figure
      className={`relative flex h-full min-w-0 flex-col ${
        featured
          ? 'rounded-card bg-teal-dark p-6 text-white sm:p-7'
          : 'border-t-2 border-ink/12 pt-5'
      }`}
    >
      <span
        aria-hidden="true"
        className={`display-face block text-[3.5rem] leading-[.7] ${
          featured ? 'text-teal-bright/70' : 'text-teal-mid/45'
        }`}
      >
        &ldquo;
      </span>

      {rating > 0 ? (
        <div className="mt-3 flex gap-0.5" aria-label={`${rating}/5`}>
          {Array.from({ length: rating }).map((_, i) => (
            <Star
              key={i}
              aria-hidden="true"
              className={`size-3.5 fill-current ${featured ? 'text-[#f0c274]' : 'text-[#b8862f]'}`}
            />
          ))}
        </div>
      ) : null}

      <blockquote
        className={`display-face mt-3 flex-1 text-[15px] leading-[1.75] sm:text-base ${
          featured ? 'text-white/90' : 'text-ink-soft'
        }`}
      >
        {message}
      </blockquote>

      <figcaption
        className={`mt-5 flex items-center gap-3 border-t pt-4 ${featured ? 'border-white/15' : 'border-line'}`}
      >
        {testimonial.image?.url ? (
          <span
            className={`relative size-10 shrink-0 overflow-hidden rounded-full ${featured ? 'bg-white/10' : 'bg-mint'}`}
          >
            <SmartImage
              src={testimonial.image.url}
              alt=""
              fill
              sizes="40px"
              className="object-cover"
              fallback="/images/placeholder.svg"
            />
          </span>
        ) : null}
        <span className="min-w-0">
          <span
            className={`block wrap-break-word text-sm font-semibold ${featured ? 'text-white' : 'text-ink'}`}
          >
            {testimonial.name}
          </span>
          {designation ? (
            <span
              className={`mt-0.5 block text-xs ${featured ? 'text-white/65' : 'text-ink-mute'}`}
            >
              {designation}
            </span>
          ) : null}
        </span>
      </figcaption>
    </figure>
  );
}
