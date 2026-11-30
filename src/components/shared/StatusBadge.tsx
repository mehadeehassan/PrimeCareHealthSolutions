import { Badge } from '@/components/ui/badge';
import { cn } from 'cn';

/**
 * Clear status indicator. Semantic color + dot + label; label text is always
 * present so color is never the only signal.
 */
const STYLES: Record<string, { dot: string; text: string; bg: string }> = {
  published: { dot: 'bg-success', text: 'text-teal-dark', bg: 'bg-success-soft' },
  approved: { dot: 'bg-success', text: 'text-teal-dark', bg: 'bg-success-soft' },
  active: { dot: 'bg-success', text: 'text-teal-dark', bg: 'bg-success-soft' },
  complete: { dot: 'bg-success', text: 'text-teal-dark', bg: 'bg-success-soft' },
  reviewed: { dot: 'bg-success', text: 'text-teal-dark', bg: 'bg-success-soft' },
  new: { dot: 'bg-info', text: 'text-info', bg: 'bg-info-soft' },
  not_reviewed: { dot: 'bg-info', text: 'text-info', bg: 'bg-info-soft' },
  read: { dot: 'bg-ink-mute', text: 'text-ink-mute', bg: 'bg-muted' },
  resolved: { dot: 'bg-success', text: 'text-teal-dark', bg: 'bg-success-soft' },
  draft: { dot: 'bg-warning', text: 'text-warning', bg: 'bg-warning-soft' },
  incomplete: { dot: 'bg-warning', text: 'text-warning', bg: 'bg-warning-soft' },
  needs_review: { dot: 'bg-warning', text: 'text-warning', bg: 'bg-warning-soft' },
  pending: { dot: 'bg-warning', text: 'text-warning', bg: 'bg-warning-soft' },
  unpublished: { dot: 'bg-ink-mute', text: 'text-ink-mute', bg: 'bg-muted' },
  archived: { dot: 'bg-ink-mute', text: 'text-ink-mute', bg: 'bg-muted' },
  inactive: { dot: 'bg-ink-mute', text: 'text-ink-mute', bg: 'bg-muted' },
  rejected: { dot: 'bg-danger', text: 'text-danger', bg: 'bg-danger-soft' },
  suspended: { dot: 'bg-danger', text: 'text-danger', bg: 'bg-danger-soft' },
  deleted: { dot: 'bg-danger', text: 'text-danger', bg: 'bg-danger-soft' },
};

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: string;
  label?: string;
  className?: string;
}) {
  const key = status?.toLowerCase() ?? '';
  const style = STYLES[key] ?? { dot: 'bg-ink-mute', text: 'text-ink-mute', bg: 'bg-muted' };
  return (
    <Badge
      variant="outline"
      className={cn(
        'gap-1.5 rounded-full border-transparent font-medium capitalize',
        style.bg,
        style.text,
        className,
      )}
    >
      <span aria-hidden="true" className={cn('size-1.5 rounded-full', style.dot)} />
      {label ?? status.replace(/_/g, ' ')}
    </Badge>
  );
}
