import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { DepartmentCard } from "@/components/public/DepartmentCard";
import { EmptyState } from "@/components/shared/States";
import { publicGet } from "@/lib/api";
import { isTestingDepartment } from "@/lib/departments";
import type { Department, DiagnosticTest, Locale } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "departments" });
  return { title: t("title") };
}

export default async function DepartmentsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const currentLocale = locale as Locale;
  const t = await getTranslations({ locale, namespace: "departments" });
  const tCommon = await getTranslations({ locale, namespace: "common" });

  let departments: Department[] = [];
  try {
    const response = await publicGet<Department[]>("/api/v1/departments?limit=100");
    departments = response.data ?? [];
  } catch { departments = []; }

  // Honest per-department test counts, computed once from the catalogue.
  let testCounts = new Map<string, number>();
  try {
    const response = await publicGet<DiagnosticTest[]>("/api/v1/tests?limit=100&status=published");
    for (const test of response.data ?? []) {
      const id = test.departmentId?.id;
      if (!id) continue;
      testCounts.set(id, (testCounts.get(id) ?? 0) + 1);
    }
  } catch { testCounts = new Map(); }

  // Split clinical departments (specialist care, own doctors) from
  // testing/lab departments (lead straight into the test catalogue).
  const clinical = departments.filter((d) => !isTestingDepartment(d));
  const testing = departments.filter((d) => isTestingDepartment(d));

  return (
    <>
      <PageHeader
        tone="warm"
        eyebrow="PrimeCare"
        title={t("title")}
        lede={t("subtitle")}
        breadcrumbs={[{ label: tCommon("home"), href: "/" }, { label: t("title") }]}
        meta={<span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1 text-xs font-medium text-ink-mute"><span className="tnum font-semibold text-teal-deep">{departments.length}</span> {t("title")}</span>}
      />
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {departments.length === 0 ? (
          <EmptyState title={t("noResults")} />
        ) : (
          <>
            {clinical.length ? (
              <section aria-label={t("clinicalDepartments")} className="mb-10">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {clinical.map((department, index) => (
                    <DepartmentCard key={department.id} department={department} locale={currentLocale} index={index} variant="tile" testCount={testCounts.get(department.id) ?? null} />
                  ))}
                </div>
              </section>
            ) : null}

            {testing.length ? (
              <section aria-label={t("testingDepartments")} className="border-t border-line pt-8">
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-headline font-semibold tracking-[-.025em] text-ink">{t("testingDepartments")}</h2>
                  <p className="text-sm text-muted-foreground">{t("viewTests")}</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {testing.map((department, index) => (
                    <DepartmentCard
                      key={department.id}
                      department={department}
                      locale={currentLocale}
                      index={index + clinical.length}
                      variant="tile"
                      testCount={testCounts.get(department.id) ?? null}
                      href={`/tests?department=${encodeURIComponent(department.id)}`}
                    />
                  ))}
                </div>
              </section>
            ) : null}
          </>
        )}
      </div>
    </>
  );
}
