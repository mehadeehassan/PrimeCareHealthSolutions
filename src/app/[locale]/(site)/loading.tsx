import { Container, Section } from "@/components/shared/Container";
import { Skeleton } from "@/components/ui/skeleton";

export default function PublicSiteLoading() {
  return (
    <div aria-busy="true" aria-label="Loading page" className="bg-warm">
      <Section rhythm="tight">
        <Container>
          <div className="max-w-2xl space-y-4">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-10 w-full max-w-lg" />
            <Skeleton className="h-4 w-full max-w-md" />
            <Skeleton className="h-4 w-3/4 max-w-sm" />
            <Skeleton className="h-12 w-44 rounded-control" />
          </div>
        </Container>
      </Section>
      <Section rhythm="tight">
        <Container>
          <div className="mb-6 space-y-3">
            <Skeleton className="h-3 w-36" />
            <Skeleton className="h-7 w-56" />
          </div>
          <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="rounded-card border border-line bg-white p-3.5">
                <Skeleton className="h-2.5 w-24" />
                <Skeleton className="mt-2.5 h-4 w-3/4" />
                <Skeleton className="mt-1.5 h-3 w-1/2" />
                <Skeleton className="mt-3 h-4 w-1/3" />
                <Skeleton className="mt-3 h-8 w-full rounded-control" />
              </div>
            ))}
          </div>
        </Container>
      </Section>
    </div>
  );
}
