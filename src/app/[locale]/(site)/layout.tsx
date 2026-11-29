import { SiteFooter } from '@/components/public/SiteFooter';
import { SiteHeader } from '@/components/public/SiteHeader';
import { publicDataOrNull } from '@/lib/api';
import type { Department, DiagnosticTest, Homepage, Settings } from '@/lib/types';
import { Suspense } from 'react';

async function SiteHeaderContent() {
  const [settings, homepage] = await Promise.all([
    publicDataOrNull<Settings>('/api/v1/settings/public'),
    publicDataOrNull<Homepage>('/api/v1/homepage'),
  ]);
  return <SiteHeader settings={settings} homepage={homepage} />;
}

async function SiteFooterContent() {
  const [settings, tests, departments, homepage] = await Promise.all([
    publicDataOrNull<Settings>('/api/v1/settings/public'),
    publicDataOrNull<DiagnosticTest[]>('/api/v1/tests?limit=4&sort=displayOrder'),
    publicDataOrNull<Department[]>('/api/v1/departments?limit=4'),
    publicDataOrNull<Homepage>('/api/v1/homepage'),
  ]);
  return (
    <SiteFooter
      settings={settings}
      tests={tests ?? []}
      departments={departments ?? []}
      homepage={homepage}
    />
  );
}

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<SiteHeader settings={null} homepage={null} />}>
        <SiteHeaderContent />
      </Suspense>
      <main className="flex-1">{children}</main>
      <Suspense
        fallback={<SiteFooter settings={null} tests={[]} departments={[]} homepage={null} />}
      >
        <SiteFooterContent />
      </Suspense>
    </>
  );
}
