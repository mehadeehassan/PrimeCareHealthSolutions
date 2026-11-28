import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { FaqAccordion } from "@/components/public/FaqAccordion";
import { CtaBand } from "@/components/public/CtaBand";
import { publicGet } from "@/lib/api";
import type { Faq } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "faq" });
  return { title: t("title") };
}

export default async function FaqsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "faq" });
  const tCommon = await getTranslations({ locale, namespace: "common" });
  const tNav = await getTranslations({ locale, namespace: "nav" });

  let faqs: Faq[] = [];
  try { faqs = (await publicGet<Faq[]>("/api/v1/faqs?limit=100")).data ?? []; } catch { faqs = []; }

  return (
    <>
      <div className="bg-white">
        <PageHeader
          tone="warm"
          eyebrow={t("title")}
          title={t("title")}
          lede={t("subtitle")}
          breadcrumbs={[{ label: tCommon("home"), href: "/" }, { label: tNav("faq") }]}
        />
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <FaqAccordion faqs={faqs} />
        </div>
      </div>
      <CtaBand eyebrow={tNav("contact")} title={tNav("bookNow")} primaryLabel={tNav("bookNow")} primaryHref="/contact" />
    </>
  );
}
