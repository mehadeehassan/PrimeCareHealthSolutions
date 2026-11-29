import { publicGet } from '@/lib/api';
import { SITE_ORIGIN } from '@/lib/seo';
import type { Department, DiagnosticTest, Doctor, Page, Service } from '@/lib/types';
import type { MetadataRoute } from 'next';

export const revalidate = 60;

const PAGE_SIZE = 100;
const STATIC_PUBLIC_PATHS = [
  '',
  '/about',
  '/contact',
  '/departments',
  '/doctors',
  '/faqs',
  '/gallery',
  '/pages',
  '/services',
  '/tests',
];

type SitemapRecord = {
  slug: string;
  status: string;
  updatedAt?: string;
};

async function getAllPublicRecords<T>(endpoint: string): Promise<T[]> {
  async function getPage(page: number) {
    return publicGet<T[]>(`${endpoint}?page=${page}&limit=${PAGE_SIZE}`);
  }

  const firstPage = await getPage(1);
  if (!firstPage.pagination) {
    throw new Error(`The public ${endpoint} response is missing pagination.`);
  }

  const remainingPages = await Promise.all(
    Array.from({ length: firstPage.pagination.totalPages - 1 }, (_, index) => getPage(index + 2)),
  );
  const responses = [firstPage, ...remainingPages];
  if (responses.some((response) => !response.pagination)) {
    throw new Error(`A public ${endpoint} page is missing pagination.`);
  }

  return responses.flatMap((response) => response.data);
}

function isIndexableSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

function toLastModified(updatedAt?: string): Date | undefined {
  if (!updatedAt) return undefined;
  const date = new Date(updatedAt);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function publicPath(path: string): string {
  return path
    .split('/')
    .map((segment) => (segment ? encodeURIComponent(segment) : ''))
    .join('/');
}

function localizedEntries(path: string, lastModified?: Date): MetadataRoute.Sitemap {
  const route = publicPath(path);
  const languages = {
    en: `${SITE_ORIGIN}/en${route}`,
    bn: `${SITE_ORIGIN}/bn${route}`,
    'x-default': `${SITE_ORIGIN}/en${route}`,
  };

  return (['en', 'bn'] as const).map((locale) => ({
    url: languages[locale],
    alternates: { languages },
    ...(lastModified ? { lastModified } : {}),
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [tests, doctors, departments, services, pages] = await Promise.all([
    getAllPublicRecords<DiagnosticTest>('/api/v1/tests'),
    getAllPublicRecords<Doctor>('/api/v1/doctors'),
    getAllPublicRecords<Department>('/api/v1/departments'),
    getAllPublicRecords<Service>('/api/v1/services'),
    getAllPublicRecords<Page>('/api/v1/pages'),
  ]);

  const routes = new Map<string, Date | undefined>();
  const addRoute = (path: string, updatedAt?: string) => {
    if (!routes.has(path)) routes.set(path, toLastModified(updatedAt));
  };

  for (const path of STATIC_PUBLIC_PATHS) addRoute(path);

  const records: Array<{ prefix: string; items: SitemapRecord[] }> = [
    {
      prefix: '/tests',
      items: tests.filter((item) => item.status === 'published' && item.availability !== false),
    },
    {
      prefix: '/doctors',
      items: doctors.filter((item) => item.status === 'published'),
    },
    {
      prefix: '/departments',
      items: departments.filter((item) => item.status === 'active'),
    },
    {
      prefix: '/services',
      items: services.filter((item) => item.status === 'published'),
    },
    {
      prefix: '/pages',
      items: pages.filter((item) => item.status === 'published'),
    },
  ];

  for (const { prefix, items } of records) {
    for (const item of items) {
      if (isIndexableSlug(item.slug)) {
        addRoute(`${prefix}/${item.slug}`, item.updatedAt);
      }
    }
  }

  return Array.from(routes, ([path, lastModified]) => localizedEntries(path, lastModified)).flat();
}
