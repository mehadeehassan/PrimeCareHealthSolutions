'use client';

import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { useAuth } from '@/components/auth-provider';
import { PaginationBar } from '@/components/shared/PaginationBar';
import { StarRating } from '@/components/shared/StarRating';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { ApiError, adminGet, adminSend, queryString } from '@/lib/api';
import { dateInputBoundaryIso, formatDate, pickLocalized } from '@/lib/localized';
import { hasPermission } from '@/lib/permissions';
import type {
  ApiResponse,
  Locale,
  Pagination,
  Testimonial,
  TestimonialStats,
  TestimonialStatus,
} from '@/lib/types';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays,
  Check,
  CircleAlert,
  Clock3,
  Eye,
  EyeOff,
  FileText,
  LoaderCircle,
  MessageSquareText,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { toast } from 'sonner';

type Result = { items: Testimonial[]; pagination: Pagination };
type StatKey = 'total' | 'pending' | 'approved' | 'published' | 'rejected';
type ConfirmActionType = 'publish' | 'unpublish' | 'pending' | 'delete';
type ConfirmAction = { type: ConfirmActionType; target: Testimonial };

function IconButton({
  label,
  onClick,
  children,
  destructive = false,
  disabled = false,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  destructive?: boolean;
  disabled?: boolean;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={
        destructive
          ? 'text-destructive hover:bg-destructive/10 hover:text-destructive'
          : undefined
      }
    >
      {children}
    </Button>
  );
}

function EmptyReviews({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-xl bg-mint text-teal-mid">
        <MessageSquareText aria-hidden="true" className="size-5" />
      </span>
      <p className="mt-4 text-sm font-semibold text-ink">{title}</p>
      <p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function TestimonialsManager() {
  const t = useTranslations('admin.testimonialManager');
  const tCommon = useTranslations('common');
  const tForm = useTranslations('admin.form');
  const tFields = useTranslations('admin.fields');
  const tActions = useTranslations('admin.actions');
  const tResource = useTranslations('admin.resources.testimonials');
  const locale = useLocale() as Locale;
  const { permissions } = useAuth();
  const queryClient = useQueryClient();
  const canCreate = hasPermission(permissions, 'testimonials.create');
  const canUpdate = hasPermission(permissions, 'testimonials.update');
  const canDelete = hasPermission(permissions, 'testimonials.delete');

  const [page, setPage] = useState(1);
  const [searchDraft, setSearchDraft] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [publication, setPublication] = useState('');
  const [rating, setRating] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const [selected, setSelected] = useState<Testimonial | null>(null);
  const [notes, setNotes] = useState('');
  const [notesDirty, setNotesDirty] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editEn, setEditEn] = useState('');
  const [editBn, setEditBn] = useState('');
  const [editRating, setEditRating] = useState(5);
  const [editError, setEditError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createRating, setCreateRating] = useState(5);
  const [createEn, setCreateEn] = useState('');
  const [createBn, setCreateBn] = useState('');
  const [createConsent, setCreateConsent] = useState(false);
  const [createError, setCreateError] = useState('');

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const busyRef = useRef(false);
  const [rejectTarget, setRejectTarget] = useState<Testimonial | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);

  const statsQuery = useQuery({
    queryKey: ['admin', 'testimonials', 'stats'],
    queryFn: async () => (await adminGet<TestimonialStats>('/api/v1/admin/testimonials/stats')).data,
    staleTime: 30_000,
  });

  const listQuery = useQuery({
    queryKey: [
      'admin',
      'testimonials',
      'list',
      page,
      search,
      status,
      publication,
      rating,
      from,
      to,
    ],
    queryFn: async () => {
      const response = await adminGet<Testimonial[]>(
        `/api/v1/admin/testimonials${queryString({
          page,
          limit: 10,
          search: search || undefined,
          status: status || undefined,
          isVisible:
            publication === 'published'
              ? true
              : publication === 'unpublished'
                ? false
                : undefined,
          rating: rating || undefined,
          from: from ? dateInputBoundaryIso(from) : undefined,
          to: to ? dateInputBoundaryIso(to, true) : undefined,
        })}`,
      );
      return {
        items: response.data ?? [],
        pagination: response.pagination ?? { page, limit: 10, total: 0, totalPages: 1 },
      } as Result;
    },
    placeholderData: (previous) => previous,
  });

  const items = listQuery.data?.items ?? [];
  const pagination = listQuery.data?.pagination ?? {
    page,
    limit: 10,
    total: 0,
    totalPages: 1,
  };
  const hasFilters = Boolean(search || status || publication || rating || from || to);

  const statusLabel = (value: TestimonialStatus | undefined) =>
    value === 'approved'
      ? t('status.approved')
      : value === 'rejected'
        ? t('status.rejected')
        : t('status.pending');
  const publicationLabel = (visible: boolean) =>
    visible ? t('publication.published') : t('publication.unpublished');
  const sourceLabel = (source: Testimonial['source']) =>
    source === 'patient' ? t('table.sourcePatient') : t('table.sourceAdmin');

  function resetFilters() {
    setSearchDraft('');
    setSearch('');
    setStatus('');
    setPublication('');
    setRating('');
    setFrom('');
    setTo('');
    setPage(1);
  }

  function selectStat(nextStatus: string, nextPublication: string) {
    setSearchDraft('');
    setSearch('');
    setRating('');
    setFrom('');
    setTo('');
    setStatus(nextStatus);
    setPublication(nextPublication);
    setPage(1);
  }

  function localizedError(error: unknown): string {
    const status = error instanceof ApiError ? error.status : 0;
    // Keep the backend's specific conflict reason visible. Moderation conflicts
    // can mean missing publication consent, not only an outdated status.
    if (status === 409 && error instanceof ApiError) return error.message;
    if (status === 400) return t('errors.invalidAction');
    return t('errors.actionFailed');
  }

  function openCreate() {
    setCreateName('');
    setCreateRating(5);
    setCreateEn('');
    setCreateBn('');
    setCreateConsent(false);
    setCreateError('');
    setCreateOpen(true);
  }

  async function submitCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyRef.current) return;
    const name = createName.trim();
    const en = createEn.trim();
    const bn = createBn.trim();
    if (name.length < 2 || name.length > 120) {
      setCreateError(t('errors.nameInvalid'));
      return;
    }
    if (!Number.isInteger(createRating) || createRating < 1 || createRating > 5) {
      setCreateError(t('errors.ratingInvalid'));
      return;
    }
    if (!en) {
      setCreateError(tForm('validationError'));
      return;
    }
    if (!createConsent) {
      setCreateError(t('details.consentMissing'));
      return;
    }
    setCreateError('');
    busyRef.current = true;
    setBusyAction('create');
    try {
      await adminSend<Testimonial>('/api/v1/admin/testimonials', 'POST', {
        name,
        rating: createRating,
        message: { en, bn },
        publicationConsent: true,
      });
      toast.success(tForm('createSuccess'));
      await queryClient.invalidateQueries({ queryKey: ['admin', 'testimonials'] });
      setCreateOpen(false);
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 0;
      const message =
        status === 400 ? tForm('validationError') : localizedError(error);
      setCreateError(message);
      toast.error(message);
    } finally {
      busyRef.current = false;
      setBusyAction(null);
    }
  }

  function openDetails(item: Testimonial) {
    setSelected(item);
    setNotes(item.moderationNotes || '');
    setNotesDirty(false);
    setEditing(false);
    setEditError('');
  }

  function closeDetails() {
    setSelected(null);
    setNotes('');
    setNotesDirty(false);
    setEditing(false);
    setEditError('');
  }

  async function runAction(
    key: string,
    request: () => Promise<ApiResponse<Testimonial | null>>,
    success: string,
  ): Promise<boolean> {
    if (busyRef.current) return false;
    busyRef.current = true;
    setBusyAction(key);
    try {
      const response = await request();
      toast.success(success);
      await queryClient.invalidateQueries({ queryKey: ['admin', 'testimonials'] });
      const updated = response.data;
      if (updated && selected?.id === updated.id) {
        setSelected(updated);
        setNotes((current) => (notesDirty ? current : updated.moderationNotes || ''));
      }
      return true;
    } catch (error) {
      // Moderation can fail when this record changed after the list was loaded
      // (for example, another admin already approved it). Refresh the list and
      // stats so we stop offering actions for the stale status.
      await queryClient.invalidateQueries({ queryKey: ['admin', 'testimonials'] });
      if (selected) {
        const refreshed = queryClient
          .getQueriesData<Result>({ queryKey: ['admin', 'testimonials', 'list'] })
          .flatMap(([, data]) => data?.items ?? [])
          .find((item) => item.id === selected.id);
        if (refreshed) {
          setSelected(refreshed);
          setNotes((current) => (notesDirty ? current : refreshed.moderationNotes || ''));
        }
      }
      toast.error(localizedError(error));
      return false;
    } finally {
      busyRef.current = false;
      setBusyAction(null);
    }
  }

  async function approve(item: Testimonial) {
    await runAction(
      'approve',
      () =>
        adminSend<Testimonial>(`/api/v1/admin/testimonials/${item.id}/moderation`, 'PATCH', {
          status: 'approved',
        }),
      t('toasts.approved'),
    );
  }

  function openReject(item: Testimonial) {
    setRejectTarget(item);
    setRejectReason('');
    setRejectError('');
  }

  async function submitReject() {
    if (!rejectTarget) return;
    const reason = rejectReason.trim();
    if (reason.length < 2) {
      setRejectError(t('errors.reasonRequired'));
      return;
    }
    const ok = await runAction(
      'reject',
      () =>
        adminSend<Testimonial>(
          `/api/v1/admin/testimonials/${rejectTarget.id}/moderation`,
          'PATCH',
          { status: 'rejected', rejectionReason: reason },
        ),
      t('toasts.rejected'),
    );
    if (ok) setRejectTarget(null);
  }

  async function saveNotes() {
    if (!selected || !notesDirty || busyAction) return;
    const ok = await runAction(
      'notes',
      () =>
        adminSend<Testimonial>(`/api/v1/admin/testimonials/${selected.id}/notes`, 'PATCH', {
          moderationNotes: notes,
        }),
      t('toasts.notesSaved'),
    );
    if (ok) setNotesDirty(false);
  }

  function startEdit(item: Testimonial) {
    setEditName(item.name);
    setEditEn(item.message?.en || '');
    setEditBn(item.message?.bn || '');
    setEditRating(item.rating);
    setEditError('');
    setEditing(true);
  }

  async function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || busyAction) return;
    const name = editName.trim();
    const en = editEn.trim();
    const bn = editBn.trim();
    if (name.length < 2 || name.length > 120) {
      setEditError(t('errors.nameInvalid'));
      return;
    }
    if (!Number.isInteger(editRating) || editRating < 1 || editRating > 5) {
      setEditError(t('errors.ratingInvalid'));
      return;
    }
    if (!en && !bn) {
      setEditError(t('errors.messageRequired'));
      return;
    }
    const ok = await runAction(
      'edit',
      () =>
        adminSend<Testimonial>(`/api/v1/admin/testimonials/${selected.id}`, 'PATCH', {
          name,
          rating: editRating,
          message: { en, bn },
        }),
      t('toasts.saved'),
    );
    if (ok) setEditing(false);
  }

  async function runConfirm(): Promise<boolean> {
    if (!confirmAction) return false;
    const { type, target } = confirmAction;
    if (type === 'delete') {
      const ok = await runAction(
        'delete',
        () => adminSend<null>(`/api/v1/admin/testimonials/${target.id}`, 'DELETE'),
        t('toasts.deleted'),
      );
      if (ok && selected?.id === target.id) closeDetails();
      return ok;
    }
    if (type === 'pending') {
      return runAction(
        'pending',
        () =>
          adminSend<Testimonial>(`/api/v1/admin/testimonials/${target.id}/moderation`, 'PATCH', {
            status: 'pending',
          }),
        t('toasts.pending'),
      );
    }
    const visible = type === 'publish';
    return runAction(
      type,
      () =>
        adminSend<Testimonial>(`/api/v1/admin/testimonials/${target.id}/moderation`, 'PATCH', {
          isVisible: visible,
        }),
      visible ? t('toasts.published') : t('toasts.unpublished'),
    );
  }

  const statLabels: Record<StatKey, string> = {
    total: t('stats.total'),
    pending: t('stats.pending'),
    approved: t('stats.approved'),
    published: t('stats.published'),
    rejected: t('stats.rejected'),
  };
  const statCards: Array<{
    key: StatKey;
    icon: typeof MessageSquareText;
    tone: string;
    active: boolean;
    select: () => void;
  }> = [
    {
      key: 'total',
      icon: MessageSquareText,
      tone: 'bg-muted text-ink-soft',
      active: !status && !publication && !rating && !from && !to && !search,
      select: () => selectStat('', ''),
    },
    {
      key: 'pending',
      icon: Clock3,
      tone: 'bg-warning-soft text-warning',
      active: status === 'pending' && !publication,
      select: () => selectStat('pending', ''),
    },
    {
      key: 'approved',
      icon: ShieldCheck,
      tone: 'bg-success-soft text-teal-dark',
      active: status === 'approved' && !publication,
      select: () => selectStat('approved', ''),
    },
    {
      key: 'published',
      icon: Eye,
      tone: 'bg-info-soft text-info',
      active: status === 'approved' && publication === 'published',
      select: () => selectStat('approved', 'published'),
    },
    {
      key: 'rejected',
      icon: X,
      tone: 'bg-danger-soft text-danger',
      active: status === 'rejected' && !publication,
      select: () => selectStat('rejected', ''),
    },
  ];

  const confirmCopy =
    confirmAction?.type === 'publish'
      ? {
          title: t('dialogs.publishTitle'),
          description: t('dialogs.publishDescription'),
          confirmLabel: t('dialogs.publishConfirm'),
        }
      : confirmAction?.type === 'unpublish'
        ? {
            title: t('dialogs.unpublishTitle'),
            description: t('dialogs.unpublishDescription'),
            confirmLabel: t('dialogs.unpublishConfirm'),
          }
        : confirmAction?.type === 'pending'
          ? {
              title: t('dialogs.pendingTitle'),
              description: t('dialogs.pendingDescription'),
              confirmLabel: t('dialogs.pendingConfirm'),
            }
          : confirmAction?.type === 'delete'
            ? {
                title: t('dialogs.deleteTitle'),
                description: t('dialogs.deleteDescription'),
                confirmLabel: t('dialogs.deleteConfirm'),
              }
            : null;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-[11px] font-semibold tracking-[.14em] text-teal-mid uppercase">
            {t('eyebrow')}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">{t('title')}</h1>
          <p className="max-w-3xl text-sm text-muted-foreground">{t('description')}</p>
        </div>
        {canCreate ? (
          <Button type="button" className="min-h-10 shrink-0" onClick={openCreate}>
            <Plus aria-hidden="true" />
            {tActions('addNew')}
          </Button>
        ) : null}
      </header>

      <section aria-label={t('stats.label')}>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {statCards.map((card) => {
            const Icon = card.icon;
            const value = statsQuery.data?.[card.key];
            return (
              <button
                key={card.key}
                type="button"
                aria-pressed={card.active}
                onClick={card.select}
                className={`flex items-center gap-3 rounded-xl border bg-card p-3.5 text-left transition-colors duration-200 ${
                  card.active
                    ? 'border-teal-mid/40 ring-1 ring-teal-mid/20'
                    : 'border-border hover:border-line-strong'
                }`}
              >
                <span
                  className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${card.tone}`}
                >
                  <Icon aria-hidden="true" className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-medium text-muted-foreground">
                    {statLabels[card.key]}
                  </span>
                  <span className="mt-0.5 block text-xl font-semibold tabular-nums">
                    {statsQuery.isLoading ? (
                      <Skeleton className="h-6 w-9" />
                    ) : (
                      (value ?? '—')
                    )}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        {statsQuery.isError ? (
          <p className="mt-2 flex items-center gap-2 text-xs text-destructive">
            <CircleAlert aria-hidden="true" className="size-3.5" />
            {t('stats.error')}
            <button
              type="button"
              className="font-medium underline underline-offset-2"
              onClick={() => void statsQuery.refetch()}
            >
              {tCommon('retry')}
            </button>
          </p>
        ) : null}
      </section>

      <section className="rounded-xl border border-border bg-card p-3 sm:p-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-12">
          <form
            className="sm:col-span-2 xl:col-span-4"
            onSubmit={(event) => {
              event.preventDefault();
              setSearch(searchDraft.trim());
              setPage(1);
            }}
          >
            <label className="mb-1 block text-xs font-medium text-muted-foreground" htmlFor="review-search">
              {t('filters.search')}
            </label>
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  id="review-search"
                  value={searchDraft}
                  onChange={(event) => setSearchDraft(event.target.value)}
                  placeholder={t('filters.searchPlaceholder')}
                  className="h-9 pl-9"
                />
              </div>
              <Button type="submit" variant="outline" size="sm" className="h-9 shrink-0">
                {tCommon('search')}
              </Button>
            </div>
          </form>

          <div className="xl:col-span-2">
            <label className="mb-1 block text-xs font-medium text-muted-foreground" htmlFor="review-status">
              {t('filters.status')}
            </label>
            <select
              id="review-status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className="h-9 w-full rounded-xl border border-input bg-white px-3 text-sm shadow-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/35"
            >
              <option value="">{t('filters.allStatuses')}</option>
              <option value="pending">{t('status.pending')}</option>
              <option value="approved">{t('status.approved')}</option>
              <option value="rejected">{t('status.rejected')}</option>
            </select>
          </div>

          <div className="xl:col-span-2">
            <label
              className="mb-1 block text-xs font-medium text-muted-foreground"
              htmlFor="review-publication"
            >
              {t('filters.publication')}
            </label>
            <select
              id="review-publication"
              value={publication}
              onChange={(event) => {
                setPublication(event.target.value);
                setPage(1);
              }}
              className="h-9 w-full rounded-xl border border-input bg-white px-3 text-sm shadow-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/35"
            >
              <option value="">{t('filters.allPublications')}</option>
              <option value="published">{t('publication.published')}</option>
              <option value="unpublished">{t('publication.unpublished')}</option>
            </select>
          </div>

          <div className="xl:col-span-1">
            <label className="mb-1 block text-xs font-medium text-muted-foreground" htmlFor="review-rating">
              {t('filters.rating')}
            </label>
            <select
              id="review-rating"
              value={rating}
              onChange={(event) => {
                setRating(event.target.value);
                setPage(1);
              }}
              className="h-9 w-full rounded-xl border border-input bg-white px-3 text-sm shadow-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/35"
            >
              <option value="">{t('filters.allRatings')}</option>
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>
                  {t('filters.ratingOption', { rating: value })}
                </option>
              ))}
            </select>
          </div>

          <div className="xl:col-span-1">
            <label className="mb-1 block text-xs font-medium text-muted-foreground" htmlFor="review-from">
              {t('filters.from')}
            </label>
            <Input
              id="review-from"
              type="date"
              value={from}
              max={to || undefined}
              onChange={(event) => {
                setFrom(event.target.value);
                setPage(1);
              }}
              className="h-9"
            />
          </div>

          <div className="xl:col-span-1">
            <label className="mb-1 block text-xs font-medium text-muted-foreground" htmlFor="review-to">
              {t('filters.to')}
            </label>
            <Input
              id="review-to"
              type="date"
              value={to}
              min={from || undefined}
              onChange={(event) => {
                setTo(event.target.value);
                setPage(1);
              }}
              className="h-9"
            />
          </div>

          <div className="flex items-end xl:col-span-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-9 w-full"
              disabled={!hasFilters}
              onClick={resetFilters}
            >
              <RotateCcw aria-hidden="true" />
              {t('filters.reset')}
            </Button>
          </div>
        </div>
      </section>

      <div className="hidden overflow-hidden rounded-xl border border-border bg-card md:block">
        <Table>
          <caption className="sr-only">{t('table.caption')}</caption>
          <TableHeader>
            <TableRow>
              <TableHead>{t('table.patient')}</TableHead>
              <TableHead>{t('table.rating')}</TableHead>
              <TableHead>{t('table.review')}</TableHead>
              <TableHead>{t('table.submitted')}</TableHead>
              <TableHead>{t('table.status')}</TableHead>
              <TableHead>{t('table.publication')}</TableHead>
              <TableHead className="text-right">{t('table.actions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {listQuery.isLoading ? (
              Array.from({ length: 5 }, (_, row) => (
                <TableRow key={row}>
                  {Array.from({ length: 7 }, (_, cell) => (
                    <TableCell key={cell}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : listQuery.isError ? (
              <TableRow>
                <TableCell colSpan={7}>
                  <div className="flex flex-col items-center gap-3 py-10 text-center">
                    <CircleAlert aria-hidden="true" className="size-5 text-destructive" />
                    <p className="text-sm text-muted-foreground">{t('loadError')}</p>
                    <Button variant="outline" size="sm" onClick={() => void listQuery.refetch()}>
                      {t('retry')}
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7}>
                  <EmptyReviews
                    title={hasFilters ? t('empty.filteredTitle') : t('empty.allTitle')}
                    description={
                      hasFilters ? t('empty.filteredDescription') : t('empty.allDescription')
                    }
                    action={
                      hasFilters ? (
                        <Button variant="outline" size="sm" onClick={resetFilters}>
                          {t('filters.reset')}
                        </Button>
                      ) : null
                    }
                  />
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow
                  key={item.id}
                  tabIndex={0}
                  className="cursor-pointer focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset focus-visible:outline-none"
                  onClick={() => openDetails(item)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      openDetails(item);
                    }
                  }}
                >
                  <TableCell>
                    <p className="font-medium text-ink">{item.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {sourceLabel(item.source)}
                    </p>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <StarRating rating={item.rating} label={`${item.rating} / 5`} />
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {item.rating}/5
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[22rem]">
                    <p className="line-clamp-2 text-sm leading-5 whitespace-normal text-ink-soft">
                      {pickLocalized(item.message, locale) || t('table.noReviewText')}
                    </p>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(item.submittedAt || item.createdAt, locale, true)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      status={item.status || 'pending'}
                      label={statusLabel(item.status)}
                    />
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      status={item.isVisible ? 'published' : 'unpublished'}
                      label={publicationLabel(item.isVisible)}
                    />
                  </TableCell>
                  <TableCell
                    className="text-right"
                    onClick={(event) => event.stopPropagation()}
                    onKeyDown={(event) => event.stopPropagation()}
                  >
                    <div className="flex items-center justify-end gap-1">
                      <IconButton label={t('actions.view')} onClick={() => openDetails(item)}>
                        <FileText />
                      </IconButton>
                      {canUpdate && item.status === 'pending' ? (
                        <IconButton
                          label={t('actions.approve')}
                          disabled={busyAction !== null}
                          onClick={() => void approve(item)}
                        >
                          {busyAction === 'approve' ? (
                            <LoaderCircle className="animate-spin" />
                          ) : (
                            <Check />
                          )}
                        </IconButton>
                      ) : null}
                      {canUpdate && item.status === 'pending' ? (
                        <IconButton
                          label={t('actions.reject')}
                          destructive
                          disabled={busyAction !== null}
                          onClick={() => openReject(item)}
                        >
                          <X />
                        </IconButton>
                      ) : null}
                      {canUpdate && item.status === 'approved' ? (
                        <IconButton
                          label={
                            item.isVisible ? t('actions.unpublish') : t('actions.publish')
                          }
                          disabled={busyAction !== null}
                          onClick={() =>
                            setConfirmAction({
                              type: item.isVisible ? 'unpublish' : 'publish',
                              target: item,
                            })
                          }
                        >
                          {item.isVisible ? <EyeOff /> : <Eye />}
                        </IconButton>
                      ) : null}
                      {canDelete ? (
                        <IconButton
                          label={t('actions.delete')}
                          destructive
                          disabled={busyAction !== null}
                          onClick={() => setConfirmAction({ type: 'delete', target: item })}
                        >
                          <Trash2 />
                        </IconButton>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="space-y-3 md:hidden">
        {listQuery.isLoading ? (
          Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="rounded-xl border border-border bg-card p-4">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="mt-3 h-4 w-full" />
              <Skeleton className="mt-2 h-4 w-2/3" />
            </div>
          ))
        ) : listQuery.isError ? (
          <div className="rounded-xl border border-border bg-card">
            <EmptyReviews
              title={t('loadError')}
              description={tCommon('somethingWentWrong')}
              action={
                <Button variant="outline" size="sm" onClick={() => void listQuery.refetch()}>
                  {t('retry')}
                </Button>
              }
            />
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-border bg-card">
            <EmptyReviews
              title={hasFilters ? t('empty.filteredTitle') : t('empty.allTitle')}
              description={hasFilters ? t('empty.filteredDescription') : t('empty.allDescription')}
              action={
                hasFilters ? (
                  <Button variant="outline" size="sm" onClick={resetFilters}>
                    {t('filters.reset')}
                  </Button>
                ) : null
              }
            />
          </div>
        ) : (
          items.map((item) => (
            <article key={item.id} className="rounded-xl border border-border bg-card p-4">
              <button
                type="button"
                className="w-full text-left"
                onClick={() => openDetails(item)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">{item.name}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <StarRating rating={item.rating} label={`${item.rating} / 5`} />
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {item.rating}/5
                      </span>
                      <StatusBadge
                        status={item.status || 'pending'}
                        label={statusLabel(item.status)}
                      />
                      <StatusBadge
                        status={item.isVisible ? 'published' : 'unpublished'}
                        label={publicationLabel(item.isVisible)}
                      />
                    </div>
                  </div>
                  <FileText aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                </div>
                <p className="mt-3 line-clamp-3 text-sm leading-6 text-ink-soft">
                  {pickLocalized(item.message, locale) || t('table.noReviewText')}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {formatDate(item.submittedAt || item.createdAt, locale, true)}
                </p>
              </button>
              <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
                <Button variant="outline" size="sm" className="min-h-10" onClick={() => openDetails(item)}>
                  <FileText />
                  {t('actions.view')}
                </Button>
                {canUpdate && item.status === 'pending' ? (
                  <Button
                    size="sm"
                    className="min-h-10"
                    disabled={busyAction !== null}
                    onClick={() => void approve(item)}
                  >
                    <Check />
                    {t('actions.approve')}
                  </Button>
                ) : null}
                {canUpdate && item.status === 'pending' ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-10 text-destructive"
                    disabled={busyAction !== null}
                    onClick={() => openReject(item)}
                  >
                    <X />
                    {t('actions.reject')}
                  </Button>
                ) : null}
                {canUpdate && item.status === 'approved' ? (
                  <Button
                    variant={item.isVisible ? 'outline' : 'default'}
                    size="sm"
                    className="min-h-10"
                    disabled={busyAction !== null}
                    onClick={() =>
                      setConfirmAction({
                        type: item.isVisible ? 'unpublish' : 'publish',
                        target: item,
                      })
                    }
                  >
                    {item.isVisible ? <EyeOff /> : <Eye />}
                    {item.isVisible ? t('actions.unpublish') : t('actions.publish')}
                  </Button>
                ) : null}
              </div>
            </article>
          ))
        )}
      </div>

      <PaginationBar page={page} totalPages={pagination.totalPages} onPageChange={setPage} />

      <Sheet
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open && !busyAction) closeDetails();
        }}
      >
        <SheetContent
          side="right"
          showCloseButton={false}
          className="w-full max-w-none gap-0 overflow-hidden p-0 data-[side=right]:w-full sm:max-w-xl data-[side=right]:sm:max-w-xl lg:max-w-2xl data-[side=right]:lg:max-w-2xl motion-reduce:transition-none"
        >
          {selected ? (
            <>
              <SheetHeader className="shrink-0 border-b border-border bg-muted/25 p-5 pr-14">
                <p className="text-[11px] font-semibold tracking-[.14em] text-teal-mid uppercase">
                  {t('details.title')}
                </p>
                <SheetTitle className="mt-1 text-xl font-semibold tracking-tight">
                  {selected.name}
                </SheetTitle>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <StarRating rating={selected.rating} label={`${selected.rating} / 5`} size="md" />
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {selected.rating}/5
                  </span>
                  <StatusBadge
                    status={selected.status || 'pending'}
                    label={statusLabel(selected.status)}
                  />
                  <StatusBadge
                    status={selected.isVisible ? 'published' : 'unpublished'}
                    label={publicationLabel(selected.isVisible)}
                  />
                </div>
                <SheetDescription className="sr-only">{t('details.title')}</SheetDescription>
                <SheetClose asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="absolute top-3 right-3"
                    aria-label={tCommon('close')}
                    disabled={busyAction !== null}
                  >
                    <X />
                  </Button>
                </SheetClose>
              </SheetHeader>

              <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5">
                <section aria-labelledby="review-content-heading">
                  <h2
                    id="review-content-heading"
                    className="flex items-center gap-2 text-sm font-semibold"
                  >
                    <MessageSquareText aria-hidden="true" className="size-4 text-primary" />
                    {t('details.reviewContent')}
                  </h2>
                  <blockquote className="mt-2 rounded-xl border border-border bg-muted/20 p-4 text-sm leading-7 break-words whitespace-pre-wrap text-foreground/90">
                    {pickLocalized(selected.message, locale) || t('table.noReviewText')}
                  </blockquote>
                </section>

                <section aria-labelledby="review-submission-heading">
                  <h2
                    id="review-submission-heading"
                    className="flex items-center gap-2 text-sm font-semibold"
                  >
                    <CalendarDays aria-hidden="true" className="size-4 text-primary" />
                    {t('details.submissionDetails')}
                  </h2>
                  <dl className="mt-2 grid gap-4 rounded-xl border border-border bg-card p-4 sm:grid-cols-2">
                    <div className="min-w-0">
                      <dt className="text-xs font-medium text-muted-foreground">
                        {t('details.submittedAt')}
                      </dt>
                      <dd className="mt-1 text-sm">
                        {formatDate(selected.submittedAt || selected.createdAt, locale, true)}
                      </dd>
                    </div>
                    {selected.email ? (
                      <div className="min-w-0">
                        <dt className="text-xs font-medium text-muted-foreground">
                          {t('details.email')}
                        </dt>
                        <dd className="mt-1">
                          <a
                            href={`mailto:${selected.email}`}
                            className="block text-sm break-all text-primary underline-offset-4 hover:underline"
                          >
                            {selected.email}
                          </a>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {t('details.emailPrivate')}
                          </p>
                        </dd>
                      </div>
                    ) : null}
                    <div className="min-w-0">
                      <dt className="text-xs font-medium text-muted-foreground">
                        {t('details.source')}
                      </dt>
                      <dd className="mt-1 text-sm">{sourceLabel(selected.source)}</dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs font-medium text-muted-foreground">
                        {t('details.consent')}
                      </dt>
                      <dd className="mt-1 text-sm">
                        {selected.publicationConsent
                          ? t('details.consentGiven')
                          : t('details.consentMissing')}
                      </dd>
                    </div>
                    {selected.reviewedAt ? (
                      <div className="min-w-0">
                        <dt className="text-xs font-medium text-muted-foreground">
                          {t('details.reviewedAt')}
                        </dt>
                        <dd className="mt-1 text-sm">
                          {formatDate(selected.reviewedAt, locale, true)}
                        </dd>
                      </div>
                    ) : null}
                    {selected.publishedAt ? (
                      <div className="min-w-0">
                        <dt className="text-xs font-medium text-muted-foreground">
                          {t('details.publishedAt')}
                        </dt>
                        <dd className="mt-1 text-sm">
                          {formatDate(selected.publishedAt, locale, true)}
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                </section>

                <section aria-labelledby="review-moderation-heading">
                  <h2
                    id="review-moderation-heading"
                    className="flex items-center gap-2 text-sm font-semibold"
                  >
                    <ShieldCheck aria-hidden="true" className="size-4 text-primary" />
                    {t('details.moderation')}
                  </h2>
                  <div className="mt-2 space-y-4 rounded-xl border border-border bg-card p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-muted-foreground">
                        {t('details.approvalStatus')}
                      </span>
                      <StatusBadge
                        status={selected.status || 'pending'}
                        label={statusLabel(selected.status)}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-muted-foreground">
                        {t('details.publicationStatus')}
                      </span>
                      <StatusBadge
                        status={selected.isVisible ? 'published' : 'unpublished'}
                        label={publicationLabel(selected.isVisible)}
                      />
                    </div>
                    {selected.rejectionReason ? (
                      <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-3">
                        <p className="text-xs font-semibold text-destructive">
                          {t('details.rejectionReason')}
                        </p>
                        <p className="mt-1 text-sm leading-6 break-words text-foreground/85">
                          {selected.rejectionReason}
                        </p>
                      </div>
                    ) : null}
                    <div>
                      <Label htmlFor="moderation-notes" className="text-sm font-medium">
                        {t('details.moderationNotes')}
                      </Label>
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">
                        {t('details.moderationNotesHint')}
                      </p>
                      {canUpdate ? (
                        <>
                          <Textarea
                            id="moderation-notes"
                            rows={4}
                            maxLength={2000}
                            value={notes}
                            onChange={(event) => {
                              setNotes(event.target.value);
                              setNotesDirty(true);
                            }}
                            placeholder={t('details.moderationNotesPlaceholder')}
                            className="mt-2 min-h-24 resize-y bg-background leading-6"
                          />
                          <div className="mt-2 flex items-center justify-between gap-3">
                            <span className="text-xs tabular-nums text-muted-foreground">
                              {notes.length}/2000
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={!notesDirty || busyAction !== null}
                              onClick={() => void saveNotes()}
                            >
                              {busyAction === 'notes' ? (
                                <LoaderCircle className="animate-spin" />
                              ) : (
                                <StickyNote />
                              )}
                              {t('actions.saveNotes')}
                            </Button>
                          </div>
                        </>
                      ) : (
                        <p className="mt-2 rounded-lg bg-muted/40 p-3 text-sm leading-6 whitespace-pre-wrap">
                          {selected.moderationNotes || t('details.noNotes')}
                        </p>
                      )}
                    </div>
                  </div>
                </section>

                {editing ? (
                  <form
                    onSubmit={saveEdit}
                    className="space-y-3 rounded-xl border border-border bg-card p-4"
                  >
                    <h2 className="flex items-center gap-2 text-sm font-semibold">
                      <Pencil aria-hidden="true" className="size-4 text-primary" />
                      {t('details.editTitle')}
                    </h2>
                    <div className="space-y-1.5">
                      <Label htmlFor="edit-review-name">{t('details.patientName')}</Label>
                      <Input
                        id="edit-review-name"
                        minLength={2}
                        maxLength={120}
                        required
                        value={editName}
                        onChange={(event) => setEditName(event.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="edit-review-rating">{t('details.rating')}</Label>
                      <Input
                        id="edit-review-rating"
                        type="number"
                        min={1}
                        max={5}
                        required
                        value={editRating}
                        onChange={(event) => setEditRating(Number(event.target.value))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="edit-review-en">{t('details.englishMessage')}</Label>
                      <Textarea
                        id="edit-review-en"
                        maxLength={3000}
                        rows={4}
                        value={editEn}
                        onChange={(event) => setEditEn(event.target.value)}
                        className="leading-6"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="edit-review-bn">{t('details.banglaMessage')}</Label>
                      <Textarea
                        id="edit-review-bn"
                        maxLength={3000}
                        rows={4}
                        value={editBn}
                        onChange={(event) => setEditBn(event.target.value)}
                        className="leading-6"
                      />
                    </div>
                    {editError ? (
                      <p role="alert" className="text-xs text-destructive">
                        {editError}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      <Button type="submit" size="sm" disabled={busyAction !== null}>
                        {busyAction === 'edit' ? (
                          <LoaderCircle className="animate-spin" />
                        ) : (
                          <Check />
                        )}
                        {t('actions.save')}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyAction !== null}
                        onClick={() => setEditing(false)}
                      >
                        {t('actions.cancel')}
                      </Button>
                    </div>
                  </form>
                ) : null}
              </div>

              <SheetFooter className="shrink-0 border-t border-border bg-white p-4">
                <div className="flex flex-wrap gap-2">
                  {canUpdate && selected.status === 'pending' ? (
                    <Button
                      size="sm"
                      disabled={busyAction !== null}
                      onClick={() => void approve(selected)}
                    >
                      {busyAction === 'approve' ? (
                        <LoaderCircle className="animate-spin" />
                      ) : (
                        <Check />
                      )}
                      {t('actions.approve')}
                    </Button>
                  ) : null}
                  {canUpdate && selected.status === 'pending' ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive"
                      disabled={busyAction !== null}
                      onClick={() => openReject(selected)}
                    >
                      <X />
                      {t('actions.reject')}
                    </Button>
                  ) : null}
                  {canUpdate && selected.status === 'approved' ? (
                    <Button
                      variant={selected.isVisible ? 'outline' : 'default'}
                      size="sm"
                      disabled={busyAction !== null}
                      onClick={() =>
                        setConfirmAction({
                          type: selected.isVisible ? 'unpublish' : 'publish',
                          target: selected,
                        })
                      }
                    >
                      {selected.isVisible ? <EyeOff /> : <Eye />}
                      {selected.isVisible ? t('actions.unpublish') : t('actions.publish')}
                    </Button>
                  ) : null}
                  {canUpdate && selected.status === 'approved' ? (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busyAction !== null}
                      onClick={() =>
                        setConfirmAction({ type: 'pending', target: selected })
                      }
                    >
                      <RotateCcw />
                      {t('actions.returnToPending')}
                    </Button>
                  ) : null}
                  {canUpdate ? (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busyAction !== null || editing}
                      onClick={() => startEdit(selected)}
                    >
                      <Pencil />
                      {t('actions.edit')}
                    </Button>
                  ) : null}
                  {canDelete ? (
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={busyAction !== null}
                      onClick={() => setConfirmAction({ type: 'delete', target: selected })}
                    >
                      <Trash2 />
                      {t('actions.delete')}
                    </Button>
                  ) : null}
                </div>
              </SheetFooter>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          if (!open && busyAction !== 'create') setCreateOpen(false);
        }}
      >
        <DialogContent className="max-h-[92dvh] overflow-y-auto" showCloseButton={false}>
          <DialogHeader className="pr-8">
            <DialogTitle>
              {tForm('createTitle', { resource: tResource('singular') })}
            </DialogTitle>
            <DialogDescription>{tForm('createDescription')}</DialogDescription>
          </DialogHeader>
          <DialogClose asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="absolute top-2 right-2"
              aria-label={tCommon('close')}
              disabled={busyAction === 'create'}
            >
              <X />
            </Button>
          </DialogClose>
          <form className="space-y-4" onSubmit={submitCreate} noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="create-review-name">
                {tFields('name')} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="create-review-name"
                minLength={2}
                maxLength={120}
                required
                aria-required="true"
                value={createName}
                onChange={(event) => setCreateName(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="create-review-rating">
                {tFields('rating')} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="create-review-rating"
                type="number"
                min={1}
                max={5}
                required
                aria-required="true"
                value={createRating}
                onChange={(event) => setCreateRating(Number(event.target.value))}
              />
            </div>
            <fieldset className="space-y-1.5">
              <legend className="text-sm font-medium">
                {tFields('message')} <span className="text-destructive">*</span>
              </legend>
              <Label htmlFor="create-review-en" className="text-xs text-muted-foreground">
                {tCommon('english')}
              </Label>
              <Textarea
                id="create-review-en"
                rows={3}
                maxLength={3000}
                required
                aria-required="true"
                value={createEn}
                onChange={(event) => setCreateEn(event.target.value)}
                placeholder={tForm('englishPlaceholder')}
                className="leading-6"
              />
              <Label htmlFor="create-review-bn" className="text-xs text-muted-foreground">
                {tCommon('bangla')}
              </Label>
              <Textarea
                id="create-review-bn"
                rows={3}
                maxLength={3000}
                value={createBn}
                onChange={(event) => setCreateBn(event.target.value)}
                placeholder={tForm('banglaPlaceholder')}
                className="leading-6"
              />
            </fieldset>
            <label className="flex items-start gap-3 rounded-xl border border-border bg-muted/20 p-3 text-sm leading-6">
              <input
                type="checkbox"
                required
                checked={createConsent}
                onChange={(event) => setCreateConsent(event.target.checked)}
                className="mt-1 size-4 shrink-0 accent-primary"
              />
              <span>{t('details.consentGiven')}</span>
            </label>
            <p className="text-xs text-muted-foreground">{tForm('requiredHint')}</p>
            {createError ? (
              <p role="alert" className="text-xs text-destructive">
                {createError}
              </p>
            ) : null}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={busyAction === 'create'}
                onClick={() => setCreateOpen(false)}
              >
                {tActions('cancel')}
              </Button>
              <Button type="submit" disabled={busyAction === 'create'}>
                {busyAction === 'create' ? (
                  <LoaderCircle aria-hidden="true" className="animate-spin" />
                ) : (
                  <Plus aria-hidden="true" />
                )}
                {tActions('save')}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => {
          if (!open && !busyAction) setRejectTarget(null);
        }}
      >
        <DialogContent className="max-w-md" showCloseButton={false}>
          <DialogHeader className="pr-8">
            <DialogTitle>{t('dialogs.rejectTitle')}</DialogTitle>
            <DialogDescription>{t('dialogs.rejectDescription')}</DialogDescription>
          </DialogHeader>
          <DialogClose asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="absolute top-2 right-2"
              aria-label={tCommon('close')}
              disabled={busyAction !== null}
            >
              <X />
            </Button>
          </DialogClose>
          <div className="space-y-2">
            <Label htmlFor="reject-reason">{t('dialogs.rejectReasonLabel')}</Label>
            <Textarea
              id="reject-reason"
              rows={4}
              maxLength={1000}
              value={rejectReason}
              onChange={(event) => {
                setRejectReason(event.target.value);
                setRejectError('');
              }}
              placeholder={t('dialogs.rejectReasonPlaceholder')}
              aria-invalid={Boolean(rejectError)}
              aria-describedby={rejectError ? 'reject-reason-error' : undefined}
              className="min-h-24 leading-6"
            />
            {rejectError ? (
              <p id="reject-reason-error" className="text-xs text-destructive">
                {rejectError}
              </p>
            ) : null}
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={busyAction !== null}
              onClick={() => setRejectTarget(null)}
            >
              {t('dialogs.cancel')}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={busyAction !== null || rejectReason.trim().length < 2}
              onClick={() => void submitReject()}
            >
              {busyAction === 'reject' ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <X />
              )}
              {t('dialogs.rejectConfirm')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onOpenChange={(open) => {
          if (!open) setConfirmAction(null);
        }}
        title={confirmCopy?.title ?? ''}
        description={confirmCopy?.description}
        confirmLabel={confirmCopy?.confirmLabel}
        variant={confirmAction?.type === 'delete' ? 'destructive' : 'default'}
        onConfirm={runConfirm}
      />
    </div>
  );
}
