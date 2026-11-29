'use client';

import { SmartImage } from '@/components/shared/SmartImage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { errorMessage, uploadImage } from '@/lib/api';
import type { ImageAsset } from '@/lib/types';
import { ImagePlus, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

export function ImageUpload({
  value,
  onChange,
  folder,
  label,
  id,
  name,
}: {
  value: ImageAsset | null | undefined;
  onChange: (value: ImageAsset) => void;
  folder: string;
  label?: string;
  id?: string;
  name?: string;
}) {
  const t = useTranslations('admin');
  const tCommon = useTranslations('common');
  const [uploading, setUploading] = useState(false);
  const current: ImageAsset = value ?? {
    url: '',
    publicId: '',
    altText: { en: '', bn: '' },
  };
  const inputId = id ?? 'image-url';
  const inputName = name ?? inputId;

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const result = await uploadImage(file, folder);
      if (!result?.url) {
        toast.error(t('form.uploadError'));
        return;
      }
      onChange({
        ...current,
        ...result,
        publicId: result.publicId ?? '',
      });
      toast.success(t('form.uploadSuccess'));
    } catch (error) {
      toast.error(errorMessage(error) || t('form.uploadError'));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-border/80 bg-slate-50/70 p-3 sm:p-4">
      <div className="flex items-start gap-3">
        <div className="relative size-28 shrink-0 overflow-hidden rounded-xl border border-border bg-white shadow-sm sm:size-32">
          <SmartImage
            src={current.url}
            alt={label ?? ''}
            fill
            sizes="96px"
            className="object-cover"
          />
        </div>
        <div className="flex-1 space-y-2">
          <Input
            id={inputId}
            name={`${inputName}.url`}
            value={current.url}
            disabled={uploading}
            onChange={(e) =>
              onChange({
                url: e.target.value,
                publicId: '',
                altText: current.altText ?? { en: '', bn: '' },
              })
            }
            placeholder="https://…"
            aria-label={`${label ?? t('fields.image')} URL`}
          />
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex">
              <input
                id={`${inputId}-file`}
                name={`${inputName}.file`}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={uploading}
                onChange={handleFile}
              />
              <span className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-input bg-white px-3 text-xs font-semibold transition hover:border-primary/30 hover:bg-mint">
                <ImagePlus className="size-3.5" />{' '}
                {uploading ? tCommon('uploading') : t('actions.upload')}
              </span>
            </label>
            {current.url ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={uploading}
                onClick={() => onChange({ url: '', publicId: '', altText: { en: '', bn: '' } })}
              >
                <X className="size-3.5" /> {t('actions.remove')}
              </Button>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">{t('form.imageHint')}</p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          name={`${inputName}.altText.en`}
          value={current.altText?.en ?? ''}
          disabled={uploading}
          onChange={(e) =>
            onChange({
              ...current,
              altText: { en: e.target.value, bn: current.altText?.bn ?? '' },
            })
          }
          placeholder={t('form.altTextEnglish')}
          aria-label={t('form.altTextEnglish')}
        />
        <Input
          name={`${inputName}.altText.bn`}
          value={current.altText?.bn ?? ''}
          disabled={uploading}
          onChange={(e) =>
            onChange({
              ...current,
              altText: { en: current.altText?.en ?? '', bn: e.target.value },
            })
          }
          placeholder={t('form.altTextBangla')}
          aria-label={t('form.altTextBangla')}
        />
      </div>
      {current.publicId ? (
        <p className="text-xs text-muted-foreground">ID: {current.publicId}</p>
      ) : null}
    </div>
  );
}
