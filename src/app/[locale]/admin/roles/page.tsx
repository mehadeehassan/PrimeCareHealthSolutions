"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Plus, Pencil, Trash2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { adminGet, adminSend, errorMessage } from "@/lib/api";
import { hasPermission, PERMISSION_GROUPS } from "@/lib/permissions";
import { useAuth } from "@/components/auth-provider";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { EmptyState } from "@/components/shared/States";
import type { Role } from "@/lib/types";

interface RoleForm { name: string; label: string; description: string; permissions: string[] }

const EMPTY: RoleForm = { name: "", label: "", description: "", permissions: [] };

export default function AdminRolesPage() {
  const t = useTranslations("admin.roles");
  const tPerms = useTranslations("admin.permissions");
  const tCommon = useTranslations("common");
  const queryClient = useQueryClient();
  const { permissions } = useAuth();
  const can = (p: string) => hasPermission(permissions, p);

  const { data: roles, isLoading, isError } = useQuery({
    queryKey: ["admin", "roles"],
    queryFn: () => adminGet<Role[]>("/api/v1/admin/roles").then((r) => r.data ?? []),
  });

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Role | null>(null);
  const [form, setForm] = useState<RoleForm>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Role | null>(null);

  function refresh() { void queryClient.invalidateQueries({ queryKey: ["admin", "roles"] }); }

  function openCreate() { setEditing(null); setForm(EMPTY); setOpen(true); }
  function openEdit(role: Role) { setEditing(role); setForm({ name: role.name, label: role.label, description: role.description, permissions: [...role.permissions] }); setOpen(true); }

  function togglePermission(permission: string, checked: boolean) {
    setForm((prev) => ({ ...prev, permissions: checked ? [...prev.permissions, permission] : prev.permissions.filter((p) => p !== permission) }));
  }

  async function save() {
    if (form.permissions.length === 0) { toast.error(t("selectPermissions")); return; }
    setSaving(true);
    try {
      if (editing) {
        await adminSend(`/api/v1/admin/roles/${editing.name}`, "PATCH", { label: form.label, description: form.description, ...(editing.name !== "super_admin" ? { permissions: form.permissions } : {}) });
        if (editing.name !== "super_admin") {
          await adminSend(`/api/v1/admin/roles/${editing.name}/permissions`, "PUT", { permissions: form.permissions });
        }
        toast.success(t("updateSuccess"));
      } else {
        await adminSend("/api/v1/admin/roles", "POST", form);
        toast.success(t("createSuccess"));
      }
      setOpen(false); setForm(EMPTY); refresh();
    } catch (error) { toast.error(errorMessage(error)); }
    finally { setSaving(false); }
  }

  async function remove() {
    if (!deleteTarget) return;
    try { await adminSend(`/api/v1/admin/roles/${deleteTarget.name}`, "DELETE"); toast.success(t("deleteSuccess")); setDeleteTarget(null); refresh(); }
    catch (error) { toast.error(errorMessage(error)); }
  }

  const readOnlyPermissions = editing?.name === "super_admin";

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1><p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p></div>
        {can("roles.create") ? <Button onClick={openCreate}><Plus className="size-4" /> {t("addRole")}</Button> : null}
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <Table>
          <TableHeader><TableRow><TableHead>{t("name")}</TableHead><TableHead>{t("label")}</TableHead><TableHead className="hidden md:table-cell">{t("permissions")}</TableHead><TableHead>{tCommon("type")}</TableHead><TableHead className="text-right">{tCommon("actions")}</TableHead></TableRow></TableHeader>
          <TableBody>
            {isLoading ? Array.from({ length: 3 }).map((_, i) => <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-6 w-full" /></TableCell></TableRow>)
              : isError ? <TableRow><TableCell colSpan={5} className="text-center text-destructive">{t("noRoles")}</TableCell></TableRow>
              : (roles ?? []).length === 0 ? <TableRow><TableCell colSpan={5} className="p-6"><EmptyState title={t("noRoles")} /></TableCell></TableRow>
              : roles!.map((role) => (
                <TableRow key={role.name}>
                  <TableCell className="font-medium">{role.name}</TableCell>
                  <TableCell>{role.label}</TableCell>
                  <TableCell className="hidden md:table-cell text-sm text-muted-foreground">{role.permissions.includes("*") ? "*" : role.permissions.length}</TableCell>
                  <TableCell>{role.isSystem ? <Badge variant="secondary"><ShieldCheck className="mr-1 size-3" /> {t("systemRole")}</Badge> : <Badge variant="outline">{t("customRole")}</Badge>}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {can("roles.update") ? <Button variant="ghost" size="icon" title={tCommon("edit")} onClick={() => openEdit(role)}><Pencil className="size-4" /></Button> : null}
                      {can("roles.delete") && !role.isSystem ? <Button variant="ghost" size="icon" title={tCommon("delete")} onClick={() => setDeleteTarget(role)}><Trash2 className="size-4 text-destructive" /></Button> : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>{editing ? t("editRole") : t("addRole")}</DialogTitle><DialogDescription>{t("permissionGroups")}</DialogDescription></DialogHeader>
          <div className="space-y-4">
            {!editing ? <div className="space-y-2"><Label>{t("name")}</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t("namePlaceholder")} /><p className="text-xs text-muted-foreground">{t("nameHint")}</p></div> : null}
            <div className="space-y-2"><Label>{t("label")}</Label><Input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder={t("labelPlaceholder")} /></div>
            <div className="space-y-2"><Label>{t("description")}</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder={t("descriptionPlaceholder")} rows={2} /></div>
            <fieldset className="space-y-3 rounded-md border border-border p-4" disabled={readOnlyPermissions}>
              <legend className="px-1 text-sm font-semibold">{t("permissions")}</legend>
              {readOnlyPermissions ? <p className="text-xs text-muted-foreground">{t("systemHint")}</p> : null}
              <div className="grid gap-3 sm:grid-cols-2">
                {Object.entries(PERMISSION_GROUPS).map(([resource, actions]) => (
                  <div key={resource} className="rounded-md border border-border p-3">
                    <p className="mb-2 text-sm font-medium">{tPerms(resource)}</p>
                    <div className="space-y-1.5">
                      {actions.map((action) => {
                        const permission = `${resource}.${action}`;
                        return (
                          <label key={permission} className="flex items-center gap-2 text-sm">
                            <Checkbox checked={form.permissions.includes(permission)} onCheckedChange={(checked) => togglePermission(permission, checked === true)} />
                            {tPerms(action)}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </fieldset>
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>{tCommon("cancel")}</Button><Button onClick={save} disabled={saving}>{tCommon("save")}</Button></div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)} title={t("deleteTitle")} description={t("deleteDescription")} onConfirm={remove} />
    </div>
  );
}
