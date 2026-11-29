'use client';

import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function PaginationBar({
  page,
  totalPages,
  onPageChange,
  className,
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}) {
  const t = useTranslations('common');
  if (totalPages <= 1) return null;

  return (
    <nav
      className={`flex flex-wrap items-center justify-between gap-2 ${className ?? ''}`}
      aria-label={t('page')}
    >
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="min-h-11"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft className="size-4" />
        {t('previous')}
      </Button>
      <span className="text-sm text-muted-foreground">
        {t('page')} {page} {t('of')} {totalPages}
      </span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="min-h-11"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        {t('next')}
        <ChevronRight className="size-4" />
      </Button>
    </nav>
  );
}
