import { SiteFooter } from '@/components/public/SiteFooter';
import { SiteHeader } from '@/components/public/SiteHeader';
import { publicGet } from '@/lib/api';
import type { Department, DiagnosticTest, Homepage, Settings } from '@/lib/types';

async function getSettings(): Promise<Settings | null> {
  try {
    const response = await publicGet<Settings>('/api/v1/settings/public');
    return response.data ?? null;
  } catch {
    return null;
  }
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, tests, departments, homepage] = await Promise.all([
    getSettings(),
    publicGet<DiagnosticTest[]>('/api/v1/tests?limit=4&sort=displayOrder')
      .then((r) => r.data ?? [])
      .catch(() => []),
    publicGet<Department[]>('/api/v1/departments?limit=4')
      .then((r) => r.data ?? [])
      .catch(() => []),
    publicGet<Homepage>('/api/v1/homepage')
      .then((r) => r.data ?? null)
      .catch(() => null),
  ]);
  return (
    <>
      <SiteHeader settings={settings} homepage={homepage} />
      <main className="flex-1">{children}</main>
      <SiteFooter settings={settings} tests={tests} departments={departments} homepage={homepage} />
    </>
  );
}
