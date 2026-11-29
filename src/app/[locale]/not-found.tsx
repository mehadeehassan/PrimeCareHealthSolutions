import { Container } from '@/components/shared/Container';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { getTranslations } from 'next-intl/server';

export default async function NotFound() {
  const t = await getTranslations('pages');
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="text-sm font-medium text-primary">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">{t('notFound')}</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">{t('notFoundDescription')}</p>
      <Button asChild className="mt-6">
        <Link href="/">{t('backHome')}</Link>
      </Button>
    </Container>
  );
}
