import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { GalleryGrid } from "@/components/public/GalleryGrid";
import { EmptyState } from "@/components/shared/States";
import { publicGet } from "@/lib/api";
import type { GalleryItem, Locale } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "gallery" });
  return { title: t("title") };
}

export default async function GalleryPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  const currentLocale = locale as Locale;
  const t = await getTranslations({ locale, namespace: "gallery" });
  const tCommon = await getTranslations({ locale, namespace: "common" });

  let items: GalleryItem[] = [];
  try { items = (await publicGet<GalleryItem[]>("/api/v1/gallery?limit=50")).data ?? []; } catch { items = []; }

  const categories = Array.from(new Set(items.map((i) => i.category).filter(Boolean)));
  const selectedCategory = typeof sp.category === "string" ? sp.category : "";
  const visible = selectedCategory ? items.filter((i) => i.category === selectedCategory) : items;

  return (
    <>
      <PageHeader
        tone="warm"
        eyebrow={t("title")}
        title={t("title")}
        lede={t("subtitle")}
        breadcrumbs={[{ label: tCommon("home"), href: "/" }, { label: t("title") }]}
      />
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {categories.length > 1 ? (
          <form method="get" className="mb-6 flex flex-wrap gap-2" aria-label={t("allCategories")}>
            <a href="?" className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${!selectedCategory ? "border-teal-deep bg-teal-deep text-white" : "border-line bg-white text-ink hover:border-teal-mid/50 hover:bg-mint"}`}>{tCommon("all")}</a>
            {categories.map((category) => (
              <a key={category} href={`?category=${encodeURIComponent(category)}`} className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${selectedCategory === category ? "border-teal-deep bg-teal-deep text-white" : "border-line bg-white text-ink hover:border-teal-mid/50 hover:bg-mint"}`}>{category}</a>
            ))}
          </form>
        ) : null}

        {visible.length ? <GalleryGrid items={visible} locale={currentLocale} /> : <EmptyState title={t("noResults")} />}
      </div>
    </>
  );
}
