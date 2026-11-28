import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { Building2, FlaskConical, Layers } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Container } from "@/components/shared/Container";
import { TestsCatalogClient } from "@/components/public/TestsCatalogClient";
import { publicGet } from "@/lib/api";
import type { Department, DiagnosticTest, Locale, Settings, TestCategory } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "tests" });
  return { title: t("title") };
}

async function getTests(
  query: Record<string, string | number | undefined>,
): Promise<{ items: DiagnosticTest[]; total: number; totalPages: number }> {
  try {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== "") search.set(key, String(value));
    }
    const response = await publicGet<DiagnosticTest[]>(`/api/v1/tests?${search.toString()}`);
    return {
      items: response.data ?? [],
      total: response.pagination?.total ?? 0,
      totalPages: response.pagination?.totalPages ?? 1,
    };
  } catch {
    return { items: [], total: 0, totalPages: 1 };
  }
}

async function getCategories(): Promise<TestCategory[]> {
  try {
    const response = await publicGet<TestCategory[]>("/api/v1/test-categories?limit=100");
    return response.data ?? [];
  } catch {
    return [];
  }
}

async function getDepartments(): Promise<Department[]> {
  try {
    return (
      (await publicGet<Department[]>("/api/v1/departments?limit=100&sortBy=displayOrder&sortDirection=asc")).data ?? []
    );
  } catch {
    return [];
  }
}

async function getCatalogSettings(): Promise<{ currency: string; defaultSort: string }> {
  try {
    const response = await publicGet<Settings>("/api/v1/settings/public");
    return {
      currency: response.data?.currency || "BDT",
      defaultSort: response.data?.testCatalogDefaultSort || "recommended",
    };
  } catch {
    return { currency: "BDT", defaultSort: "recommended" };
  }
}

export default async function TestsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  const currentLocale = locale as Locale;
  const t = await getTranslations({ locale, namespace: "tests" });
  const tCommon = await getTranslations({ locale, namespace: "common" });

  const page = Math.max(1, Number(typeof sp.page === "string" ? sp.page : "1") || 1);
  const search = typeof sp.search === "string" ? sp.search : "";
  const category = typeof sp.category === "string" ? sp.category : "";
  const department = typeof sp.department === "string" ? sp.department : "";
  const specimen = typeof sp.specimen === "string" ? sp.specimen : "";
  const settings = await getCatalogSettings();
  const sort = typeof sp.sort === "string" ? sp.sort : settings.defaultSort;
  const [sortBy, sortDirection] = sort.split("-");

  const resolvedSort =
    sort === "popular"
      ? ["popularity", "desc"]
      : sort === "newest"
        ? ["createdAt", "desc"]
        : sort === "fastest-report" || sort === "report-time"
          ? ["reportMinutes", "asc"]
          : sort === "recommended"
            ? ["displayOrder", "asc"]
            : sort === "name-asc"
              ? ["name", "asc"]
              : sort === "name-desc"
                ? ["name", "desc"]
                : sort === "price-asc"
                  ? ["price", "asc"]
                  : sort === "price-desc"
                    ? ["price", "desc"]
                    : sort === "featured"
                      ? ["featured", "desc"]
                      : [sortBy, sortDirection];

  const limit = 12;

  const [{ items, total, totalPages }, allCategories, departments, fullSnapshot, popularResult] = await Promise.all([
    getTests({
      page,
      limit,
      search,
      category,
      department,
      specimen,
      sortBy: resolvedSort[0],
      sortDirection: resolvedSort[1],
    }),
    getCategories(),
    getDepartments(),
    getTests({ limit: 100 }),
    getTests({ page: 1, limit: 4, popular: "true", sortBy: "popularity", sortDirection: "desc" }),
  ]);

  const specimens = [
    ...new Set(fullSnapshot.items.map((test) => test.specimenType || test.sampleType).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b));

  const categoryCounts: Record<string, number> = {};
  const departmentCounts: Record<string, number> = {};
  for (const test of fullSnapshot.items) {
    const cats = test.categoryIds?.length ? test.categoryIds : test.category ? [test.category] : [];
    for (const cat of cats) {
      if (cat.id) categoryCounts[cat.id] = (categoryCounts[cat.id] ?? 0) + 1;
    }
    const deptId = test.departmentId?.id;
    if (deptId) {
      departmentCounts[deptId] = (departmentCounts[deptId] ?? 0) + 1;
    }
  }

  return (
    <>
      <PageHeader
        tone="mint"
        eyebrow={t("directoryEyebrow")}
        title={t("title")}
        lede={t("subtitle")}
        breadcrumbs={[{ label: tCommon("home"), href: "/" }, { label: t("title") }]}
        className="pb-6 sm:pb-8"
        meta={
          <>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-ink-mute shadow-2xs">
              <FlaskConical className="size-3.5 text-teal-mid" aria-hidden="true" />
              <span className="tnum font-semibold text-teal-deep">{fullSnapshot.total || total}</span>
              <span>{tCommon("results")}</span>
            </span>
            {departments.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-ink-mute shadow-2xs">
                <Building2 className="size-3.5 text-teal-mid" aria-hidden="true" />
                <span className="tnum font-semibold text-teal-deep">{departments.length}</span>
                <span>{t("department")}</span>
              </span>
            ) : null}
            {allCategories.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-ink-mute shadow-2xs">
                <Layers className="size-3.5 text-teal-mid" aria-hidden="true" />
                <span className="tnum font-semibold text-teal-deep">{allCategories.length}</span>
                <span>{t("category")}</span>
              </span>
            ) : null}
          </>
        }
      />

      <Container>
        <TestsCatalogClient
          locale={currentLocale}
          initialItems={items}
          initialTotal={total}
          initialTotalPages={totalPages}
          popularTests={popularResult.items.slice(0, 4)}
          departments={departments}
          allCategories={allCategories}
          specimens={specimens}
          categoryCounts={categoryCounts}
          departmentCounts={departmentCounts}
          currency={settings.currency}
          defaultSort={settings.defaultSort}
          initialFilters={{
            search,
            department,
            category,
            specimen,
            sort,
            page,
          }}
        />
      </Container>
    </>
  );
}
