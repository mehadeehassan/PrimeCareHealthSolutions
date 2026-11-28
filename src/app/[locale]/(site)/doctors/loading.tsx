"use client";

import { useTranslations } from "next-intl";
import { PageShell } from "@/components/public/PageShell";
import { Skeleton } from "@/components/ui/skeleton";

export default function DoctorsLoading() {
  const t = useTranslations("common");
  return (
    <PageShell>
      <div aria-busy="true" aria-label={t("loading")}>
        <Skeleton className="mb-8 h-48 w-full rounded-2xl" />
        <div className="mb-5 flex items-center justify-between gap-4">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="overflow-hidden rounded-2xl border border-line bg-white">
              <Skeleton className="aspect-[4/4.3] w-full rounded-none" />
              <div className="space-y-2.5 p-4 sm:p-5">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-9 w-full rounded-xl" />
                <Skeleton className="h-10 w-full rounded-xl" />
                <Skeleton className="h-9 w-full rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
