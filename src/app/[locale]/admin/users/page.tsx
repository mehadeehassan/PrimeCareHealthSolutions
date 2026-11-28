"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useLocale, useTranslations } from "next-intl";
import { Search, Plus, Eye, Pencil, Shield, UserX, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { adminGet, adminSend, errorMessage, queryString } from "@/lib/api";
import { hasPermission } from "@/lib/permissions";
import { formatDate } from "@/lib/localized";
import { useAuth } from "@/components/auth-provider";
import { PaginationBar } from "@/components/shared/PaginationBar";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { EmptyState } from "@/components/shared/States";
import type { AdminUser, Pagination, Role } from "@/lib/types";

const EMPTY = { name: "", email: "", password: "", role: "admin", phone: "" };

export default function AdminUsersPage() {
  const t = useTranslations("admin.users");
  const tCommon = useTranslations("common");
  const tAdmin = useTranslations("admin");
  const locale = useLocale() as "en" | "bn";
  const queryClient = useQueryClient();
  const { permissions, user: currentUser } = useAuth();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(EMPTY);
  const [creating, setCreating] = useState(false);

  const [editTarget, setEditTarget] = useState<AdminUser | null>(null);
  const [detailTarget, setDetailTarget] = useState<AdminUser | null>(null);
  const [editForm, setEditForm] = useState({ name: "", phone: "" });
  const [saving, setSaving] = useState(false);

  const [roleTarget, setRoleTarget] = useState<AdminUser | null>(null);
  const [roleValue, setRoleValue] = useState("admin");

  const [suspendTarget, setSuspendTarget] = useState<AdminUser | null>(null);
  const [suspendReason, setSuspendReason] = useState("");
  const [pendingUsers, setPendingUsers] = useState<Record<string, boolean>>({});

  const can = (p: string) => hasPermission(permissions, p);

  const queryKey = ["admin", "users", page, appliedSearch, roleFilter, statusFilter];
  const { data, isLoading, isError } = useQuery({
    queryKey,
    queryFn: async () => {
      const response = await adminGet<AdminUser[]>(`/api/v1/admin/users${queryString({ page, limit: 10, search: appliedSearch || undefined, role: roleFilter || undefined, status: statusFilter || undefined })}`);
      return { items: response.data ?? [], pagination: response.pagination ?? { page, limit: 10, total: 0, totalPages: 1 } as Pagination };
    },
  });

  const { data: roles } = useQuery({
    queryKey: ["admin", "roles"],
    queryFn: () => adminGet<Role[]>("/api/v1/admin/roles").then((r) => r.data ?? []),
    enabled: can("roles.view") || can("users.create") || can("users.update"),
  });

  const roleOptions = roles ?? [];

  const items = data?.items ?? [];
  const pagination = data?.pagination ?? { page: 1, limit: 10, total: 0, totalPages: 1 };

  function refresh() { void queryClient.invalidateQueries({ queryKey: ["admin", "users"] }); }
  async function run(promise: Promise<unknown>, message: string, onDone?: () => void, userChange?: { id: string; changes: Partial<AdminUser> }) {
    try {
      await promise;
      if (userChange) {
        queryClient.setQueriesData<{ items: AdminUser[]; pagination: Pagination }>({
          predicate: (query) => query.queryKey[0] === "admin" && query.queryKey[1] === "users",
        }, (current) => current ? { ...current, items: current.items.map((user) => user.id === userChange.id ? { ...user, ...userChange.changes } : user) } : current);
      }
      toast.success(message); refresh(); onDone?.();
    }
    catch (error) { toast.error(errorMessage(error)); }
  }

  async function createUser() {
    setCreating(true);
    try { await adminSend("/api/v1/admin/users", "POST", createForm); toast.success(t("createSuccess")); setCreateOpen(false); setCreateForm(EMPTY); refresh(); }
    catch (error) { toast.error(errorMessage(error)); }
    finally { setCreating(false); }
  }

  async function saveEdit() {
    if (!editTarget) return;
    setSaving(true);
    try { await adminSend(`/api/v1/admin/users/${editTarget.id}`, "PATCH", editForm); toast.success(t("updateSuccess")); setEditTarget(null); refresh(); }
    catch (error) { toast.error(errorMessage(error)); }
    finally { setSaving(false); }
  }

  function changeRole() {
    if (!roleTarget || pendingUsers[roleTarget.id]) return;
    setPendingUsers((current) => ({ ...current, [roleTarget.id]: true }));
    void run(adminSend(`/api/v1/admin/users/${roleTarget.id}/role`, "PATCH", { role: roleValue }), t("roleSuccess"), () => setRoleTarget(null), { id: roleTarget.id, changes: { role: roleValue } }).finally(() => setPendingUsers((current) => ({ ...current, [roleTarget.id]: false })));
  }
  function suspend() {
    if (!suspendTarget || pendingUsers[suspendTarget.id]) return;
    setPendingUsers((current) => ({ ...current, [suspendTarget.id]: true }));
    void run(adminSend(`/api/v1/admin/users/${suspendTarget.id}/suspend`, "PATCH", { reason: suspendReason }), t("suspendSuccess"), () => { setSuspendTarget(null); setSuspendReason(""); }, { id: suspendTarget.id, changes: { banned: true, banReason: suspendReason } }).finally(() => setPendingUsers((current) => ({ ...current, [suspendTarget.id]: false })));
  }
  function activate(id: string) {
    if (pendingUsers[id]) return;
    setPendingUsers((current) => ({ ...current, [id]: true }));
    void run(adminSend(`/api/v1/admin/users/${id}/activate`, "PATCH"), t("activateSuccess"), undefined, { id, changes: { banned: false, banReason: null } }).finally(() => setPendingUsers((current) => ({ ...current, [id]: false })));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        {can("users.create") ? <Button onClick={() => setCreateOpen(true)}><Plus className="size-4" /> {t("addUser")}</Button> : null}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <form onSubmit={(e) => { e.preventDefault(); setPage(1); setAppliedSearch(search); }} className="flex flex-1 items-center gap-2">
          <div className="relative max-w-xs flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("searchPlaceholder")} className="pl-9" /></div>
          <Button type="submit" variant="outline" size="sm">{tAdmin("actions.search")}</Button>
        </form>
        <select value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }} className="h-9 rounded-md border border-input bg-background px-2 text-sm" aria-label={t("allRoles")}><option value="">{t("allRoles")}</option>{roleOptions.map((r) => <option key={r.name} value={r.name}>{r.label}</option>)}</select>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="h-9 rounded-md border border-input bg-background px-2 text-sm" aria-label={t("allStatuses")}><option value="">{t("allStatuses")}</option><option value="active">{t("active")}</option><option value="suspended">{t("suspended")}</option></select>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <Table>
          <TableHeader><TableRow><TableHead>{t("name")}</TableHead><TableHead>{t("email")}</TableHead><TableHead>{t("role")}</TableHead><TableHead>{t("status")}</TableHead><TableHead className="hidden md:table-cell">{t("created")}</TableHead><TableHead className="text-right">{tCommon("actions")}</TableHead></TableRow></TableHeader>
          <TableBody>
            {isLoading ? Array.from({ length: 5 }).map((_, i) => <TableRow key={i}><TableCell colSpan={6}><Skeleton className="h-6 w-full" /></TableCell></TableRow>)
              : isError ? <TableRow><TableCell colSpan={6} className="text-center text-destructive">{tAdmin("errors.server")}</TableCell></TableRow>
              : items.length === 0 ? <TableRow><TableCell colSpan={6} className="p-6"><EmptyState title={t("noUsers")} /></TableCell></TableRow>
              : items.map((u) => {
                const isSelf = currentUser?.id === u.id;
                return (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.name}</TableCell>
                    <TableCell className="text-sm">{u.email}</TableCell>
                    <TableCell><StatusBadge status={u.role} label={u.role} /></TableCell>
                    <TableCell><StatusBadge status={u.banned ? "suspended" : "active"} label={u.banned ? t("suspended") : t("active")} /></TableCell>
                    <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{formatDate(u.createdAt, locale)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {can("users.view") ? <Button variant="ghost" size="icon" title={tAdmin("actions.view")} onClick={() => setDetailTarget(u)}><Eye className="size-4" /></Button> : null}
                        {can("users.update") ? <Button variant="ghost" size="icon" title={tAdmin("actions.edit")} onClick={() => { setEditTarget(u); setEditForm({ name: u.name, phone: u.phone ?? "" }); }}><Pencil className="size-4" /></Button> : null}
                        {can("users.update") && !isSelf ? <Button variant="ghost" size="icon" disabled={pendingUsers[u.id]} title={t("changeRole")} onClick={() => { setRoleTarget(u); setRoleValue(u.role); }}><Shield className="size-4" /></Button> : null}
                        {can("users.suspend") && !isSelf ? (u.banned ? <Button variant="ghost" size="icon" disabled={pendingUsers[u.id]} title={t("activate")} onClick={() => activate(u.id)}><UserCheck className="size-4 text-primary" /></Button> : <Button variant="ghost" size="icon" disabled={pendingUsers[u.id]} title={t("suspend")} onClick={() => setSuspendTarget(u)}><UserX className="size-4 text-destructive" /></Button>) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
          </TableBody>
        </Table>
      </div>

      <PaginationBar page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />

      <Dialog open={!!detailTarget} onOpenChange={(o) => !o && setDetailTarget(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("userDetails")}</DialogTitle><DialogDescription>{detailTarget?.email}</DialogDescription></DialogHeader>
          {detailTarget ? <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 text-sm">
            <dt className="font-medium">{t("name")}</dt><dd>{detailTarget.name}</dd>
            <dt className="font-medium">{t("email")}</dt><dd className="break-all">{detailTarget.email}</dd>
            <dt className="font-medium">{t("phone")}</dt><dd>{detailTarget.phone || "—"}</dd>
            <dt className="font-medium">{t("role")}</dt><dd>{detailTarget.role}</dd>
            <dt className="font-medium">{t("status")}</dt><dd>{detailTarget.banned ? t("suspended") : t("active")}</dd>
            <dt className="font-medium">{t("created")}</dt><dd>{formatDate(detailTarget.createdAt, locale, true)}</dd>
            {detailTarget.banReason ? <><dt className="font-medium">{t("suspendReason")}</dt><dd>{detailTarget.banReason}</dd></> : null}
          </dl> : null}
        </DialogContent>
      </Dialog>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("addUser")}</DialogTitle><DialogDescription>{t("passwordHint")}</DialogDescription></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-2"><Label>{t("name")}</Label><Input value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} placeholder={t("namePlaceholder")} /></div>
            <div className="space-y-2"><Label>{t("email")}</Label><Input type="email" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} placeholder={t("emailPlaceholder")} /></div>
            <div className="space-y-2"><Label>{t("password")}</Label><Input type="password" value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} placeholder={t("passwordPlaceholder")} /></div>
            <div className="space-y-2"><Label>{t("role")}</Label><Select value={createForm.role} onValueChange={(v) => setCreateForm({ ...createForm, role: v })}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{roleOptions.map((r) => <SelectItem key={r.name} value={r.name}>{r.label}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-2"><Label>{t("phone")}</Label><Input value={createForm.phone} onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })} placeholder={t("phonePlaceholder")} /></div>
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setCreateOpen(false)}>{tCommon("cancel")}</Button><Button onClick={createUser} disabled={creating}>{tCommon("save")}</Button></div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editTarget} onOpenChange={(o) => !o && setEditTarget(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("editUser")}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-2"><Label>{t("name")}</Label><Input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} placeholder={t("namePlaceholder")} /></div>
            <div className="space-y-2"><Label>{t("phone")}</Label><Input value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} placeholder={t("phonePlaceholder")} /></div>
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setEditTarget(null)}>{tCommon("cancel")}</Button><Button onClick={saveEdit} disabled={saving}>{tCommon("save")}</Button></div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!roleTarget} onOpenChange={(o) => !o && setRoleTarget(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("changeRole")}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Label>{t("role")}</Label>
            <Select value={roleValue} onValueChange={setRoleValue}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{roleOptions.map((r) => <SelectItem key={r.name} value={r.name}>{r.label}</SelectItem>)}</SelectContent></Select>
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setRoleTarget(null)}>{tCommon("cancel")}</Button><Button onClick={changeRole}>{t("changeRole")}</Button></div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!suspendTarget} onOpenChange={(o) => !o && setSuspendTarget(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("suspend")}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-2"><Label>{t("suspendReason")}</Label><Textarea value={suspendReason} onChange={(e) => setSuspendReason(e.target.value)} placeholder={t("suspendReasonPlaceholder")} rows={3} /></div>
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setSuspendTarget(null)}>{tCommon("cancel")}</Button><Button variant="destructive" onClick={suspend}>{t("suspend")}</Button></div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
