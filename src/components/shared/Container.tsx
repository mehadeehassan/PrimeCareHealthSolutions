import type { ReactNode } from "react";
import { cn } from "cn";

export function Container({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8", className)}>
      {children}
    </div>
  );
}

export type SectionTone = "shell" | "warm" | "mint" | "dark";

const TONES: Record<SectionTone, string> = {
  shell: "section-tint-shell",
  warm: "section-tint-warm",
  mint: "section-tint-mint",
  dark: "section-tone-dark",
};

export type SectionRhythm = "default" | "tight" | "loose";

const RHYTHMS: Record<SectionRhythm, string> = {
  default: "editorial-section",
  tight: "section-tight",
  loose: "section-loose",
};

export function Section({
  children,
  className,
  id,
  tone = "shell",
  rhythm = "default",
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  /** Background ground for the section. Each section should pick its own. */
  tone?: SectionTone;
  rhythm?: SectionRhythm;
}) {
  return (
    <section id={id} className={cn(RHYTHMS[rhythm], TONES[tone], className)}>
      {children}
    </section>
  );
}
