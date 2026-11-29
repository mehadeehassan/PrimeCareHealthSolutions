'use client';

import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { ResourceForm } from '@/components/admin/ResourceForm';
import { useAuth } from '@/components/auth-provider';
import { PaginationBar } from '@/components/shared/PaginationBar';
import { EmptyState } from '@/components/shared/States';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Link } from '@/i18n/navigation';
import type { ResourceConfig } from '@/lib/admin-resources';
import { adminGet, adminSend, errorMessage, queryString } from '@/lib/api';
import { formatDate, pickLocalized } from '@/lib/localized';
import { hasPermission } from '@/lib/permissions';
import type {
  Department,
  Locale,
  LocalizedText,
  Pagination,
  TestCategory,
  TestDataQuality,
} from '@/lib/types';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Archive,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCheck,
  ExternalLink,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';

interface ListItem {
  id: string;
  [key: string]: unknown;
}

interface ListResponse {
  items: ListItem[];
  pagination: Pagination;
}

function getNestedValue(item: ListItem, path: string): unknown {
  return path.split('.').reduce<unknown>((current, key) => {
    if (!current || typeof current !== 'object' || Array.isArray(current)) return undefined;
    return (current as Record<string, unknown>)[key];
  }, item);
}

export function ResourceList({ resource }: { resource: ResourceConfig }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const queryClient = useQueryClient();
  const { permissions } = useAuth();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [extra, setExtra] = useState<Record<string, string>>({});
  const [completeness, setCompleteness] = useState('');
  const [reviewStatus, setReviewStatus] = useState('');
  const [availability, setAvailability] = useState('');
  const [sort, setSort] = useState('displayOrder-asc');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ListItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ListItem | null>(null);
  const [pendingActions, setPendingActions] = useState<Record<string, boolean>>({});
  const [reordering, setReordering] = useState(false);
  const [draggedItemId, setDraggedItemId] = useState('');

  const can = (permission: string) => hasPermission(permissions, permission);

  const queryKey = [
    resource.key,
    page,
    appliedSearch,
    status,
    extra,
    completeness,
    reviewStatus,
    availability,
    sort,
  ];
  const { data, isLoading, isError } = useQuery({
    queryKey,
    queryFn: async (): Promise<ListResponse> => {
      const [sortBy, sortDirection] = sort.split('-');
      const params: Record<string, string | number | undefined> = {
        page,
        limit: 10,
        search: appliedSearch || undefined,
        status: status || undefined,
        sortBy,
        sortDirection,
        ...extra,
      };
      if (resource.key === 'tests') {
        params.completeness = completeness || undefined;
        params.reviewStatus = reviewStatus || undefined;
        params.availability = availability || undefined;
      }
      if (resource.key === 'testimonials') delete params.status;
      const response = await adminGet<ListItem[]>(`${resource.endpoint}${queryString(params)}`);
      return {
        items: response.data ?? [],
        pagination: response.pagination ?? { page, limit: 10, total: 0, totalPages: 1 },
      };
    },
  });

  const { data: departments } = useQuery({
    queryKey: ['admin', 'departments', 'options'],
    queryFn: () =>
      adminGet<Department[]>('/api/v1/admin/departments?limit=100').then((r) => r.data ?? []),
    enabled: resource.extraFilters?.some((f) => f.optionsSource === 'departments') ?? false,
  });
  const { data: testCategories } = useQuery({
    queryKey: ['admin', 'testCategories', 'options'],
    queryFn: () =>
      adminGet<TestCategory[]>('/api/v1/admin/test-categories?limit=100').then((r) => r.data ?? []),
    enabled: resource.extraFilters?.some((f) => f.optionsSource === 'testCategories') ?? false,
  });

  const items = data?.items ?? [];
  const pagination = data?.pagination ?? { page: 1, limit: 10, total: 0, totalPages: 1 };
  const statusField = resource.statusField;
  const featuredField = resource.featuredField;
  const visibilityField = resource.visibilityField;

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: [resource.key] });
  }

  function updateCachedItem(itemId: string, changes: Partial<ListItem>) {
    queryClient.setQueriesData<ListResponse>(
      {
        predicate: (query) => query.queryKey[0] === resource.key,
      },
      (current) =>
        current
          ? {
              ...current,
              items: current.items.map((entry) =>
                entry.id === itemId ? { ...entry, ...changes } : entry,
              ),
            }
          : current,
    );
  }

  async function setResourceStatus(item: ListItem, nextStatus: string) {
    const path = `${resource.endpoint}/${item.id}${resource.statusPath ?? '/status'}`;
    const key = `${item.id}:status`;
    const field = statusField ?? 'status';
    const previousStatus = item[field];
    setPendingActions((current) => ({ ...current, [key]: true }));
    updateCachedItem(item.id, { [field]: nextStatus });
    try {
      const result = await adminSend<ListItem>(path, 'PATCH', { status: nextStatus });
      updateCachedItem(item.id, { ...result.data, [field]: result.data?.[field] ?? nextStatus });
      toast.success(t('admin.form.statusSuccess'));
      refresh();
    } catch (error) {
      updateCachedItem(item.id, { [field]: previousStatus });
      toast.error(errorMessage(error));
    } finally {
      setPendingActions((current) => ({ ...current, [key]: false }));
    }
  }

  async function setFeatured(item: ListItem, featured: boolean) {
    const key = `${item.id}:featured`;
    const field = featuredField ?? 'featured';
    const previousValue = item[field];
    setPendingActions((current) => ({ ...current, [key]: true }));
    updateCachedItem(item.id, { [field]: featured });
    try {
      const result = await adminSend<ListItem>(
        `${resource.endpoint}/${item.id}/featured`,
        'PATCH',
        { featured },
      );
      updateCachedItem(item.id, { ...result.data, [field]: result.data?.[field] ?? featured });
      toast.success(t('admin.form.statusSuccess'));
      refresh();
    } catch (error) {
      updateCachedItem(item.id, { [field]: previousValue });
      toast.error(errorMessage(error));
    } finally {
      setPendingActions((current) => ({ ...current, [key]: false }));
    }
  }

  async function setVisibility(item: ListItem, isVisible: boolean) {
    const key = `${item.id}:visibility`;
    const field = visibilityField ?? 'isVisible';
    const previousValue = item[field];
    setPendingActions((current) => ({ ...current, [key]: true }));
    updateCachedItem(item.id, { [field]: isVisible });
    try {
      const result = await adminSend<ListItem>(
        `${resource.endpoint}/${item.id}/visibility`,
        'PATCH',
        { isVisible },
      );
      updateCachedItem(item.id, { ...result.data, [field]: result.data?.[field] ?? isVisible });
      toast.success(t('admin.form.statusSuccess'));
      refresh();
    } catch (error) {
      updateCachedItem(item.id, { [field]: previousValue });
      toast.error(errorMessage(error));
    } finally {
      setPendingActions((current) => ({ ...current, [key]: false }));
    }
  }

  async function markTestReviewed(item: ListItem) {
    const key = `${item.id}:review`;
    setPendingActions((current) => ({ ...current, [key]: true }));
    try {
      await adminSend(`${resource.endpoint}/${item.id}/review`, 'PATCH', {
        reviewStatus: 'reviewed',
      });
      toast.success(t('admin.testQuality.reviewSuccess'));
      refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPendingActions((current) => ({ ...current, [key]: false }));
    }
  }

  async function handleDelete(): Promise<boolean> {
    if (!deleteTarget) return false;
    try {
      await adminSend(`${resource.endpoint}/${deleteTarget.id}`, 'DELETE');
      toast.success(t('admin.form.deleteSuccess'));
      refresh();
      setDeleteTarget(null);
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    }
  }

  async function moveItem(index: number, offset: -1 | 1, targetPosition?: number) {
    const scope: Record<string, string> = {};
    if (resource.key === 'categories' && extra.department) scope.department = extra.department;
    if (resource.key === 'tests' && extra.department) scope.department = extra.department;
    if (resource.key === 'tests' && extra.category) scope.category = extra.category;
    setReordering(true);
    try {
      const first = await adminGet<ListItem[]>(
        `${resource.endpoint}${queryString({ page: 1, limit: 100, sortBy: 'displayOrder', sortDirection: 'asc', ...scope })}`,
      );
      const ordered = [...(first.data ?? [])];
      const pages = first.pagination?.totalPages ?? 1;
      for (let nextPage = 2; nextPage <= pages; nextPage += 1) {
        const response = await adminGet<ListItem[]>(
          `${resource.endpoint}${queryString({ page: nextPage, limit: 100, sortBy: 'displayOrder', sortDirection: 'asc', ...scope })}`,
        );
        ordered.push(...(response.data ?? []));
      }
      const current = ordered.findIndex((item) => item.id === items[index]?.id);
      const target = targetPosition ?? current + offset;
      if (current < 0 || target < 0 || target >= ordered.length) return;
      const [moving] = ordered.splice(current, 1);
      ordered.splice(target, 0, moving);
      const body: Record<string, unknown> = { ids: ordered.map((item) => item.id) };
      if (scope.department) body.departmentId = scope.department;
      if (scope.category) body.categoryId = scope.category;
      await adminSend(`${resource.endpoint}/reorder`, 'PATCH', body);
      toast.success(t('admin.form.saveSuccess'));
      refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setReordering(false);
    }
  }

  function renderCell(item: ListItem, columnName: string, type?: string): ReactNode {
    const value = getNestedValue(item, columnName);
    if (type === 'qualityCompleteness' || type === 'qualityReview') {
      const quality = item.dataQuality as TestDataQuality | undefined;
      const status = type === 'qualityCompleteness' ? quality?.completeness : quality?.reviewStatus;
      if (!status) return '—';
      const labelKey =
        type === 'qualityCompleteness'
          ? `admin.testQuality.completeness.${status}`
          : `admin.testQuality.reviewStatus.${status}`;
      return <StatusBadge status={status} label={t(labelKey)} />;
    }
    if (type === 'qualityIssues') {
      const quality = item.dataQuality as TestDataQuality | undefined;
      if (!quality) return '—';
      const missingLabels = quality.missingFields.map((field) =>
        t(`admin.testQuality.fields.${field}`),
      );
      return (
        <div className="max-w-64 space-y-1 text-xs leading-4">
          {missingLabels.length > 0 ? (
            <p className="text-muted-foreground">
              {t('admin.testQuality.missingFieldsShort', {
                fields: missingLabels.join(', '),
              })}
            </p>
          ) : (
            <p className="text-teal-deep">{t('admin.testQuality.noMissingFields')}</p>
          )}
          {quality.reviewStatus === 'needs_review' && quality.relationshipIssues.length === 0 ? (
            <p className="text-warning">
              {quality.reviewReason || t('admin.testQuality.reviewRequired')}
            </p>
          ) : null}
          {quality.relationshipIssues.map((issue) => (
            <p key={issue} className="flex items-start gap-1 text-warning">
              <AlertTriangle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
              {t(`admin.testQuality.relationshipIssues.${issue}`)}
            </p>
          ))}
        </div>
      );
    }

    if (value === undefined || value === null || value === '') return '—';
    switch (type) {
      case 'localizedList':
        return Array.isArray(value)
          ? value
              .map((entry) =>
                entry && typeof entry === 'object' && 'name' in entry
                  ? pickLocalized((entry as { name: LocalizedText }).name, locale)
                  : '',
              )
              .filter(Boolean)
              .join(', ')
          : '—';
      case 'localized':
        return pickLocalized(value as LocalizedText | string, locale, '—');
      case 'status':
        return String(value);
      case 'boolean':
        return value === true ? t('common.yes') : t('common.no');
      case 'date':
        return formatDate(String(value), locale);
      case 'number':
        return String(value);
      case 'availability':
        return (
          <StatusBadge
            status={value === false ? 'inactive' : 'active'}
            label={t(value === false ? 'admin.status.inactive' : 'admin.status.active')}
          />
        );
      default:
        if (value && typeof value === 'object' && !Array.isArray(value)) {
          const obj = value as Record<string, unknown>;
          if (obj.name) return pickLocalized(obj.name as LocalizedText, locale, '—');
          if (obj.title) return pickLocalized(obj.title as LocalizedText, locale, '—');
          if (typeof obj.url === 'string') return obj.url;
          return '—';
        }
        return String(value);
    }
  }

  const hasStatus = Boolean(resource.statusField && resource.statusOptions?.length);
  const singular = t(resource.singularKey);
  const editingQuality = editing?.dataQuality as TestDataQuality | undefined;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setAppliedSearch(search);
          }}
          className="flex min-w-0 flex-1 flex-wrap items-center gap-2"
        >
          <div className="relative min-w-[min(100%,15rem)] max-w-xs flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              name={`${resource.key}-search`}
              autoComplete="off"
              aria-label={t(resource.searchPlaceholderKey)}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(resource.searchPlaceholderKey)}
              className="pl-9"
            />
          </div>
          <Button type="submit" variant="outline" size="sm">
            {t('admin.actions.search')}
          </Button>
        </form>
        {can(resource.createPermission) ? (
          <Button
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="size-4" /> {t('admin.actions.addNew')}
          </Button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border/80 bg-white p-3 shadow-sm">
        {resource.sorting?.length ? (
          <select
            name={`${resource.key}-sort`}
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-xl border border-input bg-white px-3 text-sm"
            aria-label={t('common.sortBy')}
          >
            {resource.sorting.map((option) => (
              <option key={option} value={option}>
                {t(`admin.sort.${option}`)}
              </option>
            ))}
          </select>
        ) : null}
        {hasStatus ? (
          <select
            name={`${resource.key}-status`}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-xl border border-input bg-white px-3 text-sm transition-colors focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/10"
            aria-label={t('common.status')}
          >
            <option value="">{t('common.all')}</option>
            {resource.statusOptions!.map((s) => (
              <option key={s} value={s}>
                {t(`admin.status.${s}`)}
              </option>
            ))}
          </select>
        ) : null}
        {(resource.extraFilters ?? []).map((filter) => {
          const departmentFilterName = (resource.extraFilters ?? []).find(
            (f) => f.optionsSource === 'departments',
          )?.name;
          const selectedDepartment = departmentFilterName
            ? (extra[departmentFilterName] ?? '')
            : '';
          const options =
            filter.optionsSource === 'departments'
              ? (departments ?? []).map((d) => ({
                  value: d.id,
                  label: pickLocalized(d.name, locale),
                }))
              : (testCategories ?? [])
                  .filter((c) => {
                    // When a Department is selected, only its Categories are available.
                    if (!selectedDepartment) return true;
                    const value = c.departmentId;
                    const id = typeof value === 'string' ? value : value?.id;
                    return id === selectedDepartment;
                  })
                  .map((c) => ({ value: c.id, label: pickLocalized(c.name, locale) }));
          return (
            <select
              key={filter.name}
              value={extra[filter.name] ?? ''}
              onChange={(e) => {
                const nextValue = e.target.value;
                setExtra((prev) => {
                  const next = { ...prev, [filter.name]: nextValue };
                  // Changing Department clears any Category selection that no longer applies.
                  if (filter.optionsSource === 'departments') {
                    for (const f of resource.extraFilters ?? []) {
                      if (f.optionsSource === 'testCategories') next[f.name] = '';
                    }
                  }
                  return next;
                });
                setPage(1);
              }}
              name={`filter-${filter.name}`}
              className="h-10 rounded-xl border border-input bg-white px-3 text-sm transition-colors focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/10"
              aria-label={t(filter.labelKey)}
            >
              <option value="">{t(filter.labelKey)}</option>
              {options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          );
        })}
        {resource.key === 'tests' ? (
          <>
            <select
              name="test-completeness"
              value={completeness}
              onChange={(event) => {
                setCompleteness(event.target.value);
                setPage(1);
              }}
              className="h-10 rounded-xl border border-input bg-white px-3 text-sm transition-colors focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/10"
              aria-label={t('admin.testQuality.completenessLabel')}
            >
              <option value="">{t('admin.testQuality.filters.allCompleteness')}</option>
              <option value="complete">{t('admin.testQuality.completeness.complete')}</option>
              <option value="incomplete">{t('admin.testQuality.completeness.incomplete')}</option>
            </select>
            <select
              name="test-review-status"
              value={reviewStatus}
              onChange={(event) => {
                setReviewStatus(event.target.value);
                setPage(1);
              }}
              className="h-10 rounded-xl border border-input bg-white px-3 text-sm transition-colors focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/10"
              aria-label={t('admin.testQuality.reviewLabel')}
            >
              <option value="">{t('admin.testQuality.filters.allReviewStatuses')}</option>
              <option value="needs_review">
                {t('admin.testQuality.reviewStatus.needs_review')}
              </option>
              <option value="not_reviewed">
                {t('admin.testQuality.reviewStatus.not_reviewed')}
              </option>
              <option value="reviewed">{t('admin.testQuality.reviewStatus.reviewed')}</option>
            </select>
            <select
              name="test-availability"
              value={availability}
              onChange={(event) => {
                setAvailability(event.target.value);
                setPage(1);
              }}
              className="h-10 rounded-xl border border-input bg-white px-3 text-sm transition-colors focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/10"
              aria-label={t('admin.fields.availability')}
            >
              <option value="">{t('admin.testQuality.filters.allAvailability')}</option>
              <option value="true">{t('admin.status.active')}</option>
              <option value="false">{t('admin.status.inactive')}</option>
            </select>
          </>
        ) : null}
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              {resource.columns.map((column) => (
                <TableHead
                  key={column.name}
                  className={column.hideOnMobile ? 'hidden md:table-cell' : ''}
                >
                  {t(column.labelKey)}
                </TableHead>
              ))}
              <TableHead className="text-right">{t('common.actions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={resource.columns.length + 1}>
                    <Skeleton className="h-6 w-full" />
                  </TableCell>
                </TableRow>
              ))
            ) : isError ? (
              <TableRow>
                <TableCell
                  colSpan={resource.columns.length + 1}
                  className="text-center text-destructive"
                >
                  {t('admin.errors.server')}
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={resource.columns.length + 1} className="p-6">
                  <EmptyState title={t(resource.emptyKey)} />
                </TableCell>
              </TableRow>
            ) : (
              items.map((item, index) => (
                <TableRow
                  key={item.id}
                  draggable={
                    !reordering &&
                    sort === 'displayOrder-asc' &&
                    ['departments', 'categories', 'tests'].includes(resource.key)
                  }
                  onDragStart={() => setDraggedItemId(item.id)}
                  onDragOver={(event) => {
                    if (draggedItemId) event.preventDefault();
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    const sourceIndex = items.findIndex((entry) => entry.id === draggedItemId);
                    const globalTarget = (page - 1) * 10 + index;
                    if (sourceIndex >= 0 && draggedItemId !== item.id)
                      void moveItem(sourceIndex, 1, globalTarget);
                    setDraggedItemId('');
                  }}
                  onDragEnd={() => setDraggedItemId('')}
                  className={draggedItemId === item.id ? 'opacity-50' : 'cursor-grab'}
                >
                  {resource.columns.map((column) => (
                    <TableCell
                      key={column.name}
                      className={`${column.hideOnMobile ? 'hidden md:table-cell' : ''} ${column.type === 'number' ? 'tabular-nums' : ''}`}
                    >
                      {column.type === 'status' ? (
                        <StatusBadge
                          status={String(item[column.name] ?? '')}
                          label={t(`admin.status.${String(item[column.name])}`)}
                        />
                      ) : (
                        renderCell(item, column.name, column.type)
                      )}
                    </TableCell>
                  ))}
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {resource.key === 'tests' && typeof item.slug === 'string' ? (
                        <Button
                          asChild
                          variant="ghost"
                          size="icon"
                          title={t('admin.actions.preview')}
                          aria-label={t('admin.actions.preview')}
                        >
                          <Link href={`/tests/${item.slug}`} target="_blank" rel="noreferrer">
                            <ExternalLink className="size-4" aria-hidden="true" />
                          </Link>
                        </Button>
                      ) : null}
                      {can(resource.updatePermission) &&
                      ['departments', 'categories', 'tests'].includes(resource.key) ? (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            title={t('admin.actions.moveUp')}
                            aria-label={t('admin.actions.moveUp')}
                            disabled={
                              reordering ||
                              sort !== 'displayOrder-asc' ||
                              (page === 1 && index === 0)
                            }
                            onClick={() => void moveItem(index, -1)}
                          >
                            <ArrowUp className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title={t('admin.actions.moveDown')}
                            aria-label={t('admin.actions.moveDown')}
                            disabled={
                              reordering ||
                              sort !== 'displayOrder-asc' ||
                              (page === pagination.totalPages && index === items.length - 1)
                            }
                            onClick={() => void moveItem(index, 1)}
                          >
                            <ArrowDown className="size-4" aria-hidden="true" />
                          </Button>
                        </>
                      ) : null}
                      {statusField &&
                      hasStatus &&
                      can(resource.publishPermission ?? resource.updatePermission) ? (
                        <>
                          {item[statusField] !== 'published' &&
                          resource.statusOptions?.includes('published') ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              title={t('admin.actions.publish')}
                              aria-label={t('admin.actions.publish')}
                              disabled={pendingActions[`${item.id}:status`]}
                              onClick={() => setResourceStatus(item, 'published')}
                            >
                              <Eye className="size-4 text-primary" aria-hidden="true" />
                            </Button>
                          ) : null}
                          {item[statusField] === 'published' ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              title={t('admin.actions.unpublish')}
                              aria-label={t('admin.actions.unpublish')}
                              disabled={pendingActions[`${item.id}:status`]}
                              onClick={() => setResourceStatus(item, 'draft')}
                            >
                              <EyeOff className="size-4 text-muted-foreground" aria-hidden="true" />
                            </Button>
                          ) : null}
                          {resource.statusOptions?.includes('archived') &&
                          item[statusField] !== 'archived' ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              title={t('admin.actions.archive')}
                              aria-label={t('admin.actions.archive')}
                              disabled={pendingActions[`${item.id}:status`]}
                              onClick={() => setResourceStatus(item, 'archived')}
                            >
                              <Archive
                                className="size-4 text-muted-foreground"
                                aria-hidden="true"
                              />
                            </Button>
                          ) : null}
                          {resource.statusOptions?.includes('active') &&
                          resource.statusOptions?.includes('inactive') ? (
                            item[statusField] === 'active' ? (
                              <Button
                                variant="ghost"
                                size="icon"
                                title={t('admin.actions.deactivate')}
                                aria-label={t('admin.actions.deactivate')}
                                disabled={pendingActions[`${item.id}:status`]}
                                onClick={() => setResourceStatus(item, 'inactive')}
                              >
                                <X className="size-4 text-muted-foreground" aria-hidden="true" />
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="icon"
                                title={t('admin.actions.activate')}
                                aria-label={t('admin.actions.activate')}
                                disabled={pendingActions[`${item.id}:status`]}
                                onClick={() => setResourceStatus(item, 'active')}
                              >
                                <Check className="size-4 text-primary" aria-hidden="true" />
                              </Button>
                            )
                          ) : null}
                        </>
                      ) : null}
                      {featuredField && can(resource.updatePermission) ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          title={
                            item[featuredField]
                              ? t('admin.actions.unfeature')
                              : t('admin.actions.feature')
                          }
                          aria-label={
                            item[featuredField]
                              ? t('admin.actions.unfeature')
                              : t('admin.actions.feature')
                          }
                          disabled={pendingActions[`${item.id}:featured`]}
                          onClick={() => setFeatured(item, !item[featuredField])}
                        >
                          <Star
                            className={`size-4 ${item[featuredField] ? 'fill-primary text-primary' : 'text-muted-foreground'}`}
                            aria-hidden="true"
                          />
                        </Button>
                      ) : null}
                      {visibilityField && can(resource.updatePermission) ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          title={
                            item[visibilityField]
                              ? t('admin.actions.hide')
                              : t('admin.actions.show')
                          }
                          aria-label={
                            item[visibilityField]
                              ? t('admin.actions.hide')
                              : t('admin.actions.show')
                          }
                          disabled={pendingActions[`${item.id}:visibility`]}
                          onClick={() => setVisibility(item, !item[visibilityField])}
                        >
                          {item[visibilityField] ? (
                            <Eye className="size-4" aria-hidden="true" />
                          ) : (
                            <EyeOff className="size-4 text-muted-foreground" aria-hidden="true" />
                          )}
                        </Button>
                      ) : null}
                      {resource.key === 'tests' && can(resource.updatePermission)
                        ? (() => {
                            const quality = item.dataQuality as TestDataQuality | undefined;
                            if (!quality || quality.reviewStatus === 'reviewed') return null;
                            return (
                              <Button
                                variant="ghost"
                                size="icon"
                                title={t(
                                  quality.relationshipIssues.length
                                    ? 'admin.testQuality.fixRelationshipsFirst'
                                    : 'admin.testQuality.markReviewed',
                                )}
                                aria-label={t(
                                  quality.relationshipIssues.length
                                    ? 'admin.testQuality.fixRelationshipsFirst'
                                    : 'admin.testQuality.markReviewed',
                                )}
                                disabled={
                                  pendingActions[`${item.id}:review`] ||
                                  quality.relationshipIssues.length > 0
                                }
                                onClick={() => void markTestReviewed(item)}
                              >
                                <CheckCheck className="size-4 text-primary" aria-hidden="true" />
                              </Button>
                            );
                          })()
                        : null}
                      {can(resource.updatePermission) ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          title={t('common.edit')}
                          aria-label={t('common.edit')}
                          onClick={() => {
                            setEditing(item);
                            setDialogOpen(true);
                          }}
                        >
                          <Pencil className="size-4" aria-hidden="true" />
                        </Button>
                      ) : null}
                      {can(resource.deletePermission) ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          title={t('common.delete')}
                          aria-label={t('common.delete')}
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash2 className="size-4 text-destructive" aria-hidden="true" />
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <PaginationBar
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={setPage}
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl border-border/80 p-6 shadow-2xl sm:max-w-3xl sm:p-7">
          <DialogHeader>
            <DialogTitle>
              {t(editing ? 'admin.form.editTitle' : 'admin.form.createTitle', {
                resource: singular,
              })}
            </DialogTitle>
            <DialogDescription>
              {t(editing ? 'admin.form.editDescription' : 'admin.form.createDescription')}
            </DialogDescription>
          </DialogHeader>
          {resource.key === 'tests' && editingQuality ? (
            <div
              role="status"
              className="space-y-2 rounded-xl border border-border bg-muted/30 p-4 text-sm"
            >
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  status={editingQuality.completeness}
                  label={t(`admin.testQuality.completeness.${editingQuality.completeness}`)}
                />
                <StatusBadge
                  status={editingQuality.reviewStatus}
                  label={t(`admin.testQuality.reviewStatus.${editingQuality.reviewStatus}`)}
                />
              </div>
              {editingQuality.missingFields.length > 0 ? (
                <p className="text-muted-foreground">
                  {t('admin.testQuality.missingFieldsShort', {
                    fields: editingQuality.missingFields
                      .map((field) => t(`admin.testQuality.fields.${field}`))
                      .join(', '),
                  })}
                </p>
              ) : null}
            </div>
          ) : null}
          {resource.key === 'tests' && editingQuality?.relationshipIssues.length ? (
            <div
              role="alert"
              className="rounded-xl border border-warning/30 bg-warning-soft p-4 text-sm text-warning"
            >
              <p className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                {t('admin.testQuality.relationshipWarning')}
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-6">
                {editingQuality.relationshipIssues.map((issue) => (
                  <li key={issue}>{t(`admin.testQuality.relationshipIssues.${issue}`)}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {resource.key === 'tests' &&
          editingQuality?.reviewStatus === 'needs_review' &&
          editingQuality.relationshipIssues.length === 0 ? (
            <div
              role="status"
              className="rounded-xl border border-warning/30 bg-warning-soft p-4 text-sm text-warning"
            >
              {editingQuality.reviewReason || t('admin.testQuality.reviewRequired')}
            </div>
          ) : null}
          <ResourceForm
            resource={resource}
            initialValues={editing as Record<string, unknown> | null}
            onSaved={() => {
              setDialogOpen(false);
              refresh();
            }}
            onCancel={() => setDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={t(resource.deleteTitleKey)}
        description={t(resource.deleteDescriptionKey)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
