"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Search, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { adminGet, queryString } from "@/lib/api";
import { PaginationBar } from "@/components/shared/PaginationBar";
import { EmptyState } from "@/components/shared/States";
import { dateInputBoundaryIso, formatDate } from "@/lib/localized";
import type { ActivityLog, Pagination } from "@/lib/types";

const ACTIONS = ["create", "update", "delete", "publish", "unpublish", "archive", "status_change", "role_change", "permission_change", "settings_change"];

export default function AdminActivityLogsPage() {
  const t = useTranslations("admin.logs");
  const tCommon = useTranslations("common");
  const locale = useLocale() as "en" | "bn";
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [action, setAction] = useState("");
  const [resource, setResource] = useState("");
  const [actorId, setActorId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selected, setSelected] = useState<ActivityLog | null>(null);

  const queryKey = ["admin", "activity-logs", page, appliedSearch, action, resource, actorId, from, to];
  const { data, isLoading, isError } = useQuery({
    queryKey,
    queryFn: async () => {
      const startOfDay = from ? dateInputBoundaryIso(from) : undefined;
      const endOfDay = to ? dateInputBoundaryIso(to, true) : undefined;
      const response = await adminGet<ActivityLog[]>(`/api/v1/admin/activity-logs${queryString({ page, limit: 20, search: appliedSearch || undefined, action: action || undefined, resource: resource || undefined, actorId: actorId.trim() || undefined, from: startOfDay, to: endOfDay })}`);
      return { items: response.data ?? [], pagination: response.pagination ?? { page, limit: 20, total: 0, totalPages: 1 } as Pagination };
    },
  });

  const items = data?.items ?? [];
  const pagination = data?.pagination ?? { page: 1, limit: 20, total: 0, totalPages: 1 };

  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1><p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p></div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <form onSubmit={(e) => { e.preventDefault(); setPage(1); setAppliedSearch(search); }} className="flex flex-1 items-center gap-2">
          <div className="relative max-w-xs flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("searchPlaceholder")} className="pl-9" /></div>
          <Button type="submit" variant="outline" size="sm">{tCommon("search")}</Button>
        </form>
        <select value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }} className="h-9 rounded-md border border-input bg-background px-2 text-sm" aria-label={t("allActions")}><option value="">{t("allActions")}</option>{ACTIONS.map((a) => <option key={a} value={a}>{a.replace(/_/g, " ")}</option>)}</select>
        <Input value={resource} onChange={(e) => { setResource(e.target.value); setPage(1); }} placeholder={t("resource")} className="h-9 w-36" aria-label={t("resource")} />
        <Input value={actorId} onChange={(e) => { setActorId(e.target.value); setPage(1); }} placeholder={t("actorId")} className="h-9 sm:w-40" aria-label={t("actorId")} />
        <label className="flex items-center gap-2 text-xs text-muted-foreground">{t("from")}<Input type="date" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className="h-9 w-36" /></label>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">{t("to")}<Input type="date" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setPage(1); }} className="h-9 w-36" /></label>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <Table>
          <TableHeader><TableRow><TableHead>{t("date")}</TableHead><TableHead>{t("actor")}</TableHead><TableHead>{t("action")}</TableHead><TableHead>{t("resource")}</TableHead><TableHead className="hidden md:table-cell">{t("description")}</TableHead><TableHead className="text-right">{tCommon("actions")}</TableHead></TableRow></TableHeader>
          <TableBody>
            {isLoading ? Array.from({ length: 5 }).map((_, i) => <TableRow key={i}><TableCell colSpan={6}><Skeleton className="h-6 w-full" /></TableCell></TableRow>)
              : isError ? <TableRow><TableCell colSpan={6} className="text-center text-destructive">{t("noLogs")}</TableCell></TableRow>
              : items.length === 0 ? <TableRow><TableCell colSpan={6} className="p-6"><EmptyState title={t("noLogs")} /></TableCell></TableRow>
              : items.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{formatDate(log.createdAt, locale, true)}</TableCell>
                  <TableCell><p className="text-sm">{log.actorName || "—"}</p><p className="text-xs text-muted-foreground">{log.actorEmail}</p></TableCell>
                  <TableCell><Badge variant="secondary">{log.action.replace(/_/g, " ")}</Badge></TableCell>
                  <TableCell className="text-sm">{log.resource}</TableCell>
                  <TableCell className="hidden md:table-cell max-w-[240px] truncate text-sm text-muted-foreground">{log.description}</TableCell>
                  <TableCell className="text-right"><Button variant="ghost" size="icon" title={t("viewDetails")} onClick={() => setSelected(log)}><Eye className="size-4" /></Button></TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>

      <PaginationBar page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{t("details")}</DialogTitle></DialogHeader>
          {selected ? (
            <div className="space-y-3 text-sm">
              <p><span className="font-medium">{t("action")}:</span> {selected.action}</p>
              <p><span className="font-medium">{t("resource")}:</span> {selected.resource} {selected.resourceId}</p>
              <p><span className="font-medium">{t("actor")}:</span> {selected.actorName} ({selected.actorEmail}) · {selected.actorRole}</p>
              <p><span className="font-medium">{t("description")}:</span> {selected.description || "—"}</p>
              <p><span className="font-medium">{t("ip")}:</span> {selected.ip || "—"}</p>
              <p><span className="font-medium">{t("date")}:</span> {formatDate(selected.createdAt, locale, true)}</p>
              <div><p className="mb-1 font-medium">{t("metadata")}</p><pre className="max-h-60 overflow-auto rounded-md bg-muted p-3 text-xs">{JSON.stringify(selected.metadata ?? {}, null, 2)}</pre></div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
