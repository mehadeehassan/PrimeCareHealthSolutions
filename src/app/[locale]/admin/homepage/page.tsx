/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { ImageUpload } from '@/components/admin/ImageUpload';
import { MultiSelect } from '@/components/admin/MultiSelect';
import { useAuth } from '@/components/auth-provider';
import { SmartImage } from '@/components/shared/SmartImage';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { adminGet, adminSend, errorMessage } from '@/lib/api';
import { pickLocalized } from '@/lib/localized';
import { hasPermission } from '@/lib/permissions';
import type {
  DiagnosticTest,
  Doctor,
  DoctorHeroSlide,
  Faq,
  GalleryItem,
  HealthPackage,
  Homepage,
  Locale,
  LocalizedText,
  NavigationItem,
  Service,
  Testimonial,
} from '@/lib/types';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

const EMPTY_LOCALIZED: LocalizedText = { en: '', bn: '' };
const CONTENT_STATUSES = ['published', 'draft', 'archived'];
const SECTION_KEYS = [
  'hero',
  'featuredDoctors',
  'featuredTests',
  'departments',
  'services',
  'healthPackages',
  'about',
  'whyChooseUs',
  'facilities',
  'gallery',
  'testimonials',
  'faq',
];

function localizedInput(label: string, value: LocalizedText, onChange: (v: LocalizedText) => void) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Input
        value={value.en ?? ''}
        onChange={(e) => onChange({ ...value, en: e.target.value })}
        placeholder="English"
      />
      <Input
        value={value.bn ?? ''}
        onChange={(e) => onChange({ ...value, bn: e.target.value })}
        placeholder="বাংলা"
      />
    </div>
  );
}

export default function AdminHomepagePage() {
  const t = useTranslations('admin.homepage');
  const tFields = useTranslations('admin.fields');
  const tAdmin = useTranslations('admin');
  const tCommon = useTranslations('common');
  const locale = useLocale() as Locale;
  const queryClient = useQueryClient();
  const { permissions } = useAuth();
  const canUpdate = hasPermission(permissions, 'homepage.update');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin', 'homepage'],
    queryFn: () => adminGet<Homepage>('/api/v1/admin/homepage').then((r) => r.data),
  });

  const [form, setForm] = useState<Homepage | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  const doctorsQ = useQuery({
    queryKey: ['admin', 'doctors', 'all'],
    queryFn: () => adminGet<Doctor[]>('/api/v1/admin/doctors?limit=100').then((r) => r.data ?? []),
  });
  const testsQ = useQuery({
    queryKey: ['admin', 'tests', 'all'],
    queryFn: () =>
      adminGet<DiagnosticTest[]>('/api/v1/admin/tests?limit=100').then((r) => r.data ?? []),
  });
  const servicesQ = useQuery({
    queryKey: ['admin', 'services', 'all'],
    queryFn: () =>
      adminGet<Service[]>('/api/v1/admin/services?limit=100').then((r) => r.data ?? []),
  });
  const galleryQ = useQuery({
    queryKey: ['admin', 'gallery', 'all'],
    queryFn: () =>
      adminGet<GalleryItem[]>('/api/v1/admin/gallery?limit=100').then((r) => r.data ?? []),
  });
  const testimonialsQ = useQuery({
    queryKey: ['admin', 'testimonials', 'all'],
    queryFn: () =>
      adminGet<Testimonial[]>('/api/v1/admin/testimonials?limit=100').then((r) => r.data ?? []),
  });
  const faqsQ = useQuery({
    queryKey: ['admin', 'faqs', 'all'],
    queryFn: () => adminGet<Faq[]>('/api/v1/admin/faqs?limit=100').then((r) => r.data ?? []),
  });

  function opt<T extends { id: string }>(items: T[], labelFn: (x: T) => string) {
    return (items ?? []).map((x) => ({ value: x.id, label: labelFn(x) }));
  }

  function setHero(patch: Partial<Homepage['hero']>) {
    setForm((prev) => (prev ? { ...prev, hero: { ...prev.hero, ...patch } } : prev));
  }
  function setField<K extends keyof Homepage>(key: K, value: Homepage[K]) {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  function setDoctorSlides(ids: string[]) {
    setForm((prev) => {
      if (!prev) return prev;
      const selected = new Map(
        (prev.doctorHeroSlides ?? []).map((slide) => [slide.doctor.id, slide]),
      );
      const doctors = new Map((doctorsQ.data ?? []).map((doctor) => [doctor.id, doctor]));
      return {
        ...prev,
        doctorHeroSlides: ids.flatMap((id, index) => {
          const existing = selected.get(id);
          if (existing) return [{ ...existing, displayOrder: index }];
          const doctor = doctors.get(id);
          return doctor
            ? [{ doctor, description: { ...EMPTY_LOCALIZED }, enabled: true, displayOrder: index }]
            : [];
        }),
      };
    });
  }

  function updateDoctorSlide(doctorId: string, patch: Partial<DoctorHeroSlide>) {
    setForm((prev) =>
      prev
        ? {
            ...prev,
            doctorHeroSlides: (prev.doctorHeroSlides ?? []).map((slide) =>
              slide.doctor.id === doctorId ? { ...slide, ...patch } : slide,
            ),
          }
        : prev,
    );
  }

  function moveDoctorSlide(index: number, direction: -1 | 1) {
    setForm((prev) => {
      if (!prev) return prev;
      const slides = [...(prev.doctorHeroSlides ?? [])].sort(
        (a, b) => a.displayOrder - b.displayOrder,
      );
      const target = index + direction;
      if (target < 0 || target >= slides.length) return prev;
      [slides[index], slides[target]] = [slides[target], slides[index]];
      return {
        ...prev,
        doctorHeroSlides: slides.map((slide, displayOrder) => ({ ...slide, displayOrder })),
      };
    });
  }

  function setPackage(index: number, patch: Partial<HealthPackage>) {
    setForm((prev) =>
      prev
        ? {
            ...prev,
            healthPackages: (prev.healthPackages ?? []).map((item, i) =>
              i === index ? { ...item, ...patch } : item,
            ),
          }
        : prev,
    );
  }
  function addPackage() {
    setForm((prev) =>
      prev
        ? {
            ...prev,
            healthPackages: [
              ...(prev.healthPackages ?? []),
              {
                slug: '',
                name: { ...EMPTY_LOCALIZED },
                audience: { ...EMPTY_LOCALIZED },
                description: { ...EMPTY_LOCALIZED },
                details: { ...EMPTY_LOCALIZED },
                image: { url: '', publicId: '' },
                tests: [],
                price: 0,
                discountPrice: null,
                status: 'draft',
                displayOrder: prev.healthPackages?.length ?? 0,
              },
            ],
          }
        : prev,
    );
  }
  function removePackage(index: number) {
    setForm((prev) =>
      prev
        ? { ...prev, healthPackages: (prev.healthPackages ?? []).filter((_, i) => i !== index) }
        : prev,
    );
  }

  function setNavigationItem(index: number, patch: Partial<NavigationItem>) {
    setForm((prev) =>
      prev
        ? {
            ...prev,
            navigation: (prev.navigation ?? []).map((item, i) =>
              i === index ? { ...item, ...patch } : item,
            ),
          }
        : prev,
    );
  }
  function addNavigationItem() {
    setForm((prev) =>
      prev
        ? {
            ...prev,
            navigation: [
              ...(prev.navigation ?? []),
              {
                label: { ...EMPTY_LOCALIZED },
                href: '',
                enabled: true,
                displayOrder: prev.navigation?.length ?? 0,
              },
            ],
          }
        : prev,
    );
  }
  function removeNavigationItem(index: number) {
    setForm((prev) =>
      prev
        ? {
            ...prev,
            navigation: (prev.navigation ?? [])
              .filter((_, i) => i !== index)
              .map((item, displayOrder) => ({ ...item, displayOrder })),
          }
        : prev,
    );
  }
  function moveNavigationItem(index: number, direction: -1 | 1) {
    setForm((prev) => {
      if (!prev) return prev;
      const navigation = [...(prev.navigation ?? [])].sort(
        (a, b) => a.displayOrder - b.displayOrder,
      );
      const target = index + direction;
      if (target < 0 || target >= navigation.length) return prev;
      [navigation[index], navigation[target]] = [navigation[target], navigation[index]];
      return {
        ...prev,
        navigation: navigation.map((item, displayOrder) => ({ ...item, displayOrder })),
      };
    });
  }

  function setFeature(
    section: 'whyChooseUs' | 'facilities',
    index: number,
    patch: Partial<{ title: LocalizedText; description: LocalizedText; icon: string }>,
  ) {
    setForm((prev) =>
      prev
        ? {
            ...prev,
            [section]: prev[section].map((item, i) => (i === index ? { ...item, ...patch } : item)),
          }
        : prev,
    );
  }
  function addFeature(section: 'whyChooseUs' | 'facilities') {
    setForm((prev) =>
      prev
        ? {
            ...prev,
            [section]: [
              ...prev[section],
              { title: { ...EMPTY_LOCALIZED }, description: { ...EMPTY_LOCALIZED }, icon: '' },
            ],
          }
        : prev,
    );
  }
  function removeFeature(section: 'whyChooseUs' | 'facilities', index: number) {
    setForm((prev) =>
      prev ? { ...prev, [section]: prev[section].filter((_, i) => i !== index) } : prev,
    );
  }

  function moveSection(index: number, direction: -1 | 1) {
    setForm((prev) => {
      if (!prev) return prev;
      const order = [...prev.sectionOrder];
      const target = index + direction;
      if (target < 0 || target >= order.length) return prev;
      [order[index], order[target]] = [order[target], order[index]];
      return { ...prev, sectionOrder: order };
    });
  }

  async function save() {
    if (!form) return;
    setSaving(true);
    try {
      const payload = Object.fromEntries(
        Object.entries(form).filter(
          ([key]) => !['id', 'key', 'createdAt', 'updatedAt'].includes(key),
        ),
      );
      payload.featuredDoctors = (form.featuredDoctors ?? []).map((doctor) => doctor.id);
      payload.doctorHeroSlides = (form.doctorHeroSlides ?? []).map((slide, displayOrder) => ({
        doctor: slide.doctor.id,
        description: slide.description,
        enabled: slide.enabled,
        displayOrder,
      }));
      payload.featuredTests = (form.featuredTests ?? []).map((item) => item.id);
      payload.services = (form.services ?? []).map((item) => item.id);
      payload.gallery = (form.gallery ?? []).map((item) => item.id);
      payload.testimonials = (form.testimonials ?? []).map((item) => item.id);
      payload.faqs = (form.faqs ?? []).map((item) => item.id);
      payload.healthPackages = (form.healthPackages ?? []).map((item) => ({
        ...item,
        tests: (item.tests ?? []).map((test) => test.id),
      }));
      payload.navigation = (form.navigation ?? []).map((item, displayOrder) => ({
        ...item,
        displayOrder,
      }));
      await adminSend('/api/v1/admin/homepage', 'PATCH', payload);
      toast.success(t('saved'));
      void queryClient.invalidateQueries({ queryKey: ['admin', 'homepage'] });
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  if (isLoading) return <Skeleton className="h-96" />;
  if (isError || !form)
    return <p className="text-sm text-destructive">{tCommon('somethingWentWrong')}</p>;

  const sectionLabels: Record<string, string> = {
    hero: tFields('hero'),
    featuredDoctors: tFields('featuredDoctors'),
    featuredTests: tFields('featuredTests'),
    departments: tFields('departments'),
    services: tFields('services'),
    healthPackages: t('packages'),
    about: t('about'),
    whyChooseUs: tFields('whyChooseUs'),
    facilities: tFields('facilities'),
    gallery: tFields('gallery'),
    testimonials: tFields('testimonials'),
    faq: tFields('faqs'),
    faqs: tFields('faqs'),
  };
  const heroSlides = [...(form.doctorHeroSlides ?? [])]
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((slide) => ({
      ...slide,
      doctor: doctorsQ.data?.find((item) => item.id === slide.doctor.id) ?? slide.doctor,
    }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('subtitle')}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t('hero')}</CardTitle>
          <p className="text-xs text-muted-foreground">{t('heroDescription')}</p>
        </CardHeader>
        <CardContent className="space-y-3">
          {localizedInput(tFields('title'), form.hero.title, (v) => setHero({ title: v }))}
          {localizedInput(tFields('description'), form.hero.description, (v) =>
            setHero({ description: v }),
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{tFields('ctaLabel')}</Label>
              <Input
                value={form.hero.ctaLabel.en}
                onChange={(e) =>
                  setHero({ ctaLabel: { ...form.hero.ctaLabel, en: e.target.value } })
                }
                placeholder="English"
              />
              <Input
                value={form.hero.ctaLabel.bn}
                onChange={(e) =>
                  setHero({ ctaLabel: { ...form.hero.ctaLabel, bn: e.target.value } })
                }
                placeholder="বাংলা"
              />
            </div>
            <div className="space-y-2">
              <Label>{tFields('ctaLink')}</Label>
              <Input
                value={form.hero.ctaLink}
                onChange={(e) => setHero({ ctaLink: e.target.value })}
                placeholder="/contact"
              />
            </div>
          </div>
          {localizedInput(tFields('subtitle'), form.hero.subtitle, (v) => setHero({ subtitle: v }))}
          {localizedInput(t('heroImageAlt'), form.hero.imageAlt, (v) => setHero({ imageAlt: v }))}
          {localizedInput(t('secondaryCta'), form.hero.secondaryCtaLabel, (v) =>
            setHero({ secondaryCtaLabel: v }),
          )}
          <div className="space-y-1">
            <Label className="text-xs">{t('secondaryCtaLink')}</Label>
            <Input
              value={form.hero.secondaryCtaLink ?? ''}
              onChange={(e) => setHero({ secondaryCtaLink: e.target.value })}
              placeholder="/tests"
            />
          </div>
          <div className="space-y-2">
            <Label>{tFields('image')}</Label>
            <ImageUpload
              value={form.hero.image}
              onChange={(v) => setHero({ image: v })}
              folder="homepage"
              label={tFields('image')}
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">{t('doctorCarousel')}</CardTitle>
            <p className="text-xs text-muted-foreground">{t('doctorCarouselHint')}</p>
          </CardHeader>
          <CardContent className="grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
            <div>
              <MultiSelect
                label={t('selectHeroDoctors')}
                emptyLabel={t('empty')}
                selectedLabel={(count) => t('selectedCount', { count })}
                options={opt(
                  (doctorsQ.data ?? []).filter((doctor) => doctor.status === 'published'),
                  (doctor) => pickLocalized(doctor.name, locale),
                )}
                value={heroSlides.map((slide) => slide.doctor.id)}
                onChange={setDoctorSlides}
                maxSelected={8}
                disabled={!canUpdate}
              />
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                {t('doctorCarouselSelectionHint')}
              </p>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold text-[var(--brand-teal-dark)]">{t('heroSlideOrder')}</p>
              {heroSlides.length ? (
                <ol className="space-y-2">
                  {heroSlides.map((slide, index) => {
                    const doctor = slide.doctor;
                    const name = pickLocalized(doctor.name, locale) || doctor.slug || doctor.id;
                    return (
                      <li key={doctor.id} className="rounded-xl border border-border bg-white p-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="w-5 shrink-0 text-center text-xs font-semibold tabular-nums text-muted-foreground">
                            {index + 1}
                          </span>
                          <span className="relative size-12 shrink-0 overflow-hidden rounded-lg">
                            <SmartImage
                              src={doctor.image?.url}
                              alt={name}
                              fill
                              sizes="48px"
                              className="object-cover"
                              fallback="/images/doctor.svg"
                            />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-[var(--ink)]">
                              {name}
                            </span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {pickLocalized(doctor.designation, locale)}
                            </span>
                          </span>
                          <label className="flex items-center gap-2 text-xs font-medium text-[var(--brand-teal-dark)]">
                            <Checkbox
                              checked={slide.enabled}
                              disabled={!canUpdate}
                              onCheckedChange={(checked) =>
                                updateDoctorSlide(doctor.id, { enabled: checked === true })
                              }
                            />
                            {t('slideEnabled')}
                          </label>
                          {canUpdate ? (
                            <span className="flex shrink-0 items-center gap-0.5">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-8"
                                onClick={() => moveDoctorSlide(index, -1)}
                                disabled={index === 0}
                                aria-label={`${name}, ${tCommon('up')}`}
                              >
                                <ChevronUp className="size-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-8"
                                onClick={() => moveDoctorSlide(index, 1)}
                                disabled={index === heroSlides.length - 1}
                                aria-label={`${name}, ${tCommon('down')}`}
                              >
                                <ChevronDown className="size-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-8 text-destructive"
                                onClick={() =>
                                  setDoctorSlides(
                                    heroSlides
                                      .filter((item) => item.doctor.id !== doctor.id)
                                      .map((item) => item.doctor.id),
                                  )
                                }
                                aria-label={`${name}, ${tCommon('remove')}`}
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            </span>
                          ) : null}
                        </div>
                        <details className="ml-8 mt-2 text-xs">
                          <summary className="w-fit cursor-pointer font-medium text-teal-deep">
                            {t('editSlideDescription')}
                          </summary>
                          <p className="mt-1 text-muted-foreground">{t('slideDescriptionHint')}</p>
                          <div className="mt-2 grid gap-2 sm:grid-cols-2">
                            <Textarea
                              value={slide.description.en}
                              disabled={!canUpdate}
                              onChange={(event) =>
                                updateDoctorSlide(doctor.id, {
                                  description: { ...slide.description, en: event.target.value },
                                })
                              }
                              rows={3}
                              aria-label={`${name} — English ${t('slideDescription')}`}
                              placeholder="English"
                            />
                            <Textarea
                              value={slide.description.bn}
                              disabled={!canUpdate}
                              onChange={(event) =>
                                updateDoctorSlide(doctor.id, {
                                  description: { ...slide.description, bn: event.target.value },
                                })
                              }
                              rows={3}
                              aria-label={`${name} — বাংলা ${t('slideDescription')}`}
                              placeholder="বাংলা"
                            />
                          </div>
                        </details>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                  {t('emptyHeroSlides')}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('featuredDoctors')}</CardTitle>
            <p className="text-xs text-muted-foreground">{t('featuredDoctorsHint')}</p>
          </CardHeader>
          <CardContent>
            <MultiSelect
              label={t('selectItems')}
              emptyLabel={t('empty')}
              selectedLabel={(count) => t('selectedCount', { count })}
              options={opt(doctorsQ.data ?? [], (doctor) => pickLocalized(doctor.name, locale))}
              value={(form.featuredDoctors ?? []).map((doctor) => doctor.id)}
              onChange={(ids) =>
                setField(
                  'featuredDoctors',
                  ids.flatMap((id) => {
                    const doctor =
                      doctorsQ.data?.find((item) => item.id === id) ??
                      form.featuredDoctors.find((item) => item.id === id);
                    return doctor ? [doctor] : [];
                  }),
                )
              }
              disabled={!canUpdate}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('featuredTests')}</CardTitle>
          </CardHeader>
          <CardContent>
            <MultiSelect
              label={t('selectItems')}
              emptyLabel={t('empty')}
              selectedLabel={(c) => t('selectedCount', { count: c })}
              options={opt(testsQ.data ?? [], (x) =>
                pickLocalized((x as DiagnosticTest).name, locale),
              )}
              value={(form.featuredTests ?? []).map((x) => x.id)}
              onChange={(v) =>
                setField(
                  'featuredTests',
                  v.map((id) => ({ id }) as DiagnosticTest),
                )
              }
            />
            <p className="mt-2 text-xs text-muted-foreground">{t('featuredTestsHint')}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('services')}</CardTitle>
          </CardHeader>
          <CardContent>
            <MultiSelect
              label={t('selectItems')}
              emptyLabel={t('empty')}
              selectedLabel={(c) => t('selectedCount', { count: c })}
              options={opt(servicesQ.data ?? [], (x) =>
                pickLocalized((x as Service).title, locale),
              )}
              value={(form.services ?? []).map((x) => x.id)}
              onChange={(v) =>
                setField(
                  'services',
                  v.map((id) => ({ id }) as Service),
                )
              }
            />
            <p className="mt-2 text-xs text-muted-foreground">{t('servicesHint')}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('gallery')}</CardTitle>
          </CardHeader>
          <CardContent>
            <MultiSelect
              label={t('selectItems')}
              emptyLabel={t('empty')}
              selectedLabel={(c) => t('selectedCount', { count: c })}
              options={opt(galleryQ.data ?? [], (x) =>
                pickLocalized((x as GalleryItem).title, locale),
              )}
              value={(form.gallery ?? []).map((x) => x.id)}
              onChange={(v) =>
                setField(
                  'gallery',
                  v.map((id) => ({ id }) as GalleryItem),
                )
              }
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('testimonials')}</CardTitle>
          </CardHeader>
          <CardContent>
            <MultiSelect
              label={t('selectItems')}
              emptyLabel={t('empty')}
              selectedLabel={(c) => t('selectedCount', { count: c })}
              options={opt(testimonialsQ.data ?? [], (x) => (x as Testimonial).name)}
              value={(form.testimonials ?? []).map((x) => x.id)}
              onChange={(v) =>
                setField(
                  'testimonials',
                  v.map((id) => ({ id }) as Testimonial),
                )
              }
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('faqs')}</CardTitle>
          </CardHeader>
          <CardContent>
            <MultiSelect
              label={t('selectItems')}
              emptyLabel={t('empty')}
              selectedLabel={(c) => t('selectedCount', { count: c })}
              options={opt(faqsQ.data ?? [], (x) => pickLocalized((x as Faq).question, locale))}
              value={(form.faqs ?? []).map((x) => x.id)}
              onChange={(v) =>
                setField(
                  'faqs',
                  v.map((id) => ({ id }) as Faq),
                )
              }
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">{t('packages')}</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">{t('packagesHint')}</p>
          </div>
          {canUpdate ? (
            <Button type="button" variant="outline" size="sm" onClick={addPackage}>
              <Plus className="size-4" />
              {t('addPackage')}
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-4">
          {(form.healthPackages ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">{tCommon('noResults')}</p>
          ) : (
            (form.healthPackages ?? []).map((item, index) => (
              <div
                key={item.id ?? `${item.slug}-${index}`}
                className="space-y-3 rounded-xl border border-border p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold">
                    {pickLocalized(item.name, locale) || t('packageName')}
                  </p>
                  {canUpdate ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removePackage(index)}
                    >
                      <Trash2 className="mr-1 size-4 text-destructive" />
                      {t('removePackage')}
                    </Button>
                  ) : null}
                </div>
                <div className="grid gap-3 lg:grid-cols-2">
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <Label>{t('packageSlug')}</Label>
                      <Input
                        value={item.slug}
                        onChange={(e) => setPackage(index, { slug: e.target.value })}
                      />
                    </div>
                    {localizedInput(t('packageName'), item.name, (v) =>
                      setPackage(index, { name: v }),
                    )}
                    {localizedInput(t('packageAudience'), item.audience, (v) =>
                      setPackage(index, { audience: v }),
                    )}
                    {localizedInput(t('packageDescription'), item.description, (v) =>
                      setPackage(index, { description: v }),
                    )}
                    {localizedInput(t('packageDetails'), item.details, (v) =>
                      setPackage(index, { details: v }),
                    )}
                  </div>
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label>{t('packageImage')}</Label>
                      <ImageUpload
                        value={item.image}
                        onChange={(v) => setPackage(index, { image: v })}
                        folder="homepage/packages"
                        label={t('packageImage')}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>{t('packageTests')}</Label>
                      <MultiSelect
                        label={t('selectItems')}
                        emptyLabel={t('empty')}
                        selectedLabel={(c) => t('selectedCount', { count: c })}
                        options={opt(testsQ.data ?? [], (x) =>
                          pickLocalized((x as DiagnosticTest).name, locale),
                        )}
                        value={(item.tests ?? []).map((test) => test.id)}
                        onChange={(v) =>
                          setPackage(index, { tests: v.map((id) => ({ id }) as DiagnosticTest) })
                        }
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label>{t('packagePrice')}</Label>
                        <Input
                          type="number"
                          min="0"
                          step="1"
                          value={item.price}
                          onChange={(e) => setPackage(index, { price: Number(e.target.value) })}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>{t('packageDiscount')}</Label>
                        <Input
                          type="number"
                          min="0"
                          step="1"
                          value={item.discountPrice ?? ''}
                          onChange={(e) =>
                            setPackage(index, {
                              discountPrice: e.target.value ? Number(e.target.value) : null,
                            })
                          }
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label>{t('packageStatus')}</Label>
                      <Select
                        value={item.status}
                        onValueChange={(v) =>
                          setPackage(index, { status: v as HealthPackage['status'] })
                        }
                        disabled={!canUpdate}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CONTENT_STATUSES.map((s) => (
                            <SelectItem key={s} value={s}>
                              {tAdmin(`status.${s}`)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t('about')}</CardTitle>
          <p className="text-xs text-muted-foreground">{t('aboutHint')}</p>
        </CardHeader>
        <CardContent className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-3">
            {localizedInput(t('overview'), form.about?.overview ?? EMPTY_LOCALIZED, (v) =>
              setField('about', { ...form.about, overview: v }),
            )}
            {localizedInput(t('mission'), form.about?.mission ?? EMPTY_LOCALIZED, (v) =>
              setField('about', { ...form.about, mission: v }),
            )}
            {localizedInput(t('vision'), form.about?.vision ?? EMPTY_LOCALIZED, (v) =>
              setField('about', { ...form.about, vision: v }),
            )}
          </div>
          <div className="space-y-3">
            <div className="space-y-2">
              <Label>{t('aboutImage')}</Label>
              <ImageUpload
                value={form.about?.image ?? { url: '', publicId: '' }}
                onChange={(v) => setField('about', { ...form.about, image: v })}
                folder="homepage"
                label={t('aboutImage')}
              />
            </div>
            {localizedInput(t('aboutImageAlt'), form.about?.imageAlt ?? EMPTY_LOCALIZED, (v) =>
              setField('about', { ...form.about, imageAlt: v }),
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t('seo')}</CardTitle>
          <p className="text-xs text-muted-foreground">{t('seoHint')}</p>
        </CardHeader>
        <CardContent className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-3">
            {localizedInput(t('seoTitle'), form.seo?.metaTitle ?? EMPTY_LOCALIZED, (v) =>
              setField('seo', { ...form.seo, metaTitle: v }),
            )}
            {localizedInput(
              t('seoDescription'),
              form.seo?.metaDescription ?? EMPTY_LOCALIZED,
              (v) => setField('seo', { ...form.seo, metaDescription: v }),
            )}
            <div className="space-y-1">
              <Label>{t('seoKeywords')}</Label>
              <Input
                value={(form.seo?.keywords ?? []).join(', ')}
                onChange={(e) =>
                  setField('seo', {
                    ...form.seo,
                    keywords: e.target.value
                      .split(',')
                      .map((word) => word.trim())
                      .filter(Boolean),
                  })
                }
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>{t('seoImage')}</Label>
            <ImageUpload
              value={form.seo?.ogImage ?? { url: '', publicId: '' }}
              onChange={(v) => setField('seo', { ...form.seo, ogImage: v })}
              folder="homepage"
              label={t('seoImage')}
            />
          </div>
        </CardContent>
      </Card>

      {(['whyChooseUs', 'facilities'] as const).map((section) => (
        <Card key={section}>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">{t(section)}</CardTitle>
            {canUpdate ? (
              <Button type="button" variant="outline" size="sm" onClick={() => addFeature(section)}>
                <Plus className="size-4" /> {t('addFeature')}
              </Button>
            ) : null}
          </CardHeader>
          <CardContent className="space-y-3">
            {(form[section] ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">{tCommon('noResults')}</p>
            ) : (
              (form[section] ?? []).map((item, index) => (
                <div key={index} className="space-y-2 rounded-md border border-border p-3">
                  <div className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
                    <div className="space-y-1">
                      <Label className="text-xs">{t('featureTitle')}</Label>
                      <Input
                        value={item.title.en}
                        onChange={(e) =>
                          setFeature(section, index, {
                            title: { ...item.title, en: e.target.value },
                          })
                        }
                      />
                      <Input
                        value={item.title.bn}
                        onChange={(e) =>
                          setFeature(section, index, {
                            title: { ...item.title, bn: e.target.value },
                          })
                        }
                        placeholder="বাংলা"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t('featureDescription')}</Label>
                      <Textarea
                        value={item.description.en}
                        onChange={(e) =>
                          setFeature(section, index, {
                            description: { ...item.description, en: e.target.value },
                          })
                        }
                        rows={2}
                      />
                      <Textarea
                        value={item.description.bn}
                        onChange={(e) =>
                          setFeature(section, index, {
                            description: { ...item.description, bn: e.target.value },
                          })
                        }
                        placeholder="বাংলা"
                        rows={2}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t('featureIcon')}</Label>
                      <Input
                        value={item.icon}
                        onChange={(e) => setFeature(section, index, { icon: e.target.value })}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeFeature(section, index)}
                      aria-label={tCommon('remove')}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">{t('navigation')}</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">{t('navigationHint')}</p>
          </div>
          {canUpdate ? (
            <Button type="button" variant="outline" size="sm" onClick={addNavigationItem}>
              <Plus className="size-4" />
              {t('addNavigationItem')}
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-3">
          {(form.navigation ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">{tCommon('noResults')}</p>
          ) : (
            [...(form.navigation ?? [])]
              .sort((a, b) => a.displayOrder - b.displayOrder)
              .map((item, index) => (
                <div
                  key={`${item.href}-${index}`}
                  className="grid gap-3 rounded-md border border-border p-3 sm:grid-cols-[1.5fr_1fr_auto_auto] sm:items-end"
                >
                  {localizedInput(t('navigationLabel'), item.label, (label) =>
                    setNavigationItem(index, { label }),
                  )}
                  <div className="space-y-1">
                    <Label className="text-xs">{t('navigationPath')}</Label>
                    <Input
                      value={item.href}
                      onChange={(event) => setNavigationItem(index, { href: event.target.value })}
                      placeholder="/services"
                      disabled={!canUpdate}
                    />
                  </div>
                  <label className="flex items-center gap-2 pb-2 text-xs">
                    <Checkbox
                      checked={item.enabled}
                      onCheckedChange={(checked) =>
                        setNavigationItem(index, { enabled: checked === true })
                      }
                      disabled={!canUpdate}
                    />
                    {t('slideEnabled')}
                  </label>
                  {canUpdate ? (
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => moveNavigationItem(index, -1)}
                        disabled={index === 0}
                        aria-label={tCommon('up')}
                      >
                        <ChevronUp className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => moveNavigationItem(index, 1)}
                        disabled={index === (form.navigation ?? []).length - 1}
                        aria-label={tCommon('down')}
                      >
                        <ChevronDown className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeNavigationItem(index)}
                        aria-label={tCommon('remove')}
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                  ) : null}
                </div>
              ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t('sectionOrder')}</CardTitle>
          <p className="text-xs text-muted-foreground">{t('sectionOrderHint')}</p>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {(form.sectionOrder ?? []).map((key, index) => (
              <li
                key={key}
                className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm"
              >
                <span>{sectionLabels[key] ?? key}</span>
                {canUpdate ? (
                  <span className="flex gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => moveSection(index, -1)}
                      disabled={index === 0}
                      aria-label={tCommon('up')}
                    >
                      <ChevronUp className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => moveSection(index, 1)}
                      disabled={index === form.sectionOrder.length - 1}
                      aria-label={tCommon('down')}
                    >
                      <ChevronDown className="size-4" />
                    </Button>
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
          {(form.sectionOrder ?? []).filter((k) => !SECTION_KEYS.includes(k)).length ? (
            <p className="mt-2 text-xs text-muted-foreground">
              {(form.sectionOrder ?? []).join(', ')}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t('status')}</CardTitle>
        </CardHeader>
        <CardContent>
          <Select
            value={form.status}
            onValueChange={(v) => setField('status', v as Homepage['status'])}
            disabled={!canUpdate}
          >
            <SelectTrigger className="w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CONTENT_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {tAdmin(`status.${s}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {canUpdate ? (
        <div className="flex justify-end">
          <Button onClick={save} disabled={saving}>
            {saving ? tCommon('saving') : t('save')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
