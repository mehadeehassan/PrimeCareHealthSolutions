"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useLocale, useTranslations } from "next-intl";
import { Search, Eye, Check, Archive, Trash2, Mail, UserRound, Phone, CalendarDays, MessageSquareText, StickyNote, CheckCheck, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { adminGet, adminSend, errorMessage, queryString } from "@/lib/api";
import { dateInputBoundaryIso, formatDate } from "@/lib/localized";
import { hasPermission } from "@/lib/permissions";
import { useAuth } from "@/components/auth-provider";
import { PaginationBar } from "@/components/shared/PaginationBar";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { EmptyState } from "@/components/shared/States";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import type { ContactMessage, Locale, Pagination } from "@/lib/types";

const STATUSES = ["new", "read", "resolved", "archived"];

export default function AdminMessagesPage() {
  const t = useTranslations("admin.messages");
  const tCommon = useTranslations("common");
  const tAdmin = useTranslations("admin");
  const locale = useLocale() as Locale;
  const queryClient = useQueryClient();
  const { permissions } = useAuth();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selected, setSelected] = useState<ContactMessage | null>(null);
  const [notes, setNotes] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ContactMessage | null>(null);
  const [pendingStatus, setPendingStatus] = useState<Record<string, boolean>>({});

  const can = (p: string) => hasPermission(permissions, p);

  const queryKey = ["admin", "messages", page, appliedSearch, status, from, to];
  const { data, isLoading, isError } = useQuery({
    queryKey,
    queryFn: async () => {
      const startOfDay = from ? dateInputBoundaryIso(from) : undefined;
      const endOfDay = to ? dateInputBoundaryIso(to, true) : undefined;
      const response = await adminGet<ContactMessage[]>(`/api/v1/admin/contact-messages${queryString({ page, limit: 10, search: appliedSearch || undefined, status: status || undefined, from: startOfDay, to: endOfDay })}`);
      return { items: response.data ?? [], pagination: response.pagination ?? { page, limit: 10, total: 0, totalPages: 1 } as Pagination };
    },
  });

  const items = data?.items ?? [];
  const pagination = data?.pagination ?? { page: 1, limit: 10, total: 0, totalPages: 1 };

  function refresh() { void queryClient.invalidateQueries({ queryKey: ["admin", "messages"] }); }

  async function run(promise: Promise<unknown>, message: string) {
    try { await promise; toast.success(message); refresh(); return true; }
    catch (error) { toast.error(errorMessage(error)); return false; }
  }

  function openMessage(message: ContactMessage) { setSelected(message); setNotes(message.adminNotes || ""); }

  async function saveNotes() {
    if (!selected || savingNotes) return;
    setSavingNotes(true);
    try {
      const ok = await run(adminSend(`/api/v1/admin/contact-messages/${selected.id}/notes`, "PATCH", { adminNotes: notes }), t("notesSaved"));
      if (ok) setSelected({ ...selected, adminNotes: notes });
    } finally {
      setSavingNotes(false);
    }
  }

  async function markStatus(message: ContactMessage, action: "read" | "resolve" | "archive") {
    if (pendingStatus[message.id]) return;
    setPendingStatus((current) => ({ ...current, [message.id]: true }));
    const nextStatus = action === "read" ? "read" : action === "resolve" ? "resolved" : "archived";
    try {
      const response = await adminSend<ContactMessage>(`/api/v1/admin/contact-messages/${message.id}/${action}`, "PATCH");
      const updated = { ...message, ...response.data, status: response.data?.status ?? nextStatus };
      queryClient.setQueriesData<{ items: ContactMessage[]; pagination: Pagination }>({
        predicate: (query) => query.queryKey[0] === "admin" && query.queryKey[1] === "messages",
      }, (current) => current ? { ...current, items: current.items.map((item) => item.id === message.id ? { ...item, ...updated } : item) } : current);
      if (selected?.id === message.id) setSelected(updated);
      toast.success(t("statusUpdated"));
      refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPendingStatus((current) => ({ ...current, [message.id]: false }));
    }
  }

  async function remove() {
    if (!deleteTarget) return;
    const ok = await run(adminSend(`/api/v1/admin/contact-messages/${deleteTarget.id}`, "DELETE"), tAdmin("form.deleteSuccess"));
    if (ok) { setDeleteTarget(null); setSelected(null); }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <form onSubmit={(e) => { e.preventDefault(); setPage(1); setAppliedSearch(search); }} className="flex flex-1 items-center gap-2">
          <div className="relative max-w-xs flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("searchPlaceholder")} className="pl-9" />
          </div>
          <Button type="submit" variant="outline" size="sm">{tAdmin("actions.search")}</Button>
        </form>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="h-9 rounded-md border border-input bg-background px-2 text-sm" aria-label={t("allStatuses")}>
          <option value="">{t("allStatuses")}</option>
          {STATUSES.map((s) => <option key={s} value={s}>{tAdmin(`status.${s}`)}</option>)}
        </select>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">{t("from")}<Input type="date" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className="h-9 w-36" /></label>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">{t("to")}<Input type="date" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setPage(1); }} className="h-9 w-36" /></label>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{tAdmin("fields.name")}</TableHead>
              <TableHead className="hidden md:table-cell">{t("email")}</TableHead>
              <TableHead>{t("subject")}</TableHead>
              <TableHead>{tCommon("status")}</TableHead>
              <TableHead className="hidden md:table-cell">{t("received")}</TableHead>
              <TableHead className="text-right">{tCommon("actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => <TableRow key={i}><TableCell colSpan={6}><Skeleton className="h-6 w-full" /></TableCell></TableRow>)
            ) : isError ? (
              <TableRow><TableCell colSpan={6} className="text-center text-destructive">{tAdmin("errors.server")}</TableCell></TableRow>
            ) : items.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="p-6"><EmptyState title={t("noMessages")} /></TableCell></TableRow>
            ) : (
              items.map((message) => (
                <TableRow key={message.id}>
                  <TableCell><p className="font-medium">{message.name}</p><p className="text-xs text-muted-foreground md:hidden">{message.email}</p></TableCell>
                  <TableCell className="hidden md:table-cell text-sm">{message.email}</TableCell>
                  <TableCell className="max-w-[200px] truncate">{message.subject}</TableCell>
                  <TableCell><StatusBadge status={message.status} label={tAdmin(`status.${message.status}`)} /></TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{formatDate(message.createdAt, locale, true)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" title={tAdmin("actions.view")} onClick={() => openMessage(message)}><Eye className="size-4" /></Button>
                      {can("contactMessages.update") && message.status === "new" ? <Button variant="ghost" size="icon" disabled={pendingStatus[message.id]} title={t("markRead")} onClick={() => markStatus(message, "read")}><Mail className="size-4" /></Button> : null}
                      {can("contactMessages.update") ? <Button variant="ghost" size="icon" disabled={pendingStatus[message.id]} title={t("markResolved")} onClick={() => markStatus(message, "resolve")}><Check className="size-4 text-primary" /></Button> : null}
                      {can("contactMessages.update") ? <Button variant="ghost" size="icon" disabled={pendingStatus[message.id]} title={t("archive")} onClick={() => markStatus(message, "archive")}><Archive className="size-4 text-muted-foreground" /></Button> : null}
                      {can("contactMessages.delete") ? <Button variant="ghost" size="icon" title={t("delete")} onClick={() => setDeleteTarget(message)}><Trash2 className="size-4 text-destructive" /></Button> : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <PaginationBar page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />

      <Sheet open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <SheetContent side="right" className="w-full data-[side=right]:w-full max-w-none gap-0 overflow-hidden p-0 sm:max-w-xl data-[side=right]:sm:max-w-xl lg:max-w-2xl data-[side=right]:lg:max-w-2xl motion-reduce:transition-none">
          {selected ? (
            <>
              <SheetHeader className="shrink-0 border-b border-border bg-muted/30 px-5 py-4 pr-14 sm:px-7">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <SheetTitle className="min-w-0 flex-1 text-lg font-semibold tracking-tight sm:text-xl">{t("messageFrom", { name: selected.name })}</SheetTitle>
                  <StatusBadge status={selected.status} label={tAdmin(`status.${selected.status}`)} />
                </div>
                <SheetDescription className="mt-1 flex items-center gap-1.5 text-xs">
                  <CalendarDays className="size-3.5 shrink-0" />
                  {formatDate(selected.createdAt, locale, true)}
                </SheetDescription>
              </SheetHeader>
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
                <section aria-labelledby="message-contact-heading" className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                  <div className="flex items-center gap-2 border-b border-border bg-muted/20 px-4 py-3">
                    <UserRound className="size-4 text-primary" />
                    <h2 id="message-contact-heading" className="text-sm font-semibold">{t("contactDetails")}</h2>
                  </div>
                  <div className="grid gap-x-6 gap-y-4 p-4 sm:grid-cols-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-muted-foreground">{tAdmin("fields.name")}</p>
                      <p className="mt-1 break-words text-sm font-medium">{selected.name}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-muted-foreground">{t("email")}</p>
                      <a href={`mailto:${selected.email}`} className="mt-1 block break-all text-sm text-primary underline-offset-4 transition-colors hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{selected.email}</a>
                    </div>
                    {selected.phone ? <div className="min-w-0">
                      <p className="text-xs font-medium text-muted-foreground">{t("phone")}</p>
                      <a href={`tel:${selected.phone.replace(/[^\d+]/g, "")}`} className="mt-1 inline-flex max-w-full items-center gap-1.5 break-all text-sm text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Phone className="size-3.5 shrink-0 text-muted-foreground" />{selected.phone}</a>
                    </div> : null}
                    <div className="min-w-0 sm:col-span-2">
                      <p className="text-xs font-medium text-muted-foreground">{t("subject")}</p>
                      <p className="mt-1 break-words rounded-md bg-muted/50 px-3 py-2 text-sm font-medium">{selected.subject}</p>
                    </div>
                  </div>
                </section>

                <section aria-labelledby="message-body-heading" className="space-y-2">
                  <div className="flex items-center gap-2">
                    <MessageSquareText className="size-4 text-primary" />
                    <h2 id="message-body-heading" className="text-sm font-semibold">{t("message")}</h2>
                  </div>
                  <div className="rounded-xl border border-border bg-background px-4 py-4 shadow-sm sm:px-5">
                    <p className="whitespace-pre-wrap break-words text-sm leading-7 text-foreground/85">{selected.message}</p>
                  </div>
                </section>

                <section className="space-y-2.5 rounded-xl border border-border bg-muted/20 p-4 sm:p-5">
                  <div className="flex items-center gap-2">
                    <StickyNote className="size-4 text-primary" />
                    <Label htmlFor="adminNotes" className="text-sm font-semibold">{t("adminNotes")}</Label>
                  </div>
                  <Textarea id="adminNotes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} placeholder={t("notesPlaceholder")} className="min-h-28 resize-y bg-background leading-6 focus-visible:ring-2" />
                  {can("contactMessages.update") ? <div className="flex justify-end"><Button size="sm" onClick={saveNotes} disabled={savingNotes} className="min-w-28 transition-transform active:scale-[0.98] motion-reduce:transition-none">{savingNotes ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}{t("saveNotes")}</Button></div> : null}
                </section>

                {can("contactMessages.update") ? (
                  <section aria-label={tCommon("actions")} className="border-t border-border pt-4">
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" disabled={pendingStatus[selected.id]} onClick={() => markStatus(selected, "read")} className="transition-colors motion-reduce:transition-none"><Mail className="size-4" />{t("markRead")}</Button>
                      <Button size="sm" disabled={pendingStatus[selected.id]} onClick={() => markStatus(selected, "resolve")} className="transition-transform active:scale-[0.98] motion-reduce:transition-none"><CheckCheck className="size-4" />{t("markResolved")}</Button>
                      <Button variant="ghost" size="sm" disabled={pendingStatus[selected.id]} onClick={() => markStatus(selected, "archive")} className="text-muted-foreground transition-colors hover:text-foreground motion-reduce:transition-none"><Archive className="size-4" />{t("archive")}</Button>
                    </div>
                  </section>
                ) : null}
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <ConfirmDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)} title={tAdmin("confirm.deleteTitle")} description={tAdmin("confirm.deleteDescription")} onConfirm={remove} />
    </div>
  );
}
