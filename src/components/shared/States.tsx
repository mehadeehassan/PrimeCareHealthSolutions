import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, SearchX } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function LoadingState({ label }: { label?: string }) {
  const t = useTranslations('common');
  return (
    <div
      className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
      role="status"
    >
      <Loader2 className="size-4 animate-spin" />
      {label ?? t('loading')}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-line-strong bg-white px-6 py-14 text-center">
      {icon ?? (
        <span className="mb-4 inline-flex size-12 items-center justify-center rounded-xl bg-mint text-teal-mid">
          <SearchX className="size-5" />
        </span>
      )}
      <h3 className="text-base font-semibold tracking-[-.02em] text-ink">{title}</h3>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title,
  description,
  onRetry,
  retryLabel,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  const t = useTranslations('common');
  return (
    <Alert variant="destructive" className="my-4">
      <AlertTitle>{title ?? t('error')}</AlertTitle>
      <AlertDescription className="flex flex-col gap-3">
        <span>{description ?? t('somethingWentWrong')}</span>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex w-fit items-center rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
          >
            {retryLabel ?? t('retry')}
          </button>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}
