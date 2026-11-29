'use client';

import { ImageUpload } from '@/components/admin/ImageUpload';
import { MultiSelect } from '@/components/admin/MultiSelect';
import { ScheduleEditor } from '@/components/admin/ScheduleEditor';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import type { FieldConfig, ResourceConfig } from '@/lib/admin-resources';
import { adminGet, adminSend, errorDetails, errorMessage } from '@/lib/api';
import { slugify } from '@/lib/localized';
import type {
  Department,
  ImageAsset,
  LocalizedText,
  Role,
  ScheduleItem,
  TestCategory,
} from '@/lib/types';
import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

const EMPTY_LOCALIZED: LocalizedText = { en: '', bn: '' };
const EMPTY_IMAGE: ImageAsset = { url: '', publicId: '' };
const EMPTY_SEO = {
  metaTitle: { ...EMPTY_LOCALIZED },
  metaDescription: { ...EMPTY_LOCALIZED },
  keywords: [],
  ogImage: { ...EMPTY_IMAGE },
};
type QualityExemption = { field: 'sampleRequirements' | 'image'; reason: string };

function emptyFor(field: FieldConfig): unknown {
  switch (field.type) {
    case 'localized':
      return { ...EMPTY_LOCALIZED };
    case 'image':
      return { ...EMPTY_IMAGE };
    case 'boolean':
      return false;
    case 'number':
      return '';
    case 'stringArray':
      return [];
    case 'quality-exemptions':
      return [];
    case 'schedule':
      return [];
    case 'seo':
      return JSON.parse(JSON.stringify(EMPTY_SEO));
    default:
      return '';
  }
}

function isLocalized(value: unknown): value is LocalizedText {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function normalizeInitial(field: FieldConfig, value: unknown): unknown {
  if (value === undefined || value === null) return emptyFor(field);
  if (field.type === 'multiObjectId' && Array.isArray(value)) {
    return value
      .map((entry) =>
        typeof entry === 'object' && entry !== null && 'id' in entry
          ? String((entry as { id: string }).id ?? '')
          : String(entry),
      )
      .filter(Boolean);
  }
  if (field.type === 'objectId') {
    if (typeof value === 'object' && value !== null && 'id' in value)
      return (value as { id: string }).id ?? '';
    return typeof value === 'string' ? value : '';
  }
  if (field.type === 'localized' && !isLocalized(value)) return { en: String(value), bn: '' };
  if (field.type === 'image' && typeof value === 'object') {
    const image = value as ImageAsset;
    return {
      ...image,
      url: image.url ?? '',
      publicId: image.publicId ?? '',
      altText: image.altText ?? { ...EMPTY_LOCALIZED },
    };
  }
  if (field.type === 'number' && value === '') return '';
  return value;
}

export function buildDefaults(
  resource: ResourceConfig,
  initial?: Record<string, unknown>,
): Record<string, unknown> {
  const defaults: Record<string, unknown> = {};
  for (const field of resource.fields) defaults[field.name] = emptyFor(field);
  if (!initial) return defaults;
  for (const field of resource.fields) {
    if (field.name in initial) defaults[field.name] = normalizeInitial(field, initial[field.name]);
  }
  return defaults;
}

function buildPayload(
  resource: ResourceConfig,
  form: Record<string, unknown>,
  includeEmptyFields = false,
): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  for (const field of resource.fields) {
    let value = form[field.name];
    if (value === undefined || value === null) continue;
    if (field.type === 'stringArray') {
      if (typeof value === 'string')
        value = value
          .split(',')
          .map((v) => v.trim())
          .filter(Boolean);
      if (Array.isArray(value) && value.length === 0) {
        payload[field.name] = [];
        continue;
      }
    }
    if (field.type === 'number') {
      if (value === '') {
        if (
          includeEmptyFields &&
          ['price', 'discountPrice', 'reportDeliveryMinutes'].includes(field.name)
        ) {
          payload[field.name] = null;
        }
        continue;
      }
      const num = typeof value === 'number' ? value : Number(value);
      if (Number.isFinite(num)) payload[field.name] = num;
      continue;
    }
    if (field.type === 'quality-exemptions') {
      payload[field.name] = Array.isArray(value) ? value : [];
      continue;
    }
    if (field.type === 'localized') {
      const loc = isLocalized(value) ? value : { en: '', bn: '' };
      const en = (loc.en ?? '').trim();
      const bn = (loc.bn ?? '').trim();
      if (!en && !bn) {
        if (field.required || includeEmptyFields) payload[field.name] = { en, bn };
        continue;
      }
      payload[field.name] = { en, bn };
      continue;
    }
    if (field.type === 'image') {
      const img = (value as ImageAsset) ?? EMPTY_IMAGE;
      payload[field.name] = { ...img, url: img.url ?? '', publicId: img.publicId ?? '' };
      continue;
    }
    if (field.type === 'objectId') {
      if (typeof value === 'string' && value.trim() === '') {
        payload[field.name] = null;
        continue;
      }
      payload[field.name] = value;
      continue;
    }
    if (field.type === 'multiObjectId') {
      payload[field.name] = Array.isArray(value) ? value : [];
      continue;
    }
    if (field.type === 'text' || field.type === 'textarea' || field.type === 'select') {
      if (
        typeof value === 'string' &&
        value.trim() === '' &&
        !field.required &&
        !includeEmptyFields
      )
        continue;
      payload[field.name] = value;
      continue;
    }
    payload[field.name] = value;
  }
  return payload;
}

export function ResourceForm({
  resource,
  initialValues,
  onSaved,
  onCancel,
}: {
  resource: ResourceConfig;
  initialValues?: Record<string, unknown> | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const t = useTranslations();
  const locale = useLocale() as 'en' | 'bn';
  const [form, setForm] = useState<Record<string, unknown>>(() =>
    buildDefaults(resource, initialValues ?? undefined),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const editing = Boolean(initialValues && initialValues.id);

  const optionsSource = useMemo(() => {
    const sources = new Set<string>();
    for (const f of resource.fields) if (f.optionsSource) sources.add(f.optionsSource);
    for (const f of resource.extraFilters ?? []) sources.add(f.optionsSource);
    return [...sources];
  }, [resource]);

  const { data: departments } = useQuery({
    queryKey: ['admin', 'departments', 'options'],
    queryFn: () =>
      adminGet<Department[]>('/api/v1/admin/departments?limit=100').then((r) => r.data ?? []),
    enabled: optionsSource.includes('departments'),
  });
  const { data: testCategories } = useQuery({
    queryKey: ['admin', 'testCategories', 'options'],
    queryFn: () =>
      adminGet<TestCategory[]>('/api/v1/admin/test-categories?limit=100').then((r) => r.data ?? []),
    enabled: optionsSource.includes('testCategories'),
  });
  const { data: roles } = useQuery({
    queryKey: ['admin', 'roles', 'options'],
    queryFn: () => adminGet<Role[]>('/api/v1/admin/roles').then((r) => r.data ?? []),
    enabled: optionsSource.includes('roles'),
  });

  useEffect(() => {
    // Reset form state when switching between records.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setForm(buildDefaults(resource, initialValues ?? undefined));
    setErrors({});
  }, [resource, initialValues]);

  function setValue(name: string, value: unknown) {
    setForm((prev) => ({
      ...prev,
      [name]: value,
      ...(name === 'departmentId' && resource.key === 'tests' ? { categoryIds: [] } : {}),
    }));
  }

  function validate(): boolean {
    const next: Record<string, string> = {};
    for (const field of resource.fields) {
      if (field.type === 'quality-exemptions') {
        const value = form[field.name];
        if (
          Array.isArray(value) &&
          (value as QualityExemption[]).some(
            (entry) => typeof entry.reason !== 'string' || entry.reason.trim().length < 5,
          )
        ) {
          next[field.name] = t('admin.testQuality.exemptionReasonRequired');
        }
        continue;
      }
      if (!field.required) continue;
      const value = form[field.name];
      if (field.type === 'localized') {
        const loc = isLocalized(value) ? value : { en: '', bn: '' };
        if (!loc.en?.trim() && !loc.bn?.trim()) next[field.name] = t('validation.required');
      } else if (field.type === 'image') {
        if (!(value as ImageAsset)?.url?.trim()) next[field.name] = t('validation.required');
      } else if (field.type === 'multiObjectId') {
        if (!Array.isArray(value) || value.length === 0)
          next[field.name] = t('validation.required');
      } else if (field.type === 'number') {
        if (
          value === '' ||
          value === undefined ||
          (typeof value === 'number' && Number.isNaN(value))
        )
          next[field.name] = t('validation.required');
      } else if (typeof value === 'string') {
        if (!value.trim()) next[field.name] = t('validation.required');
      }
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      const firstInvalid = resource.fields.find((field) => next[field.name]);
      if (firstInvalid) {
        const controlId =
          firstInvalid.type === 'localized' ? `${firstInvalid.name}-en` : firstInvalid.name;
        document.getElementById(controlId)?.focus();
      }
    }
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!validate()) {
      toast.error(t('admin.form.validationError'));
      return;
    }
    setSaving(true);
    try {
      const fullPayload = buildPayload(resource, form, editing);
      let payload = fullPayload;
      if (editing) {
        const initialForm = buildDefaults(resource, initialValues ?? undefined);
        const changedFields = resource.fields.filter((field) => {
          const current = form[field.name];
          const previous = initialForm[field.name];
          if (field.type === 'number') {
            const currentNumber = current === '' || current == null ? null : Number(current);
            const previousNumber = previous === '' || previous == null ? null : Number(previous);
            return currentNumber !== previousNumber;
          }
          return JSON.stringify(current) !== JSON.stringify(previous);
        });
        payload = Object.fromEntries(
          changedFields
            .filter((field) => Object.hasOwn(fullPayload, field.name))
            .map((field) => [field.name, fullPayload[field.name]]),
        );
        if (Object.keys(payload).length === 0) {
          onCancel();
          return;
        }
      }
      const id = initialValues?.id as string | undefined;
      await adminSend(
        `${resource.endpoint}${editing ? `/${id}` : ''}`,
        editing ? 'PATCH' : 'POST',
        payload,
      );
      toast.success(t(editing ? 'admin.form.saveSuccess' : 'admin.form.createSuccess'));
      onSaved();
    } catch (error) {
      const details = errorDetails(error);
      toast.error(details[0] || errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  function renderField(field: FieldConfig) {
    const label = t(field.labelKey);
    const groupedField = [
      'localized',
      'multiObjectId',
      'schedule',
      'seo',
      'quality-exemptions',
    ].includes(field.type);
    const error = errors[field.name];
    const value = form[field.name];
    const fullWidth =
      field.type === 'textarea' ||
      field.type === 'localized' ||
      field.type === 'schedule' ||
      field.type === 'seo' ||
      field.type === 'image' ||
      field.type === 'quality-exemptions';

    return (
      <div key={field.name} className={`space-y-2.5 ${fullWidth ? 'sm:col-span-2' : ''}`}>
        <Label {...(!groupedField ? { htmlFor: field.name } : {})}>
          {label}
          {field.required ? (
            ' *'
          ) : (
            <span className="ml-1 text-xs font-normal text-muted-foreground">
              ({t('common.optional')})
            </span>
          )}
        </Label>
        {renderControl(field, value)}
        {field.helpKey ? <p className="text-xs text-muted-foreground">{t(field.helpKey)}</p> : null}
        {error ? (
          <p
            id={`${field.name}-error`}
            role="alert"
            aria-live="polite"
            className="text-xs text-destructive"
          >
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  function renderControl(field: FieldConfig, value: unknown) {
    const id = field.name;
    switch (field.type) {
      case 'localized': {
        const loc = isLocalized(value) ? value : EMPTY_LOCALIZED;
        return (
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor={`${id}-en`} className="text-xs text-muted-foreground">
                English
              </Label>
              <Textarea
                id={`${id}-en`}
                value={loc.en ?? ''}
                onChange={(e) => setValue(id, { ...loc, en: e.target.value })}
                placeholder={t('admin.form.englishPlaceholder')}
                rows={2}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`${id}-bn`} className="text-xs text-muted-foreground">
                বাংলা
              </Label>
              <Textarea
                id={`${id}-bn`}
                value={loc.bn ?? ''}
                onChange={(e) => setValue(id, { ...loc, bn: e.target.value })}
                placeholder={t('admin.form.banglaPlaceholder')}
                rows={2}
              />
            </div>
          </div>
        );
      }
      case 'textarea':
        return (
          <Textarea
            id={id}
            name={id}
            aria-invalid={Boolean(errors[id])}
            value={String(value ?? '')}
            onChange={(e) => setValue(id, e.target.value)}
            placeholder={
              field.placeholder ??
              t('admin.form.textareaPlaceholder', { field: t(field.labelKey).toLocaleLowerCase() })
            }
            rows={4}
            maxLength={field.max}
          />
        );
      case 'number':
        return (
          <Input
            id={id}
            name={id}
            aria-invalid={Boolean(errors[id])}
            type="number"
            value={value === '' ? '' : Number(value ?? 0)}
            min={field.min}
            max={field.max}
            step={field.step ?? 1}
            onChange={(e) => setValue(id, e.target.value)}
            placeholder={field.placeholder ?? String(field.min ?? 0)}
          />
        );
      case 'boolean':
        return (
          <Switch
            id={id}
            name={id}
            checked={value === true}
            onCheckedChange={(checked) => setValue(id, checked)}
          />
        );
      case 'select': {
        const options = field.options ?? [];
        return (
          <Select name={id} value={String(value ?? '')} onValueChange={(v) => setValue(id, v)}>
            <SelectTrigger id={id} className="w-full">
              <SelectValue placeholder={t('admin.form.selectPlaceholder')} />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.labelKey ? t(option.labelKey) : (option.label ?? option.value)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      }
      case 'objectId':
      case 'multiObjectId': {
        const options =
          field.optionsSource === 'departments'
            ? (departments ?? []).map((d) => ({ value: d.id, label: pickName(d.name, locale) }))
            : field.optionsSource === 'testCategories'
              ? (testCategories ?? []).map((c) => ({
                  value: c.id,
                  label: pickName(c.name, locale),
                }))
              : field.optionsSource === 'roles'
                ? (roles ?? []).map((r) => ({ value: r.name, label: r.label }))
                : [];
        const parentId = field.dependsOn ? String(form[field.dependsOn] ?? '') : '';
        const filteredOptions =
          field.optionsSource === 'testCategories' && parentId
            ? options.filter((option) => {
                const category = (testCategories ?? []).find((item) => item.id === option.value);
                const department = category?.departmentId;
                const categoryDepartmentId =
                  typeof department === 'string' ? department : department?.id;
                return categoryDepartmentId === parentId;
              })
            : options;
        if (field.type === 'multiObjectId') {
          const selected = Array.isArray(value) ? value.map(String) : [];
          return (
            <MultiSelect
              value={selected}
              onChange={(next) => setValue(id, next)}
              label={t(field.labelKey)}
              emptyLabel={t('admin.form.selectPlaceholder')}
              options={filteredOptions}
            />
          );
        }
        return (
          <Select
            value={String(value ?? '')}
            onValueChange={(v) => setValue(id, v === '__none' ? '' : v)}
          >
            <SelectTrigger id={id} className="w-full">
              <SelectValue placeholder={t('admin.form.selectPlaceholder')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none">{t('common.none')}</SelectItem>
              {filteredOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      }
      case 'image':
        return (
          <ImageUpload
            id={id}
            name={id}
            value={(value as ImageAsset) ?? EMPTY_IMAGE}
            onChange={(v) => setValue(id, v)}
            folder={field.folder ?? resource.uploadFolder}
            label={t(field.labelKey)}
          />
        );
      case 'quality-exemptions': {
        const exemptions = Array.isArray(value) ? (value as QualityExemption[]) : [];
        const choices: Array<{ field: QualityExemption['field']; labelKey: string }> = [
          {
            field: 'sampleRequirements',
            labelKey: 'admin.testQuality.sampleRequirementsNotApplicable',
          },
          { field: 'image', labelKey: 'admin.testQuality.imageNotApplicable' },
        ];
        return (
          <div className="space-y-4 rounded-xl border border-border bg-muted/30 p-4">
            <p className="text-sm text-muted-foreground">
              {t('admin.testQuality.exemptionsDescription')}
            </p>
            {choices.map((choice) => {
              const exemption = exemptions.find((entry) => entry.field === choice.field);
              const reasonId = `${id}-${choice.field}-reason`;
              return (
                <div key={choice.field} className="space-y-2">
                  <label
                    htmlFor={`${id}-${choice.field}`}
                    className="flex items-start gap-2 text-sm font-medium"
                  >
                    <input
                      id={`${id}-${choice.field}`}
                      name={`${id}.${choice.field}`}
                      type="checkbox"
                      checked={Boolean(exemption)}
                      onChange={(event) => {
                        const next = event.target.checked
                          ? [...exemptions, { field: choice.field, reason: '' }]
                          : exemptions.filter((entry) => entry.field !== choice.field);
                        setValue(id, next);
                      }}
                      className="mt-0.5 size-4 rounded border-input accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    />
                    {t(choice.labelKey)}
                  </label>
                  {exemption ? (
                    <div className="space-y-1.5 pl-6">
                      <Label htmlFor={reasonId} className="text-xs text-muted-foreground">
                        {t('admin.testQuality.exemptionReason')}
                      </Label>
                      <Textarea
                        id={reasonId}
                        name={reasonId}
                        value={exemption.reason}
                        onChange={(event) =>
                          setValue(
                            id,
                            exemptions.map((entry) =>
                              entry.field === choice.field
                                ? { ...entry, reason: event.target.value }
                                : entry,
                            ),
                          )
                        }
                        maxLength={500}
                        rows={2}
                      />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        );
      }
      case 'schedule':
        return (
          <ScheduleEditor
            value={(value as ScheduleItem[]) ?? []}
            onChange={(v) => setValue(id, v)}
          />
        );
      case 'stringArray':
        return (
          <Input
            id={id}
            value={Array.isArray(value) ? value.join(', ') : String(value ?? '')}
            onChange={(e) => setValue(id, e.target.value)}
            placeholder={t('admin.form.keywordsHint')}
          />
        );
      case 'seo': {
        const seo = (value as typeof EMPTY_SEO) ?? EMPTY_SEO;
        return (
          <div className="space-y-4 rounded-2xl border border-border/80 bg-slate-50/70 p-4 sm:p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">{t('admin.fields.metaTitle')} EN</Label>
                <Input
                  value={seo.metaTitle.en ?? ''}
                  onChange={(e) =>
                    setValue(id, { ...seo, metaTitle: { ...seo.metaTitle, en: e.target.value } })
                  }
                  placeholder={t('admin.form.englishPlaceholder')}
                />
                <Input
                  value={seo.metaTitle.bn ?? ''}
                  onChange={(e) =>
                    setValue(id, { ...seo, metaTitle: { ...seo.metaTitle, bn: e.target.value } })
                  }
                  placeholder={t('admin.form.banglaPlaceholder')}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">{t('admin.fields.metaDescription')}</Label>
                <Textarea
                  value={seo.metaDescription.en ?? ''}
                  onChange={(e) =>
                    setValue(id, {
                      ...seo,
                      metaDescription: { ...seo.metaDescription, en: e.target.value },
                    })
                  }
                  placeholder={t('admin.form.englishPlaceholder')}
                  rows={2}
                />
                <Textarea
                  value={seo.metaDescription.bn ?? ''}
                  onChange={(e) =>
                    setValue(id, {
                      ...seo,
                      metaDescription: { ...seo.metaDescription, bn: e.target.value },
                    })
                  }
                  placeholder={t('admin.form.banglaPlaceholder')}
                  rows={2}
                />
              </div>
            </div>
            <Input
              value={Array.isArray(seo.keywords) ? seo.keywords.join(', ') : ''}
              onChange={(e) =>
                setValue(id, {
                  ...seo,
                  keywords: e.target.value
                    .split(',')
                    .map((k) => k.trim())
                    .filter(Boolean),
                })
              }
              placeholder={t('admin.fields.keywords')}
            />
            <ImageUpload
              value={seo.ogImage ?? EMPTY_IMAGE}
              onChange={(v) => setValue(id, { ...seo, ogImage: v })}
              folder="pages"
              label={t('admin.fields.ogImage')}
            />
          </div>
        );
      }
      default:
        return (
          <>
            <Input
              id={id}
              name={id}
              aria-invalid={Boolean(errors[id])}
              value={String(value ?? '')}
              maxLength={field.max}
              onChange={(e) => setValue(id, e.target.value)}
              placeholder={
                field.placeholder ??
                t('admin.form.textPlaceholder', { field: t(field.labelKey).toLocaleLowerCase() })
              }
            />
            {field.name === 'slug' && typeof value === 'string' && value === '' ? null : null}
          </>
        );
    }
  }

  const sections: Array<{ key: string; labelKey: string; fields: FieldConfig[] }> = [
    { key: 'basic', labelKey: 'admin.form.basicInfo', fields: [] },
    { key: 'content', labelKey: 'admin.form.contentSection', fields: [] },
    { key: 'schedule', labelKey: 'admin.form.scheduleSection', fields: [] },
    { key: 'publishing', labelKey: 'admin.form.publishing', fields: [] },
    { key: 'seo', labelKey: 'admin.fields.seo', fields: [] },
  ].map((section) => ({
    ...section,
    fields: resource.fields.filter((f) => (f.section ?? 'basic') === section.key),
  }));

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <p className="text-xs text-muted-foreground">{t('admin.form.requiredHint')}</p>
      {sections
        .filter((s) => s.fields.length)
        .map((section) => (
          <fieldset
            key={section.key}
            className="space-y-5 rounded-2xl border border-border/80 bg-white p-4 sm:p-5"
          >
            <legend className="px-2 text-sm font-semibold tracking-tight text-foreground">
              {t(section.labelKey)}
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">{section.fields.map(renderField)}</div>
          </fieldset>
        ))}
      <div className="sticky bottom-0 -mx-1 flex items-center justify-end gap-2 border-t border-border bg-white/95 px-1 pt-4 backdrop-blur">
        <Button type="button" variant="outline" onClick={onCancel}>
          {t('admin.actions.cancel')}
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? t('common.saving') : t(editing ? 'admin.actions.save' : 'admin.actions.addNew')}
        </Button>
      </div>
    </form>
  );
}

function pickName(value: LocalizedText, locale: 'en' | 'bn'): string {
  return value?.[locale] || value?.en || value?.bn || '—';
}

// Re-export slugify for callers that auto-generate slugs.
export { slugify };
