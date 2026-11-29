'use client';

import { Skeleton } from '@/components/ui/skeleton';
import { adminGet } from '@/lib/api';
import type { TestQualitySummary } from '@/lib/types';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  BadgeCheck,
  CircleDollarSign,
  ClipboardCheck,
  Clock3,
  Droplets,
  FlaskConical,
  ImageIcon,
  TestTube2,
} from 'lucide-react';
import { useTranslations } from 'next-intl';

export function TestQualityOverview() {
  const t = useTranslations();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['tests', 'quality-summary'],
    queryFn: () =>
      adminGet<TestQualitySummary>('/api/v1/admin/tests/quality-summary').then(
        (response) => response.data,
      ),
  });

  if (isLoading) {
    return (
      <section aria-label={t('admin.testQuality.overviewTitle')} aria-busy="true">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-24 rounded-xl" />
          ))}
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-20 rounded-xl" />
          ))}
        </div>
      </section>
    );
  }

  if (isError || !data) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
      >
        {t('admin.errors.server')}
      </div>
    );
  }

  const overview = [
    {
      key: 'total',
      label: t('admin.testQuality.metrics.total'),
      value: data.total,
      icon: FlaskConical,
      tone: 'text-primary',
    },
    {
      key: 'complete',
      label: t('admin.testQuality.metrics.complete'),
      value: data.complete,
      icon: BadgeCheck,
      tone: 'text-teal-deep',
    },
    {
      key: 'incomplete',
      label: t('admin.testQuality.metrics.incomplete'),
      value: data.incomplete,
      icon: AlertTriangle,
      tone: 'text-warning',
    },
    {
      key: 'needsReview',
      label: t('admin.testQuality.metrics.needsReview'),
      value: data.needsReview,
      icon: ClipboardCheck,
      tone: 'text-warning',
    },
    {
      key: 'reviewed',
      label: t('admin.testQuality.reviewStatus.reviewed'),
      value: data.reviewed,
      icon: BadgeCheck,
      tone: 'text-teal-deep',
    },
    {
      key: 'notReviewed',
      label: t('admin.testQuality.reviewStatus.not_reviewed'),
      value: data.notReviewed,
      icon: ClipboardCheck,
      tone: 'text-muted-foreground',
    },
    {
      key: 'invalidRelationships',
      label: t('admin.testQuality.metrics.invalidRelationships'),
      value: data.invalidRelationships,
      icon: TestTube2,
      tone: 'text-danger',
    },
  ] as const;

  const missing = [
    { key: 'missingPrice', value: data.missingPrice, icon: CircleDollarSign },
    { key: 'missingSampleType', value: data.missingSampleType, icon: Droplets },
    { key: 'missingSampleRequirements', value: data.missingSampleRequirements, icon: TestTube2 },
    { key: 'missingReportReadyTime', value: data.missingReportReadyTime, icon: Clock3 },
    { key: 'missingImage', value: data.missingImage, icon: ImageIcon },
  ] as const;

  return (
    <section aria-label={t('admin.testQuality.overviewTitle')} aria-live="polite">
      <h2 className="sr-only">{t('admin.testQuality.overviewTitle')}</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {overview.map(({ key, label, value, icon: Icon, tone }) => (
          <div key={key} className="rounded-xl border border-border bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-muted-foreground">{label}</p>
              <Icon className={`size-4 shrink-0 ${tone}`} aria-hidden="true" />
            </div>
            <p className={`mt-2 text-2xl font-semibold tabular-nums ${tone}`}>{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {missing.map(({ key, value, icon: Icon }) => (
          <div
            key={key}
            className="flex items-center justify-between gap-3 rounded-xl border border-border bg-white px-4 py-3 shadow-sm"
          >
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                {t(`admin.testQuality.metrics.${key}`)}
              </p>
              <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">{value}</p>
            </div>
            <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </div>
        ))}
      </div>
    </section>
  );
}
