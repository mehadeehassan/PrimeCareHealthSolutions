import { Link } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight, Check, Sparkles } from "lucide-react";
import { SmartImage } from "@/components/shared/SmartImage";
import { formatCurrency, pickLocalized } from "@/lib/localized";
import type { HealthPackage, Locale } from "@/lib/types";

/**
 * Price-first "health plan" card — visually unrelated to TestCard.
 * The cost block carries the hierarchy; the included-test list reads as a
 * plan summary rather than a product spec sheet.
 *
 * `featured` is opt-in from the API only. Nothing is inferred, so an
 * un-flagged package never gets the recommended treatment.
 */
export function HealthPackageCard({
  healthPackage,
  currency,
  featured = false,
}: {
  healthPackage: HealthPackage;
  currency: string;
  featured?: boolean;
}) {
  const t = useTranslations("home");
  const locale = useLocale() as Locale;
  const name = pickLocalized(healthPackage.name, locale);
  const audience = pickLocalized(healthPackage.audience, locale);
  const description = pickLocalized(healthPackage.description, locale);
  const included = healthPackage.tests ?? [];
  const discounted = healthPackage.discountPrice != null && healthPackage.discountPrice < healthPackage.price;
  const price = discounted ? healthPackage.discountPrice! : healthPackage.price;
  const saving = discounted ? Math.round((1 - healthPackage.discountPrice! / healthPackage.price) * 100) : 0;
  const flagged = featured || (healthPackage as HealthPackage & { featured?: boolean }).featured === true;

  return (
    <article
      className={`group relative flex h-full min-w-0 flex-col overflow-hidden rounded-card border bg-white transition-[border-color,box-shadow] duration-300 hover:shadow-raised ${
        flagged ? "border-teal-deep ring-1 ring-teal-deep/25" : "border-line hover:border-teal-mid/45"
      }`}
    >
      {flagged ? (
        <span className="absolute right-0 top-0 z-10 inline-flex items-center gap-1 rounded-bl-xl bg-teal-deep px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.12em] text-white">
          <Sparkles className="size-3" aria-hidden="true" />
          {t("package")}
        </span>
      ) : null}

      {/* Image band */}
      <div className="relative h-28 shrink-0 overflow-hidden bg-mint sm:h-32">
        <SmartImage
          src={healthPackage.image?.url}
          alt={name}
          fill
          sizes="(max-width: 639px) 100vw, (max-width: 1279px) 50vw, 33vw"
          className="object-cover transition-transform duration-[600ms] ease-out group-hover:scale-[1.05]"
          fallback="/images/test.svg"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-teal-dark/70 via-teal-dark/10 to-transparent" />
        {audience ? (
          <p className="absolute bottom-2.5 left-4 right-4 line-clamp-1 text-[11px] font-semibold uppercase tracking-[.1em] text-white/90">
            {audience}
          </p>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="break-words text-base font-semibold leading-[1.3] tracking-[-.025em] text-ink [overflow-wrap:anywhere] sm:text-[17px]">
          {name}
        </h3>
        {description ? <p className="mt-1.5 line-clamp-2 text-[13px] leading-5 text-ink-mute">{description}</p> : null}

        {included.length ? (
          <ul className="mt-3.5 space-y-1.5 border-t border-line pt-3.5">
            {included.slice(0, 3).map((test, index) => (
              <li key={test.slug ?? index} className="flex min-w-0 items-start gap-2 text-[12px] leading-[18px] text-ink-soft">
                <Check className="mt-0.5 size-3.5 shrink-0 text-teal-mid" aria-hidden="true" />
                <span className="line-clamp-1">{pickLocalized(test.name, locale)}</span>
              </li>
            ))}
            {included.length > 3 ? (
              <li className="pl-5.5 text-[11px] font-medium text-ink-mute">
                {t("moreTests", { count: included.length - 3 })}
              </li>
            ) : null}
          </ul>
        ) : null}

        {/* Price block — the dominant element */}
        <div className="mt-auto border-t border-line pt-4">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[.14em] text-ink-mute">{t("packagePrice")}</p>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="tnum text-[1.75rem] font-bold leading-none tracking-[-.045em] text-teal-deep">
                  {formatCurrency(price, currency, locale)}
                </span>
                {discounted ? (
                  <span className="tnum text-xs text-ink-mute line-through">{formatCurrency(healthPackage.price, currency, locale)}</span>
                ) : null}
              </div>
              {discounted ? (
                <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[var(--warning-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--warning)]">
                  {saving}% OFF
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-3.5 flex flex-col gap-2 min-[420px]:flex-row">
            <Link
              href={`/contact?subject=${encodeURIComponent(`${t("packageDetails")}: ${name}`)}`}
              className="link-quiet flex-1 justify-center rounded-control border border-line-strong bg-white py-2 text-center hover:border-teal-mid/50 hover:bg-mint"
            >
              {t("packageDetails")}
            </Link>
            <Link
              href={`/contact?subject=${encodeURIComponent(`${t("bookPackage")}: ${name}`)}`}
              className="btn-primary flex-1 !min-h-9 !px-3 !text-xs"
            >
              {t("bookPackage")}
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
