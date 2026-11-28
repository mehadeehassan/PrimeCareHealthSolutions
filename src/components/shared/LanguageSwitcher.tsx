"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "cn";

export function LanguageSwitcher({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("common");

  const options = [
    { value: "en", label: "EN", aria: t("english") },
    { value: "bn", label: "বাংলা", aria: t("bangla") },
  ] as const;

  return (
    <div
      className={cn(
        "inline-flex items-center gap-0.5 rounded-xl border border-line-strong bg-warm/70 p-0.5",
        className,
      )}
      aria-label={t("language")}
    >
      {options.map((option) => {
        const active = locale === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-label={option.aria}
            aria-pressed={active}
            onClick={() => router.replace(pathname, { locale: option.value })}
            className={cn(
              "cursor-pointer rounded-[10px] font-semibold transition-all duration-150",
              compact ? "px-2 py-1 text-[11px]" : "px-2.5 py-1 text-xs",
              active
                ? "bg-teal-deep text-white shadow-xs"
                : "text-ink-mute hover:bg-white/80 hover:text-ink",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
