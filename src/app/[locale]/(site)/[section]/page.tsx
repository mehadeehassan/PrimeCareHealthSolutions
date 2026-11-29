import { PageShell } from '@/components/public/PageShell';
import { SmartImage } from '@/components/shared/SmartImage';
import { Link } from '@/i18n/navigation';
import { publicData } from '@/lib/api';
import { pickLocalized } from '@/lib/localized';
import { localizedMetadata } from '@/lib/seo';
import type { Department, Faq, GalleryItem, Locale, Page, Service } from '@/lib/types';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';

const sections = [
  'departments',
  'services',
  'about',
  'contact',
  'faqs',
  'gallery',
  'pages',
] as const;
type Section = (typeof sections)[number];
const copy: Record<string, { en: [string, string]; bn: [string, string] }> = {
  departments: {
    en: ['Departments', 'Specialist care across our clinical departments.'],
    bn: ['বিভাগসমূহ', 'আমাদের ক্লিনিক্যাল বিভাগগুলোতে বিশেষজ্ঞ সেবা।'],
  },
  services: {
    en: ['Our services', 'Thoughtful care and diagnostic services for every patient.'],
    bn: ['আমাদের সেবাসমূহ', 'প্রতিটি রোগীর জন্য যত্নশীল চিকিৎসা ও ডায়াগনস্টিক সেবা।'],
  },
  about: {
    en: ['About PrimeCare', 'Your trusted diagnostic and specialist care centre in Feni.'],
    bn: ['প্রাইমকেয়ার সম্পর্কে', 'ফেনীতে আপনার নির্ভরযোগ্য ডায়াগনস্টিক ও বিশেষজ্ঞ সেবা কেন্দ্র।'],
  },
  contact: {
    en: ['Contact us', 'Visit Kazi Tower, 60, SSK Road, Feni, 3900, Bangladesh.'],
    bn: ['যোগাযোগ', 'কাজী টাওয়ার, ৬০, এসএসকে রোড, ফেনী, ৩৯০০, বাংলাদেশে আসুন।'],
  },
  faqs: {
    en: ['Frequently asked questions', 'Answers to common questions about your visit.'],
    bn: ['সাধারণ জিজ্ঞাসা', 'আপনার ভিজিট সম্পর্কিত সাধারণ প্রশ্নের উত্তর।'],
  },
  gallery: {
    en: ['Our centre', 'A look inside PrimeCare Health Solutions.'],
    bn: ['আমাদের কেন্দ্র', 'প্রাইমকেয়ার হেলথ সলিউশনের কিছু দৃশ্য।'],
  },
  pages: {
    en: ['Patient information', 'Helpful information for patients and visitors.'],
    bn: ['রোগীর তথ্য', 'রোগী ও দর্শনার্থীদের জন্য প্রয়োজনীয় তথ্য।'],
  },
};
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; section: string }>;
}): Promise<Metadata> {
  const { locale, section } = await params;
  if (!sections.includes(section as Section)) return {};
  const [title, description] = copy[section][locale as Locale];
  return localizedMetadata({
    locale: locale as Locale,
    path: `/${section}`,
    title,
    description,
  });
}

async function load<T>(path: string): Promise<T[]> {
  return publicData<T[]>(path);
}
export default async function ContentSection({
  params,
}: {
  params: Promise<{ locale: string; section: string }>;
}) {
  const { locale, section } = await params;
  if (!sections.includes(section as Section)) notFound();
  const key = section as Section,
    lang = locale as Locale;
  const [title, description] = copy[key][lang];
  const [departments, services, pages, faqs, gallery] = await Promise.all([
    load<Department>('/api/v1/departments?limit=100'),
    load<Service>('/api/v1/services?limit=100'),
    load<Page>('/api/v1/pages?limit=100'),
    load<Faq>('/api/v1/faqs?limit=100'),
    load<GalleryItem>('/api/v1/gallery?limit=100'),
  ]);
  const t = await getTranslations({ locale, namespace: 'common' });
  const items =
    key === 'departments'
      ? departments
      : key === 'services'
        ? services
        : key === 'faqs'
          ? faqs
          : gallery;
  return (
    <PageShell>
      <header className="mb-8">
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="mt-2 text-muted-foreground">{description}</p>
      </header>
      {key === 'contact' && (
        <div className="grid gap-6 md:grid-cols-2">
          <section className="rounded-lg border p-6">
            <h2 className="font-semibold">PrimeCare Health Solutions</h2>
            <p className="mt-3">Kazi Tower, 60, SSK Road, Feni, 3900, Bangladesh</p>
            <a
              className="mt-4 inline-block text-primary underline"
              href="https://maps.google.com/?q=Kazi+Tower+SSK+Road+Feni"
            >
              {lang === 'bn' ? 'মানচিত্র দেখুন' : 'Open map'}
            </a>
          </section>
          <div className="rounded-lg border p-6">
            <p>
              {lang === 'bn'
                ? 'ফোন নম্বর জানতে আমাদের সাথে যোগাযোগ করুন।'
                : 'Please contact the centre for phone and appointment information.'}
            </p>
          </div>
        </div>
      )}
      {key === 'about' && (
        <div className="space-y-6">
          {pages.map((p) => (
            <article key={p.id} className="prose max-w-none">
              <h2>{pickLocalized(p.title, lang)}</h2>
              <p>{pickLocalized(p.content, lang)}</p>
            </article>
          ))}
          {!pages.length && (
            <p className="max-w-3xl leading-7">
              {description}{' '}
              {lang === 'bn'
                ? 'আমরা নির্ভুল পরীক্ষা, অভিজ্ঞ চিকিৎসক এবং আন্তরিক রোগীসেবায় প্রতিশ্রুতিবদ্ধ।'
                : 'We are committed to accurate diagnostics, experienced clinicians and respectful patient care.'}
            </p>
          )}
        </div>
      )}
      {key === 'pages' && (
        <div className="grid gap-3 sm:grid-cols-2">
          {pages.map((p) => (
            <Link
              key={p.id}
              href={`/pages/${p.slug}`}
              className="rounded-lg border p-5 hover:bg-muted"
            >
              <h2 className="font-semibold">{pickLocalized(p.title, lang)}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{pickLocalized(p.excerpt, lang)}</p>
            </Link>
          ))}
          {!pages.length && <p>{t('noResults')}</p>}
        </div>
      )}
      {key === 'faqs' && (
        <div className="divide-y rounded-lg border">
          {faqs.map((f) => (
            <details key={f.id} className="p-5">
              <summary className="cursor-pointer font-medium">
                {pickLocalized(f.question, lang)}
              </summary>
              <p className="mt-3 text-muted-foreground">{pickLocalized(f.answer, lang)}</p>
            </details>
          ))}
          {!faqs.length && <p className="p-5">{t('noResults')}</p>}
        </div>
      )}
      {key === 'gallery' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {gallery.map((g) => (
            <figure key={g.id} className="overflow-hidden rounded-lg border">
              <div className="relative aspect-video">
                <SmartImage
                  src={g.image?.url || '/images/gallery.svg'}
                  alt={pickLocalized(g.title, lang)}
                  fill
                  className="object-cover"
                  fallback="/images/gallery.svg"
                />
              </div>
              <figcaption className="p-3 text-sm">
                {pickLocalized(g.caption, lang) || pickLocalized(g.title, lang)}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
      {(key === 'departments' || key === 'services') && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(key === 'departments' ? departments : services).map((x) => {
            const label = key === 'departments' ? (x as Department).name : (x as Service).title;
            const summary =
              key === 'departments'
                ? (x as Department).description
                : (x as Service).shortDescription;
            return (
              <article key={x.id} className="rounded-lg border p-5">
                <h2 className="font-semibold">{pickLocalized(label, lang)}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{pickLocalized(summary, lang)}</p>
              </article>
            );
          })}
          {!items.length && <p>{t('noResults')}</p>}
        </div>
      )}
    </PageShell>
  );
}
