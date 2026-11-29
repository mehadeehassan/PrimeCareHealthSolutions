import type { Locale, LocalizedText } from './types';

export const APP_TIME_ZONE = 'Asia/Dhaka';

export function pickLocalized(
  value: LocalizedText | string | null | undefined,
  locale: Locale,
  fallback = '',
): string {
  if (!value) return fallback;
  if (typeof value === 'string') return value || fallback;
  const localized = value[locale]?.trim();
  if (localized) return localized;
  return value.en?.trim() || value.bn?.trim() || fallback;
}

export function hasText(value: LocalizedText | null | undefined): boolean {
  if (!value) return false;
  return Boolean(value.en?.trim() || value.bn?.trim());
}

export function formatCurrency(amount: number, currency = 'BDT', locale: Locale = 'en'): string {
  try {
    return new Intl.NumberFormat(locale === 'bn' ? 'bn-BD' : 'en-BD', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

export function formatDate(
  value: string | Date | null | undefined,
  locale: Locale = 'en',
  withTime = false,
): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(locale === 'bn' ? 'bn-BD' : 'en-GB', {
    timeZone: APP_TIME_ZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date);
}

export function formatTimeOfDay(value: string | null | undefined, locale: Locale = 'en'): string {
  if (!value) return '—';
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!match) return value;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return value;

  // Opening hours are local wall-clock times. Format UTC fields to avoid
  // shifting them according to the visitor's device timezone.
  const date = new Date(Date.UTC(2024, 0, 1, hours, minutes));
  return new Intl.DateTimeFormat(locale === 'bn' ? 'bn-BD' : 'en-BD', {
    hour: 'numeric',
    ...(minutes === 0 ? {} : { minute: '2-digit' }),
    hour12: true,
    timeZone: 'UTC',
  }).format(date);
}

export function dateInputBoundaryIso(value: string, endOfDay = false): string | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return undefined;
  const [, year, month, day] = match;
  // Dhaka is UTC+06:00. Convert the selected calendar date in that zone to UTC.
  const timestamp =
    Date.UTC(
      Number(year),
      Number(month) - 1,
      Number(day),
      endOfDay ? 23 : 0,
      endOfDay ? 59 : 0,
      endOfDay ? 59 : 0,
      endOfDay ? 999 : 0,
    ) -
    6 * 60 * 60 * 1000;
  return new Date(timestamp).toISOString();
}

export function digitsOnly(value: string | null | undefined): string {
  return (value || '').replace(/[^\d+]/g, '').replace(/^\+/, '');
}

export function telHref(phone: string): string {
  return `tel:${(phone || '').replace(/[^\d+]/g, '')}`;
}

export function whatsappHref(phone: string, message?: string): string {
  const number = digitsOnly(phone);
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${number}${text}`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}
