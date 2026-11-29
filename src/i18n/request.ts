import { publicData } from '@/lib/api';
import type { AbstractIntlMessages } from 'next-intl';
import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';
import { notFound } from 'next/navigation';
import * as rootParams from 'next/root-params';
import { routing } from './routing';

interface TranslationResponse {
  locale: string;
  messages: AbstractIntlMessages;
}

export default getRequestConfig(async ({ locale }) => {
  if (!locale) {
    const paramValue = await rootParams.locale();
    if (hasLocale(routing.locales, paramValue)) {
      locale = paramValue;
    } else {
      notFound();
    }
  }

  // Requests for extension assets such as /sw.js can bypass the proxy's
  // file matcher and reach the dynamic [locale] segment. Never import an
  // arbitrary path as a translation module.
  if (!hasLocale(routing.locales, locale)) notFound();

  const catalog = await publicData<TranslationResponse>(`/api/v1/translations/${locale}`);

  return {
    locale,
    timeZone: 'Asia/Dhaka',
    messages: catalog.messages,
  };
});
