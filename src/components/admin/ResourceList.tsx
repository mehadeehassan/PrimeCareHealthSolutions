"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useLocale, useTranslations } from "next-intl";
import { Plus, Search, Pencil, Trash2, Archive, Eye, EyeOff, Star, Check, X, ArrowUp, ArrowDown, ExternalLink } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { adminGet, adminSend, errorMessage, queryString } from "@/lib/api";
import { pickLocalized, formatDate } from "@/lib/localized";
import { hasPermission } from "@/lib/permissions";
import { useAuth } from "@/components/auth-provider";
import { PaginationBar } from "@/components/shared/PaginationBar";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { EmptyState } from "@/components/shared/States";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { ResourceForm } from "@/components/admin/ResourceForm";
import type { ResourceConfig } from "@/lib/admin-resources";
import type { Department, Locale, LocalizedText, Pagination, TestCategory } from "@/lib/types";

interface ListItem {
  id: string;
  [key: string]: unknown;
}

interface ListResponse {
  items: ListItem[];
  pagination: Pagination;
}

export function ResourceList({ resource }: { resource: ResourceConfig }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const queryClient = useQueryClient();
  const { permissions } = useAuth();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [status, setStatus] = useState("");
  const [extra, setExtra] = useState<Record<string, string>>({});
  const [sort, setSort] = useState("displayOrder-asc");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ListItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ListItem | null>(null);
  const [pendingActions, setPendingActions] = useState<Record<string, boolean>>({});
  const [reordering, setReordering] = useState(false);
  const [draggedItemId, setDraggedItemId] = useState("");

  const can = (permission: string) => hasPermission(permissions, permission);

  const queryKey = [resource.key, page, appliedSearch, status, extra, sort];
  const { data, isLoading, isError } = useQuery({
    queryKey,
    queryFn: async (): Promise<ListResponse> => {
      const [sortBy, sortDirection] = sort.split("-");
      const params: Record<string, string | number | undefined> = { page, limit: 10, search: appliedSearch || undefined, status: status || undefined, sortBy, sortDirection, ...extra };
      if (resource.key === "testimonials") delete params.status;
      const response = await adminGet<ListItem[]>(`${resource.endpoint}${queryString(params)}`);
      return { items: response.data ?? [], pagination: response.pagination ?? { page, limit: 10, total: 0, totalPages: 1 } };
    },
  });

  const { data: departments } = useQuery({
    queryKey: ["admin", "departments", "options"],
    queryFn: () => adminGet<Department[]>("/api/v1/admin/departments?limit=100").then((r) => r.data ?? []),
    enabled: resource.extraFilters?.some((f) => f.optionsSource === "departments") ?? false,
  });
  const { data: testCategories } = useQuery({
    queryKey: ["admin", "testCategories", "options"],
    queryFn: () => adminGet<TestCategory[]>("/api/v1/admin/test-categories?limit=100").then((r) => r.data ?? []),
    enabled: resource.extraFilters?.some((f) => f.optionsSource === "testCategories") ?? false,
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
    queryClient.setQueriesData<ListResponse>({
      predicate: (query) => query.queryKey[0] === resource.key,
    }, (current) => current ? {
      ...current,
      items: current.items.map((entry) => entry.id === itemId ? { ...entry, ...changes } : entry),
    } : current);
  }

  async function runAction(promise: Promise<unknown>, message: string) {
    try { await promise; toast.success(message); refresh(); }
    catch (error) { toast.error(errorMessage(error)); }
  }

  async function setResourceStatus(item: ListItem, nextStatus: string) {
    const path = `${resource.endpoint}/${item.id}${resource.statusPath ?? "/status"}`;
    const key = `${item.id}:status`;
    const field = statusField ?? "status";
    const previousStatus = item[field];
    setPendingActions((current) => ({ ...current, [key]: true }));
    updateCachedItem(item.id, { [field]: nextStatus });
    try {
      const result = await adminSend<ListItem>(path, "PATCH", { status: nextStatus });
      updateCachedItem(item.id, { ...result.data, [field]: result.data?.[field] ?? nextStatus });
      toast.success(t("admin.form.statusSuccess"));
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
    const field = featuredField ?? "featured";
    const previousValue = item[field];
    setPendingActions((current) => ({ ...current, [key]: true }));
    updateCachedItem(item.id, { [field]: featured });
    try {
      const result = await adminSend<ListItem>(`${resource.endpoint}/${item.id}/featured`, "PATCH", { featured });
      updateCachedItem(item.id, { ...result.data, [field]: result.data?.[field] ?? featured });
      toast.success(t("admin.form.statusSuccess"));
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
    const field = visibilityField ?? "isVisible";
    const previousValue = item[field];
    setPendingActions((current) => ({ ...current, [key]: true }));
    updateCachedItem(item.id, { [field]: isVisible });
    try {
      const result = await adminSend<ListItem>(`${resource.endpoint}/${item.id}/visibility`, "PATCH", { isVisible });
      updateCachedItem(item.id, { ...result.data, [field]: result.data?.[field] ?? isVisible });
      toast.success(t("admin.form.statusSuccess"));
      refresh();
    } catch (error) {
      updateCachedItem(item.id, { [field]: previousValue });
      toast.error(errorMessage(error));
    } finally {
      setPendingActions((current) => ({ ...current, [key]: false }));
    }
  }

  function handleDelete() {
    if (!deleteTarget) return;
    return runAction(adminSend(`${resource.endpoint}/${deleteTarget.id}`, "DELETE"), t("admin.form.deleteSuccess")).then(() => setDeleteTarget(null));
  }

  async function moveItem(index: number, offset: -1 | 1, targetPosition?: number) {
    const scope: Record<string, string> = {};
    if (resource.key === "categories" && extra.department) scope.department = extra.department;
    if (resource.key === "tests" && extra.department) scope.department = extra.department;
    if (resource.key === "tests" && extra.category) scope.category = extra.category;
    setReordering(true);
    try {
      const first = await adminGet<ListItem[]>(`${resource.endpoint}${queryString({ page: 1, limit: 100, sortBy: "displayOrder", sortDirection: "asc", ...scope })}`);
      const ordered = [...(first.data ?? [])];
      const pages = first.pagination?.totalPages ?? 1;
      for (let nextPage = 2; nextPage <= pages; nextPage += 1) {
        const response = await adminGet<ListItem[]>(`${resource.endpoint}${queryString({ page: nextPage, limit: 100, sortBy: "displayOrder", sortDirection: "asc", ...scope })}`);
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
      await adminSend(`${resource.endpoint}/reorder`, "PATCH", body);
      toast.success(t("admin.form.saveSuccess"));
      refresh();
    } catch (error) { toast.error(errorMessage(error)); }
    finally { setReordering(false); }
  }

  function renderCell(item: ListItem, columnName: string, type?: string): string {
    const value = item[columnName];
    if (value === undefined || value === null || value === "") return "—";
    switch (type) {
      case "localizedList":
        return Array.isArray(value) ? value.map((entry) => entry && typeof entry === "object" && "name" in entry ? pickLocalized((entry as { name: LocalizedText }).name, locale) : "").filter(Boolean).join(", ") : "—";
      case "localized":
        return pickLocalized(value as LocalizedText | string, locale, "—");
      case "status":
        return String(value);
      case "boolean":
        return value === true ? t("common.yes") : t("common.no");
      case "date":
        return formatDate(String(value), locale);
      case "number":
        return String(value);
      default:
        if (value && typeof value === "object" && !Array.isArray(value)) {
          const obj = value as Record<string, unknown>;
          if (obj.name) return pickLocalized(obj.name as LocalizedText, locale, "—");
          if (obj.title) return pickLocalized(obj.title as LocalizedText, locale, "—");
          if (typeof obj.url === "string") return obj.url;
          return "—";
        }
        return String(value);
    }
  }

  const hasStatus = Boolean(resource.statusField && resource.statusOptions?.length);
  const singular = t(resource.singularKey);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <form
          onSubmit={(e) => { e.preventDefault(); setPage(1); setAppliedSearch(search); }}
          className="flex min-w-0 flex-1 flex-wrap items-center gap-2"
        >
        <div className="relative min-w-[min(100%,15rem)] max-w-xs flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t(resource.searchPlaceholderKey)} className="pl-9" />
          </div>
          <Button type="submit" variant="outline" size="sm">{t("admin.actions.search")}</Button>
        </form>
        {can(resource.createPermission) ? (
          <Button onClick={() => { setEditing(null); setDialogOpen(true); }}>
            <Plus className="size-4" /> {t("admin.actions.addNew")}
          </Button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border/80 bg-white p-3 shadow-sm">
        {resource.sorting?.length ? <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} className="h-10 rounded-xl border border-input bg-white px-3 text-sm" aria-label={t("common.sortBy")}>
          {resource.sorting.map((option) => <option key={option} value={option}>{t(`admin.sort.${option}`)}</option>)}
        </select> : null}
        {hasStatus ? (
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="h-10 rounded-xl border border-input bg-white px-3 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10" aria-label={t("common.status")}>
            <option value="">{t("common.all")}</option>
            {resource.statusOptions!.map((s) => <option key={s} value={s}>{t(`admin.status.${s}`)}</option>)}
          </select>
        ) : null}
        {(resource.extraFilters ?? []).map((filter) => {
          const departmentFilterName = (resource.extraFilters ?? []).find((f) => f.optionsSource === "departments")?.name;
          const selectedDepartment = departmentFilterName ? (extra[departmentFilterName] ?? "") : "";
          const options = filter.optionsSource === "departments"
            ? (departments ?? []).map((d) => ({ value: d.id, label: pickLocalized(d.name, locale) }))
            : (testCategories ?? [])
              .filter((c) => {
                // When a Department is selected, only its Categories are available.
                if (!selectedDepartment) return true;
                const value = c.departmentId;
                const id = typeof value === "string" ? value : value?.id;
                return id === selectedDepartment;
              })
              .map((c) => ({ value: c.id, label: pickLocalized(c.name, locale) }));
          return (
            <select key={filter.name} value={extra[filter.name] ?? ""} onChange={(e) => {
              const nextValue = e.target.value;
              setExtra((prev) => {
                const next = { ...prev, [filter.name]: nextValue };
                // Changing Department clears any Category selection that no longer applies.
                if (filter.optionsSource === "departments") {
                  for (const f of resource.extraFilters ?? []) {
                    if (f.optionsSource === "testCategories") next[f.name] = "";
                  }
                }
                return next;
              });
              setPage(1);
            }} className="h-10 rounded-xl border border-input bg-white px-3 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10" aria-label={t(filter.labelKey)}>
              <option value="">{t(filter.labelKey)}</option>
              {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          );
        })}
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              {resource.columns.map((column) => (
                <TableHead key={column.name} className={column.hideOnMobile ? "hidden md:table-cell" : ""}>{t(column.labelKey)}</TableHead>
              ))}
              <TableHead className="text-right">{t("common.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => <TableRow key={i}><TableCell colSpan={resource.columns.length + 1}><Skeleton className="h-6 w-full" /></TableCell></TableRow>)
            ) : isError ? (
              <TableRow><TableCell colSpan={resource.columns.length + 1} className="text-center text-destructive">{t("admin.errors.server")}</TableCell></TableRow>
            ) : items.length === 0 ? (
              <TableRow><TableCell colSpan={resource.columns.length + 1} className="p-6"><EmptyState title={t(resource.emptyKey)} /></TableCell></TableRow>
            ) : (
              items.map((item, index) => (
                <TableRow
                  key={item.id}
                  draggable={!reordering && sort === "displayOrder-asc" && ["departments", "categories", "tests"].includes(resource.key)}
                  onDragStart={() => setDraggedItemId(item.id)}
                  onDragOver={(event) => { if (draggedItemId) event.preventDefault(); }}
                  onDrop={(event) => {
                    event.preventDefault();
                    const sourceIndex = items.findIndex((entry) => entry.id === draggedItemId);
                    const globalTarget = (page - 1) * 10 + index;
                    if (sourceIndex >= 0 && draggedItemId !== item.id) void moveItem(sourceIndex, 1, globalTarget);
                    setDraggedItemId("");
                  }}
                  onDragEnd={() => setDraggedItemId("")}
                  className={draggedItemId === item.id ? "opacity-50" : "cursor-grab"}
                >
                  {resource.columns.map((column) => (
                    <TableCell key={column.name} className={column.hideOnMobile ? "hidden md:table-cell" : ""}>
                      {column.type === "status" ? <StatusBadge status={String(item[column.name] ?? "")} label={t(`admin.status.${String(item[column.name])}`)} /> : renderCell(item, column.name, column.type)}
                    </TableCell>
                  ))}
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {resource.key === "tests" && typeof item.slug === "string" ? <Button asChild variant="ghost" size="icon" title={t("admin.actions.preview")}><Link href={`/tests/${item.slug}`} target="_blank" rel="noreferrer"><ExternalLink className="size-4" /></Link></Button> : null}
                      {can(resource.updatePermission) && ["departments", "categories", "tests"].includes(resource.key) ? <>
                        <Button variant="ghost" size="icon" title={t("admin.actions.moveUp")} disabled={reordering || sort !== "displayOrder-asc" || (page === 1 && index === 0)} onClick={() => void moveItem(index, -1)}><ArrowUp className="size-4" /></Button>
                        <Button variant="ghost" size="icon" title={t("admin.actions.moveDown")} disabled={reordering || sort !== "displayOrder-asc" || (page === pagination.totalPages && index === items.length - 1)} onClick={() => void moveItem(index, 1)}><ArrowDown className="size-4" /></Button>
                      </> : null}
                      {statusField && hasStatus && can(resource.publishPermission ?? resource.updatePermission) ? (
                        <>
                          {item[statusField] !== "published" && resource.statusOptions?.includes("published") ? (
                            <Button variant="ghost" size="icon" title={t("admin.actions.publish")} disabled={pendingActions[`${item.id}:status`]} onClick={() => setResourceStatus(item, "published")}><Eye className="size-4 text-primary" /></Button>
                          ) : null}
                          {item[statusField] === "published" ? (
                            <Button variant="ghost" size="icon" title={t("admin.actions.unpublish")} disabled={pendingActions[`${item.id}:status`]} onClick={() => setResourceStatus(item, "draft")}><EyeOff className="size-4 text-muted-foreground" /></Button>
                          ) : null}
                          {resource.statusOptions?.includes("archived") && item[statusField] !== "archived" ? (
                            <Button variant="ghost" size="icon" title={t("admin.actions.archive")} disabled={pendingActions[`${item.id}:status`]} onClick={() => setResourceStatus(item, "archived")}><Archive className="size-4 text-muted-foreground" /></Button>
                          ) : null}
                          {resource.statusOptions?.includes("active") && resource.statusOptions?.includes("inactive") ? (
                            item[statusField] === "active" ? (
                              <Button variant="ghost" size="icon" title={t("admin.actions.deactivate")} disabled={pendingActions[`${item.id}:status`]} onClick={() => setResourceStatus(item, "inactive")}><X className="size-4 text-muted-foreground" /></Button>
                            ) : (
                              <Button variant="ghost" size="icon" title={t("admin.actions.activate")} disabled={pendingActions[`${item.id}:status`]} onClick={() => setResourceStatus(item, "active")}><Check className="size-4 text-primary" /></Button>
                            )
                          ) : null}
                        </>
                      ) : null}
                      {featuredField && can(resource.updatePermission) ? (
                        <Button variant="ghost" size="icon" title={item[featuredField] ? t("admin.actions.unfeature") : t("admin.actions.feature")} disabled={pendingActions[`${item.id}:featured`]} onClick={() => setFeatured(item, !item[featuredField])}>
                          <Star className={`size-4 ${item[featuredField] ? "fill-primary text-primary" : "text-muted-foreground"}`} />
                        </Button>
                      ) : null}
                      {visibilityField && can(resource.updatePermission) ? (
                        <Button variant="ghost" size="icon" title={item[visibilityField] ? t("admin.actions.hide") : t("admin.actions.show")} disabled={pendingActions[`${item.id}:visibility`]} onClick={() => setVisibility(item, !item[visibilityField])}>
                          {item[visibilityField] ? <Eye className="size-4" /> : <EyeOff className="size-4 text-muted-foreground" />}
                        </Button>
                      ) : null}
                      {can(resource.updatePermission) ? <Button variant="ghost" size="icon" title={t("common.edit")} onClick={() => { setEditing(item); setDialogOpen(true); }}><Pencil className="size-4" /></Button> : null}
                      {can(resource.deletePermission) ? <Button variant="ghost" size="icon" title={t("common.delete")} onClick={() => setDeleteTarget(item)}><Trash2 className="size-4 text-destructive" /></Button> : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <PaginationBar page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl border-border/80 p-6 shadow-2xl sm:max-w-3xl sm:p-7">
          <DialogHeader>
            <DialogTitle>{t(editing ? "admin.form.editTitle" : "admin.form.createTitle", { resource: singular })}</DialogTitle>
            <DialogDescription>{t(editing ? "admin.form.editDescription" : "admin.form.createDescription")}</DialogDescription>
          </DialogHeader>
          <ResourceForm resource={resource} initialValues={editing as Record<string, unknown> | null} onSaved={() => { setDialogOpen(false); refresh(); }} onCancel={() => setDialogOpen(false)} />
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
