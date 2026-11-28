import type { ReactNode } from "react";
import { Container } from "@/components/shared/Container";

export function PageShell({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <Container className={`py-10 sm:py-14 ${className ?? ""}`}>{children}</Container>;
}
