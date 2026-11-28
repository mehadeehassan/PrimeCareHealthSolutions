"use client";

import { useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SmartImage } from "@/components/shared/SmartImage";
import { uploadImage, errorMessage } from "@/lib/api";
import type { ImageAsset } from "@/lib/types";

export function ImageUpload({
  value,
  onChange,
  folder,
  label,
}: {
  value: ImageAsset | null | undefined;
  onChange: (value: ImageAsset) => void;
  folder: string;
  label?: string;
}) {
  const t = useTranslations("admin");
  const tCommon = useTranslations("common");
  const [uploading, setUploading] = useState(false);
  const current: ImageAsset = value ?? { url: "", publicId: "" };

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const result = await uploadImage(file, folder);
      if (!result?.url) {
        toast.error(t("form.uploadError"));
        return;
      }
      onChange({ url: result.url, publicId: result.publicId ?? "" });
      toast.success(t("form.uploadSuccess"));
    } catch (error) {
      toast.error(errorMessage(error) || t("form.uploadError"));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-border/80 bg-slate-50/70 p-3 sm:p-4">
      <div className="flex items-start gap-3">
        <div className="relative size-28 shrink-0 overflow-hidden rounded-xl border border-border bg-white shadow-sm sm:size-32">
          <SmartImage src={current.url} alt={label ?? ""} fill sizes="96px" className="object-cover" />
        </div>
        <div className="flex-1 space-y-2">
          <Input
            value={current.url}
            onChange={(e) => onChange({ ...current, url: e.target.value })}
            placeholder="https://…"
            aria-label="Image URL"
          />
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex">
              <input type="file" accept="image/*" className="sr-only" onChange={handleFile} />
              <span className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-input bg-white px-3 text-xs font-semibold transition hover:border-primary/30 hover:bg-mint">
                <ImagePlus className="size-3.5" /> {uploading ? tCommon("uploading") : t("actions.upload")}
              </span>
            </label>
            {current.url ? (
              <Button type="button" variant="ghost" size="sm" onClick={() => onChange({ url: "", publicId: "" })}>
                <X className="size-3.5" /> {t("actions.remove")}
              </Button>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">{t("form.imageHint")}</p>
        </div>
      </div>
      {current.publicId ? <p className="text-xs text-muted-foreground">ID: {current.publicId}</p> : null}
    </div>
  );
}
