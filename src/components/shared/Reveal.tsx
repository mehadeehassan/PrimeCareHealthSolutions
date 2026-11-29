'use client';

import { cn } from 'cn';
import { useEffect, useRef, useState, type ElementType, type ReactNode } from 'react';

/**
 * Lightweight scroll reveal. One IntersectionObserver per instance, no
 * animation library, and no layout shift — only opacity/translate change.
 *
 * Before hydration the element renders visible (`data-revealed="true"`), so
 * the no-JS and first-paint cases never show an empty page; it only arms the
 * hidden state after mount, then reveals on intersect.
 *
 * prefers-reduced-motion is handled globally in globals.css.
 */
export function Reveal({
  children,
  as: Tag = 'div',
  delay = 0,
  className,
  once = true,
}: {
  children: ReactNode;
  as?: ElementType;
  delay?: number;
  className?: string;
  once?: boolean;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [armed, setArmed] = useState(false);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    setArmed(true);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealed(true);
            if (once) observer.disconnect();
          } else if (!once) {
            setRevealed(false);
          }
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.06 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [once]);

  return (
    <Tag
      ref={ref}
      data-revealed={!armed || revealed ? 'true' : 'false'}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      className={cn('reveal', className)}
    >
      {children}
    </Tag>
  );
}
