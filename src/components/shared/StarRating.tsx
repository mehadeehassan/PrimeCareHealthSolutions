import { cn } from 'cn';
import { Star } from 'lucide-react';

/**
 * Read-only rating display. The accessible label is always supplied by the
 * caller so both locales and screen readers get the same meaning.
 */
export function StarRating({
  rating,
  label,
  className,
  size = 'sm',
}: {
  rating: number;
  label: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const value = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
  const starSize = size === 'lg' ? 'size-5' : size === 'md' ? 'size-4' : 'size-3.5';

  return (
    <span
      role="img"
      aria-label={label}
      className={cn('inline-flex items-center gap-0.5', className)}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          aria-hidden="true"
          className={cn(
            starSize,
            index < value ? 'fill-[#c08a2c] text-[#c08a2c]' : 'fill-transparent text-line-strong',
          )}
        />
      ))}
    </span>
  );
}
