'use client';

import { useTranslations } from 'next-intl';

export default function LocaleError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const t = useTranslations('common');

  return (
    <main className="mx-auto flex min-h-[50svh] w-full max-w-3xl items-center justify-center px-4 py-12">
      <section
        role="alert"
        className="w-full rounded-2xl border border-line bg-white p-6 text-center shadow-sm sm:p-10"
      >
        <h1 className="text-title font-semibold tracking-tight text-ink">
          {t('dataLoadErrorTitle')}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-ink-mute">
          {t('dataLoadErrorDescription')}
        </p>
        <button type="button" onClick={retry} className="btn-primary mt-6">
          {t('retry')}
        </button>
      </section>
    </main>
  );
}
