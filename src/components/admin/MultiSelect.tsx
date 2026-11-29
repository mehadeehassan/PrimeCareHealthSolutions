'use client';

import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

export interface MultiSelectOption {
  value: string;
  label: string;
}

export function MultiSelect({
  options,
  value,
  onChange,
  label,
  emptyLabel,
  selectedLabel,
  disabled = false,
  maxSelected,
}: {
  options: MultiSelectOption[];
  value: string[];
  onChange: (value: string[]) => void;
  label?: string;
  emptyLabel?: string;
  selectedLabel?: (count: number) => string;
  disabled?: boolean;
  maxSelected?: number;
}) {
  function toggle(id: string, checked: boolean) {
    onChange(checked ? [...value, id] : value.filter((v) => v !== id));
  }

  return (
    <div className="rounded-md border border-border">
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        {label ? <Label className="text-xs">{label}</Label> : null}
        <span className="text-xs text-muted-foreground">
          {selectedLabel ? selectedLabel(value.length) : `${value.length}`}
        </span>
      </div>
      <div className="max-h-48 space-y-1.5 overflow-y-auto p-3">
        {options.length === 0 ? (
          <p className="text-xs text-muted-foreground">{emptyLabel}</p>
        ) : (
          options.map((option) => (
            <label
              key={option.value}
              className={`flex items-center gap-2 text-sm ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
            >
              <Checkbox
                disabled={
                  disabled ||
                  (!value.includes(option.value) &&
                    maxSelected !== undefined &&
                    value.length >= maxSelected)
                }
                checked={value.includes(option.value)}
                onCheckedChange={(checked) => toggle(option.value, checked === true)}
              />
              <span className="truncate">{option.label}</span>
            </label>
          ))
        )}
      </div>
    </div>
  );
}
