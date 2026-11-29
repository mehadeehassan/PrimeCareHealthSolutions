'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { ScheduleItem } from '@/lib/types';
import { Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

const WEEK_DAYS = ['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday'];

export function ScheduleEditor({
  value,
  onChange,
}: {
  value: ScheduleItem[];
  onChange: (value: ScheduleItem[]) => void;
}) {
  const t = useTranslations('admin');
  const tCommon = useTranslations('common');
  const rows = value ?? [];

  function update(index: number, patch: Partial<ScheduleItem>) {
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  return (
    <div className="space-y-2">
      {rows.map((row, index) => (
        <div
          key={index}
          className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-[1fr_1fr_1fr_1fr_auto]"
        >
          <select
            aria-label={t('fields.day')}
            value={row.day}
            onChange={(e) => update(index, { day: e.target.value })}
            className="h-9 rounded-md border border-input bg-background px-2 text-sm"
          >
            {WEEK_DAYS.map((day) => (
              <option key={day} value={day}>
                {tCommon(`days.${day}`)}
              </option>
            ))}
          </select>
          <Input
            aria-label={t('fields.startTime')}
            type="time"
            value={row.startTime}
            onChange={(e) => update(index, { startTime: e.target.value })}
          />
          <Input
            aria-label={t('fields.endTime')}
            type="time"
            value={row.endTime}
            onChange={(e) => update(index, { endTime: e.target.value })}
          />
          <Input
            aria-label={t('fields.room')}
            value={row.room}
            onChange={(e) => update(index, { room: e.target.value })}
            placeholder={t('fields.room')}
          />
          <div className="flex items-center justify-between gap-2 sm:flex-col">
            <Label className="text-xs text-muted-foreground">{t('fields.isAvailable')}</Label>
            <Switch
              checked={row.isAvailable}
              onCheckedChange={(checked) => update(index, { isAvailable: checked })}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onChange(rows.filter((_, i) => i !== index))}
              aria-label={tCommon('remove')}
            >
              <Trash2 className="size-4 text-destructive" />
            </Button>
          </div>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() =>
          onChange([
            ...rows,
            { day: 'sunday', startTime: '', endTime: '', room: '', isAvailable: true },
          ])
        }
      >
        <Plus className="size-4" /> {tCommon('addItem')}
      </Button>
    </div>
  );
}
