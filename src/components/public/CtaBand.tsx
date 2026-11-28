import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { ArrowUpRight } from "lucide-react";
import { Container, Section } from "@/components/shared/Container";

/**
 * Closing appointment band. Deep-teal full-width editorial block with a
 * single clear action hierarchy. Reused at the end of pages so the final
 * call-to-action reads the same everywhere — but it is not a card.
 */
export function CtaBand({
  id,
  eyebrow,
  title,
  text,
  primaryLabel,
  primaryHref = "/contact",
  primaryExternal,
  secondary,
  children,
  className,
}: {
  id?: string;
  eyebrow?: string;
  title: string;
  text?: string;
  primaryLabel: string;
  primaryHref?: string;
  primaryExternal?: boolean;
  /** Extra secondary actions rendered after the primary. */
  secondary?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const primaryClass =
    "inline-flex min-h-12 items-center gap-2 rounded-control bg-white px-6 text-sm font-semibold text-teal-dark transition-colors hover:bg-mint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-teal-dark";

  return (
    <Section id={id} tone="dark" className={className}>
      <Container>
        <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            {eyebrow ? (
              <p className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[.2em] text-teal-bright">
                <span aria-hidden="true" className="h-px w-8 bg-teal-bright/60" />
                {eyebrow}
              </p>
            ) : null}
            <h2 className="mt-4 text-title font-semibold text-white">{title}</h2>
            {text ? <p className="mt-3 max-w-xl text-lede text-white/70">{text}</p> : null}
          </div>
          <div className="flex flex-wrap gap-3">
            {primaryExternal ? (
              <a href={primaryHref} className={primaryClass}>
                {primaryLabel}
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </a>
            ) : (
              <Link href={primaryHref} className={primaryClass}>
                {primaryLabel}
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
            )}
            {secondary}
          </div>
        </div>
        {children}
      </Container>
    </Section>
  );
}
