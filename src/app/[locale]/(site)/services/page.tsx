import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { ServiceCard } from "@/components/public/ServiceCard";
import { EmptyState } from "@/components/shared/States";
import { publicGet } from "@/lib/api";
import type { Locale, Service } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "services" });
  return { title: t("title") };
}

export default async function ServicesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const currentLocale = locale as Locale;
  const t = await getTranslations({ locale, namespace: "services" });
  const tCommon = await getTranslations({ locale, namespace: "common" });

  let services: Service[] = [];
  try {
    const response = await publicGet<Service[]>("/api/v1/services?limit=100");
    services = response.data ?? [];
  } catch { services = []; }

  return (
    <>
      <PageHeader
        tone="warm"
        eyebrow="PrimeCare"
        title={t("title")}
        lede={t("subtitle")}
        breadcrumbs={[{ label: tCommon("home"), href: "/" }, { label: t("title") }]}
      />
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {services.length === 0 ? (
          <EmptyState title={t("noResults")} />
        ) : (
          <div className="border-y border-line">
            {services.map((service, index) => <ServiceCard key={service.id} service={service} locale={currentLocale} layout="editorial" index={index} />)}
          </div>
        )}
      </div>
    </>
  );
}
