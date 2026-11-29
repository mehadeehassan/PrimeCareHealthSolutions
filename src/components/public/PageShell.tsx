import { Container } from '@/components/shared/Container';
import type { ReactNode } from 'react';

export function PageShell({ children, className }: { children: ReactNode; className?: string }) {
  return <Container className={`py-10 sm:py-14 ${className ?? ''}`}>{children}</Container>;
}
