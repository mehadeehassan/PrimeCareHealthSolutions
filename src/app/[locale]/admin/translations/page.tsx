"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { AbstractIntlMessages } from "next-intl";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { adminGet, adminSend, errorMessage } from "@/lib/api";
import { hasPermission } from "@/lib/permissions";
import { useAuth } from "@/components/auth-provider";

interface TranslationCatalog {
  messages: Record<"en" | "bn", AbstractIntlMessages>;
}

function isMessageCatalog(value: unknown): value is AbstractIntlMessages {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  return Object.values(value).every(
    (child) => typeof child === "string" || isMessageCatalog(child),
  );
}

function parseCatalog(source: string): AbstractIntlMessages {
  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch {
    throw new Error("invalid-json");
  }
  if (!isMessageCatalog(parsed)) throw new Error("invalid-json");
  return parsed;
}

export default function AdminTranslationsPage() {
  const t = useTranslations("admin.translations");
  const { permissions } = useAuth();
  const queryClient = useQueryClient();
  const canUpdate = hasPermission(permissions, "translations.update");
  const [drafts, setDrafts] = useState<Partial<Record<"en" | "bn", string>>>({});
  const [saving, setSaving] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin", "translations"],
    queryFn: () =>
      adminGet<TranslationCatalog>("/api/v1/admin/translations").then((response) => response.data),
  });

  const english = drafts.en ?? (data ? JSON.stringify(data.messages.en, null, 2) : "");
  const bangla = drafts.bn ?? (data ? JSON.stringify(data.messages.bn, null, 2) : "");

  async function save() {
    if (!data || saving) return;
    let messages: TranslationCatalog["messages"];
    try {
      messages = {
        en: parseCatalog(english),
        bn: parseCatalog(bangla),
      };
    } catch {
      toast.error(t("invalidJson"));
      return;
    }

    setSaving(true);
    try {
      const response = await adminSend<TranslationCatalog>(
        "/api/v1/admin/translations",
        "PUT",
        { messages },
      );
      queryClient.setQueryData(["admin", "translations"], response.data);
      setDrafts({
        en: JSON.stringify(response.data.messages.en, null, 2),
        bn: JSON.stringify(response.data.messages.bn, null, 2),
      });
      toast.success(t("saveSuccess"));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  if (isLoading) return <Skeleton className="h-96" />;
  if (isError || !data) {
    return <p className="text-sm text-destructive">{t("loadError")}</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
        <p className="mt-2 text-xs text-muted-foreground">{t("jsonHelp")}</p>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        {([
          ["en", t("english"), english],
          ["bn", t("bangla"), bangla],
        ] as const).map(([locale, label, value]) => (
          <Card key={locale}>
            <CardHeader><CardTitle className="text-base">{label}</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <Label htmlFor={`translation-${locale}`}>{label}</Label>
              <Textarea
                id={`translation-${locale}`}
                value={value}
                onChange={(event) => setDrafts((current) => ({ ...current, [locale]: event.target.value }))}
                disabled={!canUpdate || saving}
                spellCheck={false}
                className="min-h-[32rem] resize-y font-mono text-xs leading-5"
              />
            </CardContent>
          </Card>
        ))}
      </div>

      {canUpdate ? (
        <div className="flex justify-end">
          <Button onClick={save} disabled={saving}>
            {saving ? t("saving") : t("save")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
