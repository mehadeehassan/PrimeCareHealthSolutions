'use client';

import { AnimatedNumber } from '@/components/admin/AnimatedNumber';
import { useAuth } from '@/components/auth-provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from '@/i18n/navigation';
import { adminGet } from '@/lib/api';
import { formatDate } from '@/lib/localized';
import { hasPermission } from '@/lib/permissions';
import type { DashboardData, Locale } from '@/lib/types';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  BriefcaseMedical,
  Building2,
  CheckCircle2,
  ClipboardList,
  FileText,
  FlaskConical,
  Home,
  MessageSquare,
  Plus,
  Stethoscope,
  Users,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  hint?: string;
  href?: string;
}

function StatCard({ label, value, icon: Icon, hint, href }: StatCardProps) {
  const content = (
    <article className={`min-w-0 border-b border-r border-[var(--line)] bg-white px-3 py-4 sm:px-4 ${href ? "transition-colors hover:bg-slate-50" : ""}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 text-[10px] font-semibold uppercase tracking-[.08em] text-slate-500">{label}</p>
        <Icon aria-hidden="true" className="size-4 shrink-0 text-teal-deep" />
      </div>
      <div className="mt-2 text-[1.75rem] font-semibold leading-none tracking-[-.055em] text-[var(--ink)]"><AnimatedNumber value={value} /></div>
      {hint ? <p className="mt-2 break-words text-[11px] leading-4 text-slate-500">{hint}</p> : null}
    </article>
  );
  return href ? (
    <Link href={href} className="block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
      {content}
    </Link>
  ) : content;
}

export default function AdminDashboardPage() {
  const t = useTranslations('admin.dashboard');
  const tAdmin = useTranslations('admin');
  const locale = useLocale() as Locale;
  const { permissions } = useAuth();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: () => adminGet<DashboardData>('/api/v1/admin/dashboard').then((r) => r.data),
  });

  const counts = data?.counts;

  if (isLoading) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (isError || !counts) {
    return <p className="text-sm text-destructive">{tAdmin('errors.server')}</p>;
  }

  const can = (p: string) => hasPermission(permissions, p);

  return (
    <div className="space-y-6 motion-enter">
      <div>
        <div>
          <p className="eyebrow mb-2">PrimeCare Health Solutions</p>
          <h1 className="text-3xl font-semibold tracking-[-.04em] text-[var(--ink)]">{t('title')}</h1>
          <p className="mt-2 text-sm text-slate-500">{t('subtitle')}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 border-l border-t border-[var(--line)] sm:grid-cols-3 xl:grid-cols-4">
        <StatCard
          label={t('totalDoctors')}
          value={counts.doctors.total}
          icon={Stethoscope}
          hint={`${counts.doctors.published} ${t('activeDoctors').toLowerCase()}`}
        />
        <StatCard
          label={t('totalTests')}
          value={counts.tests}
          icon={FlaskConical}
          href="/admin/tests"
          hint={[
            `${counts.testStatuses.published} ${tAdmin('status.published').toLowerCase()}`,
            `${counts.testStatuses.draft} ${tAdmin('status.draft').toLowerCase()}`,
            `${counts.testStatuses.archived} ${tAdmin('status.archived').toLowerCase()}`,
            `${counts.testAvailability.available} ${tAdmin('status.active').toLowerCase()}`,
            `${counts.testAvailability.unavailable} ${tAdmin('status.inactive').toLowerCase()}`,
          ].join(' · ')}
        />
        <StatCard label={t('testCategories')} value={counts.testCategories} icon={ClipboardList} />
        <StatCard label={t('services')} value={counts.services} icon={BriefcaseMedical} />
        <StatCard label={t('departments')} value={counts.departments} icon={Building2} />
        <StatCard
          label={t('contactMessages')}
          value={counts.messages.total}
          icon={MessageSquare}
          hint={`${counts.messages.new} ${t('newMessages').toLowerCase()}`}
        />
        <StatCard
          label={t('totalUsers')}
          value={counts.users.total}
          icon={Users}
          hint={`${counts.users.activeAdmins} ${t('activeAdmins').toLowerCase()}`}
        />
        <StatCard label={t('pages')} value={counts.pages} icon={FileText} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-[var(--line)] bg-white shadow-[0_8px_30px_-26px_rgba(20,43,69,.35)] lg:col-span-1">
          <CardHeader>
            <p className="eyebrow mb-1">PrimeCare</p>
            <CardTitle className="text-lg font-semibold tracking-tight text-[var(--ink)]">
              {t('quickActions')}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {can('doctors.create') ? (
              <Button asChild variant="outline">
                <Link href="/admin/doctors">
                  <Plus className="size-4" /> {t('addDoctor')}
                </Link>
              </Button>
            ) : null}
            {can('tests.create') ? (
              <Button asChild variant="outline">
                <Link href="/admin/tests">
                  <Plus className="size-4" /> {t('addTest')}
                </Link>
              </Button>
            ) : null}
            {can('homepage.update') ? (
              <Button asChild variant="outline">
                <Link href="/admin/homepage">
                  <Home className="size-4" /> {t('manageHomepage')}
                </Link>
              </Button>
            ) : null}
            {can('contactMessages.view') ? (
              <Button asChild variant="outline">
                <Link href="/admin/messages">
                  <MessageSquare className="size-4" /> {t('viewMessages')}
                </Link>
              </Button>
            ) : null}
          </CardContent>
        </Card>

        <Card className="border-[var(--line)] bg-white shadow-[0_8px_30px_-26px_rgba(20,43,69,.35)] lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base font-semibold tracking-[-.02em] text-[var(--ink)]">
              <span className="inline-flex size-8 items-center justify-center rounded-lg bg-mint text-teal-deep">
                <Activity className="size-4" />
              </span>{' '}
              {t('recentActivity')}
            </CardTitle>
            {can('activityLogs.view') ? (
              <Button asChild variant="ghost" size="sm">
                <Link href="/admin/activity-logs">{t('viewAll')}</Link>
              </Button>
            ) : null}
          </CardHeader>
          <CardContent>
            {data!.recentActivity.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('noActivity')}</p>
            ) : (
              <ul className="space-y-3">
                {data!.recentActivity.map((log) => (
                  <li
                    key={log.id}
                    className="flex items-start justify-between gap-3 border-b border-[var(--line)] pb-3 last:border-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {log.description || `${log.action} ${log.resource}`}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {log.actorName || log.actorEmail || '—'} · {log.resource}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatDate(log.createdAt, locale, true)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-[var(--line)] bg-white shadow-[0_8px_30px_-26px_rgba(20,43,69,.35)]">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base font-semibold tracking-[-.02em] text-[var(--ink)]">
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-mint text-teal-deep">
              <CheckCircle2 className="size-4" />
            </span>{' '}
            {t('recentMessages')}
          </CardTitle>
          {can('contactMessages.view') ? (
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/messages">{t('viewAll')}</Link>
            </Button>
          ) : null}
        </CardHeader>
        <CardContent>
          {data!.recentMessages.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('noMessages')}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-[var(--line)]">
                  {data!.recentMessages.map((message) => (
                    <tr key={message.id}>
                      <td className="py-2">
                        <p className="font-medium">{message.name}</p>
                        <p className="text-xs text-muted-foreground">{message.email}</p>
                      </td>
                      <td className="py-2">
                        <p className="truncate">{message.subject}</p>
                      </td>
                      <td className="py-2 text-xs text-muted-foreground">
                        {formatDate(message.createdAt, locale, true)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
