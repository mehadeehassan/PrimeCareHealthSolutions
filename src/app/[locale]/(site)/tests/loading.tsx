"use client";

import { useTranslations } from "next-intl";
import { Container } from "@/components/shared/Container";
import { Skeleton } from "@/components/ui/skeleton";

export default function TestsLoading() {
  const t = useTranslations("common");
  return (
    <div aria-busy="true" aria-label={t("loading")}>
      <div className="border-b border-line bg-[#f1f8fb] py-10 sm:py-14">
        <Container>
          <Skeleton className="mb-4 h-4 w-36" />
          <Skeleton className="h-10 w-64" />
          <Skeleton className="mt-3 h-5 w-96 max-w-full" />
          <div className="mt-5 flex gap-2">
            <Skeleton className="h-7 w-28 rounded-full" />
            <Skeleton className="h-7 w-28 rounded-full" />
          </div>
        </Container>
      </div>

      <Container className="pb-14">
        <div className="-mt-7 mb-8 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <div className="grid gap-3 lg:grid-cols-[1.6fr_.65fr_.75fr_auto]">
            <Skeleton className="h-11 rounded-xl" />
            <Skeleton className="h-11 rounded-xl" />
            <Skeleton className="h-11 rounded-xl" />
            <Skeleton className="h-11 w-20 rounded-xl" />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-8 w-28 rounded-full" />
            ))}
          </div>
        </div>

        <div className="mb-5 flex items-center justify-between gap-4">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="rounded-2xl border border-line bg-white p-4">
              <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-24 rounded-full" />
                <Skeleton className="h-4 w-12" />
              </div>
              <div className="mt-3 flex items-start gap-3">
                <Skeleton className="size-10 shrink-0 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </div>
              <Skeleton className="mt-4 h-4 w-1/2" />
              <div className="mt-5 border-t border-line pt-3">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-5 w-20" />
                  <Skeleton className="h-4 w-20" />
                </div>
                <Skeleton className="mt-2.5 h-9 w-full rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </Container>
    </div>
  );
}
