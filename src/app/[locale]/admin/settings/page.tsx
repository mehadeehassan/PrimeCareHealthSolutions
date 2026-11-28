"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { adminGet, adminSend, errorMessage } from "@/lib/api";
import { hasPermission } from "@/lib/permissions";
import { useAuth } from "@/components/auth-provider";
import { ImageUpload } from "@/components/admin/ImageUpload";
import type { ImageAsset, LocalizedText, OpeningHour, Settings } from "@/lib/types";

const WEEK_DAYS = ["saturday", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday"];
const SOCIAL_FIELDS = ["facebook", "instagram", "youtube", "linkedin", "x"] as const;
const EMPTY_IMAGE: ImageAsset = { url: "", publicId: "" };

export default function AdminSettingsPage() {
  const t = useTranslations("admin.settings");
  const tFields = useTranslations("admin.fields");
  const tCommon = useTranslations("common");
  const { permissions } = useAuth();
  const queryClient = useQueryClient();
  const canUpdate = hasPermission(permissions, "settings.update");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin", "settings"],
    queryFn: () => adminGet<Settings>("/api/v1/admin/settings").then((r) => r.data),
  });

  const [form, setForm] = useState<Settings | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (data) setForm(data); }, [data]); // eslint-disable-line react-hooks/set-state-in-effect

  function set<K extends keyof Settings>(key: K, value: Settings[K]) { setForm((prev) => (prev ? { ...prev, [key]: value } : prev)); }
  function setAddress(key: "en" | "bn", value: string) { setForm((prev) => (prev ? { ...prev, address: { ...prev.address, [key]: value } } : prev)); }
  function setSocial(key: string, value: string) { setForm((prev) => (prev ? { ...prev, socialLinks: { ...prev.socialLinks, [key]: value } } : prev)); }

  function updateHour(index: number, patch: Partial<OpeningHour>) {
    setForm((prev) => prev ? { ...prev, openingHours: prev.openingHours.map((h, i) => (i === index ? { ...h, ...patch } : h)) } : prev);
  }
  function addHour() { setForm((prev) => prev ? { ...prev, openingHours: [...prev.openingHours, { day: "sunday", open: "", close: "", closed: false }] } : prev); }
  function removeHour(index: number) { setForm((prev) => prev ? { ...prev, openingHours: prev.openingHours.filter((_, i) => i !== index) } : prev); }

  async function save() {
    if (!form) return;
    setSaving(true);
    try {
      const payload = Object.fromEntries(Object.entries(form).filter(([key]) => !["id", "key", "createdAt", "updatedAt"].includes(key)));
      await adminSend("/api/v1/admin/settings", "PATCH", payload);
      toast.success(t("saved"));
      void queryClient.invalidateQueries({ queryKey: ["admin", "settings"] });
    } catch (error) {
      toast.error(errorMessage(error));
    } finally { setSaving(false); }
  }

  if (isLoading) return <Skeleton className="h-96" />;
  if (isError || !form) return <p className="text-sm text-destructive">{tCommon("somethingWentWrong")}</p>;

  const address: LocalizedText = form.address ?? { en: "", bn: "" };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">{t("general")}</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2"><Label>{tFields("centerName")}</Label><Input value={form.centerName} onChange={(e) => set("centerName", e.target.value)} disabled={!canUpdate} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>{tFields("address")} (EN)</Label><Input value={address.en} onChange={(e) => setAddress("en", e.target.value)} disabled={!canUpdate} /></div>
            <div className="space-y-2"><Label>{tFields("address")} (বাংলা)</Label><Input value={address.bn} onChange={(e) => setAddress("bn", e.target.value)} disabled={!canUpdate} /></div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">{t("contact")}</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label>{tFields("phone")}</Label><Input value={form.phone} onChange={(e) => set("phone", e.target.value)} disabled={!canUpdate} placeholder="+8801XXXXXXXXX" /><p className="text-xs text-muted-foreground">{t("phoneHint")}</p></div>
          <div className="space-y-2"><Label>{tFields("whatsapp")}</Label><Input value={form.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} disabled={!canUpdate} placeholder="+8801XXXXXXXXX" /></div>
          <div className="space-y-2 sm:col-span-2"><Label>{tFields("email")}</Label><Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} disabled={!canUpdate} /></div>
          <div className="space-y-2 sm:col-span-2"><Label>{tFields("mapLink")}</Label><Input value={form.mapLink} onChange={(e) => set("mapLink", e.target.value)} disabled={!canUpdate} placeholder="https://www.google.com/maps/..." /><p className="text-xs text-muted-foreground">{t("mapHint")}</p></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between"><CardTitle className="text-base">{t("hours")}</CardTitle>{canUpdate ? <Button type="button" variant="outline" size="sm" onClick={addHour}><Plus className="size-4" /> {tCommon("addItem")}</Button> : null}</CardHeader>
        <CardContent className="space-y-2">
          {form.openingHours.length === 0 ? <p className="text-sm text-muted-foreground">{tCommon("noResults")}</p> : form.openingHours.map((hour, index) => (
            <div key={index} className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-[1fr_1fr_1fr_auto_auto]">
              <select value={hour.day} onChange={(e) => updateHour(index, { day: e.target.value })} disabled={!canUpdate} className="h-9 rounded-md border border-input bg-background px-2 text-sm" aria-label={tFields("day")}>
                {WEEK_DAYS.map((day) => <option key={day} value={day}>{tCommon(`days.${day}`)}</option>)}
              </select>
              <Input type="time" value={hour.open} onChange={(e) => updateHour(index, { open: e.target.value })} disabled={!canUpdate || hour.closed} aria-label={tFields("open")} />
              <Input type="time" value={hour.close} onChange={(e) => updateHour(index, { close: e.target.value })} disabled={!canUpdate || hour.closed} aria-label={tFields("close")} />
              <label className="flex items-center gap-2 text-xs text-muted-foreground"><Switch checked={hour.closed} onCheckedChange={(checked) => updateHour(index, { closed: checked })} disabled={!canUpdate} /> {tFields("closed")}</label>
              {canUpdate ? <Button type="button" variant="ghost" size="icon" onClick={() => removeHour(index)} aria-label={tCommon("remove")}><Trash2 className="size-4 text-destructive" /></Button> : null}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">{t("social")}</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {SOCIAL_FIELDS.map((field) => (
            <div key={field} className="space-y-2"><Label>{tFields(field)}</Label><Input value={form.socialLinks?.[field] ?? ""} onChange={(e) => setSocial(field, e.target.value)} disabled={!canUpdate} placeholder="https://…" /></div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">{t("branding")}</CardTitle></CardHeader>
        <CardContent className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-2"><Label>{tFields("logo")}</Label><ImageUpload value={form.logo ?? EMPTY_IMAGE} onChange={(v) => set("logo", v)} folder="settings" label={tFields("logo")} /><p className="text-xs text-muted-foreground">{t("logoHint")}</p></div>
          <div className="space-y-2"><Label>{tFields("favicon")}</Label><ImageUpload value={form.favicon ?? EMPTY_IMAGE} onChange={(v) => set("favicon", v)} folder="settings" label={tFields("favicon")} /></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">{t("localization")}</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label>{tFields("defaultLanguage")}</Label>
            <Select value={form.defaultLanguage} onValueChange={(v) => set("defaultLanguage", v as Settings["defaultLanguage"])} disabled={!canUpdate}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="en">English</SelectItem><SelectItem value="bn">বাংলা</SelectItem></SelectContent>
            </Select>
          </div>
          <div className="space-y-2"><Label>{tFields("currency")}</Label><Input value={form.currency} onChange={(e) => set("currency", e.target.value)} disabled={!canUpdate} /></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">{t("catalogSorting")}</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <Label>{tFields("testCatalogDefaultSort")}</Label>
          <Select value={form.testCatalogDefaultSort ?? "recommended"} onValueChange={(v) => set("testCatalogDefaultSort", v as NonNullable<Settings["testCatalogDefaultSort"]>)} disabled={!canUpdate}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>{["recommended", "name-asc", "price-asc", "price-desc", "popular", "newest", "fastest-report"].map((value) => <SelectItem key={value} value={value}>{t(`sort.${value}`)}</SelectItem>)}</SelectContent>
          </Select>
        </CardContent>
      </Card>

      {canUpdate ? <div className="flex justify-end"><Button onClick={save} disabled={saving}>{saving ? tCommon("saving") : t("save")}</Button></div> : null}
    </div>
  );
}
