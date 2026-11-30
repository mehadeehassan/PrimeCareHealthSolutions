'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ApiError, apiRequest } from '@/lib/api';
import { ArrowRight, CircleCheck, CircleAlert, LoaderCircle, MessageSquareQuote, Send, Star, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { FormEvent } from 'react';
import { useState } from 'react';

type Values = {
  name: string;
  email: string;
  rating: number;
  message: string;
  publicationConsent: boolean;
  locale: string;
  website: string;
};

type FieldErrors = Partial<
  Record<'name' | 'rating' | 'message' | 'email' | 'consent' | 'form', string>
>;

const empty: Values = {
  name: '',
  email: '',
  rating: 0,
  message: '',
  publicationConsent: false,
  locale: 'en',
  website: '',
};

const MESSAGE_MIN = 10;
const MESSAGE_MAX = 3000;

export function TestimonialSubmission() {
  const t = useTranslations('home');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Values>({ ...empty, locale });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [hoverRating, setHoverRating] = useState(0);

  function set<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined, form: undefined }));
  }

  function openDialog() {
    setSuccess(false);
    setErrors({});
    setHoverRating(0);
    setOpen(true);
  }

  function validate(): FieldErrors {
    const next: FieldErrors = {};
    const name = values.name.trim();
    const message = values.message.trim();
    const email = values.email.trim();

    if (name.length < 2 || name.length > 120) next.name = t('reviewNameError');
    if (!Number.isInteger(values.rating) || values.rating < 1 || values.rating > 5) {
      next.rating = t('reviewRatingError');
    }
    if (message.length < MESSAGE_MIN || message.length > MESSAGE_MAX) {
      next.message = t('reviewMessageError');
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = t('reviewEmailError');
    if (!values.publicationConsent) next.consent = t('reviewConsentError');
    return next;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const nextErrors = validate();
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      const order: Array<'name' | 'rating' | 'message' | 'email' | 'consent'> = [
        'name',
        'rating',
        'message',
        'email',
        'consent',
      ];
      const first = order.find((key) => nextErrors[key]);
      if (first) {
        const target =
          first === 'rating'
            ? document.getElementById('review-rating-1')
            : document.getElementById(`review-${first}`);
        target?.focus();
      }
      return;
    }

    setBusy(true);
    setErrors({});
    try {
      await apiRequest('/api/v1/testimonials', {
        method: 'POST',
        token: null,
        body: {
          ...values,
          name: values.name.trim(),
          message: values.message.trim(),
          email: values.email.trim() || undefined,
          locale,
        },
      });
      setSuccess(true);
      setValues({ ...empty, locale });
    } catch (cause) {
      const status = cause instanceof ApiError ? cause.status : 0;
      setErrors({
        form:
          status === 429
            ? t('reviewRateLimit')
            : status === 409
              ? t('reviewDuplicate')
              : status === 400
                ? t('reviewValidationError')
                : t('reviewSubmitError'),
      });
    } finally {
      setBusy(false);
    }
  }

  const displayRating = hoverRating || values.rating;

  return (
    <>
      <div className="flex flex-col gap-4 rounded-card border border-teal-mid/15 bg-white p-5 shadow-[0_1px_2px_rgb(8_47_104/.04)] sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-mint text-teal-dark">
            <MessageSquareQuote aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <h3 className="font-heading text-lg font-semibold text-ink">
              {t('shareExperience')}
            </h3>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-soft">
              {t('shareExperienceDescription')}
            </p>
          </div>
        </div>
        <Button type="button" className="min-h-11 shrink-0" onClick={openDialog}>
          {t('writeReview')}
          <ArrowRight aria-hidden="true" />
        </Button>
      </div>

      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && busy) return;
          setOpen(nextOpen);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="flex max-h-[92dvh] w-[calc(100vw-1rem)] max-w-lg flex-col gap-0 overflow-hidden p-0 max-sm:h-dvh max-sm:max-h-none max-sm:w-screen max-sm:max-w-none max-sm:rounded-none"
        >
          <div className="relative shrink-0 border-b border-line bg-muted/25 p-5 pr-14">
            <DialogHeader>
              <DialogTitle className="font-heading text-lg font-semibold">
                {success ? t('reviewSuccessTitle') : t('reviewFormTitle')}
              </DialogTitle>
              <DialogDescription className="text-sm leading-6">
                {success ? t('reviewSuccess') : t('reviewFormDescription')}
              </DialogDescription>
            </DialogHeader>
            <DialogClose asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="absolute top-3 right-3"
                aria-label={tCommon('close')}
                disabled={busy}
              >
                <X />
              </Button>
            </DialogClose>
          </div>

          {success ? (
            <div role="status" className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-success-soft text-teal-dark">
                <CircleCheck aria-hidden="true" className="size-7" />
              </span>
              <h3 className="mt-4 font-heading text-lg font-semibold text-ink">
                {t('reviewSuccessTitle')}
              </h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-ink-soft">{t('reviewSuccess')}</p>
              <div className="mt-7 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSuccess(false);
                    setErrors({});
                  }}
                >
                  {t('reviewAnother')}
                </Button>
                <Button type="button" onClick={() => setOpen(false)}>
                  {tCommon('close')}
                </Button>
              </div>
            </div>
          ) : (
            <form className="flex min-h-0 flex-1 flex-col" onSubmit={submit} noValidate>
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
                {errors.form ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 p-3 text-sm leading-6 text-destructive"
                  >
                    <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                    <span>{errors.form}</span>
                  </div>
                ) : null}

                <div className="space-y-1.5">
                  <Label htmlFor="review-name">
                    {t('reviewName')} <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="review-name"
                    autoComplete="name"
                    maxLength={120}
                    required
                    aria-required="true"
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'review-name-error' : undefined}
                    value={values.name}
                    onChange={(event) => set('name', event.target.value)}
                    placeholder={t('reviewNamePlaceholder')}
                  />
                  {errors.name ? (
                    <p id="review-name-error" className="text-xs text-destructive">
                      {errors.name}
                    </p>
                  ) : null}
                </div>

                <fieldset>
                  <legend className="text-sm font-medium">
                    {t('reviewRating')} <span className="text-destructive">*</span>
                  </legend>
                  <p id="review-rating-hint" className="mt-1 text-xs text-muted-foreground">
                    {t('reviewRatingHint')}
                  </p>
                  <div
                    role="radiogroup"
                    aria-label={t('reviewRating')}
                    aria-required="true"
                    aria-invalid={Boolean(errors.rating)}
                    aria-describedby={
                      errors.rating ? 'review-rating-error review-rating-hint' : 'review-rating-hint'
                    }
                    className="mt-2 flex gap-0.5"
                    onMouseLeave={() => setHoverRating(0)}
                    onKeyDown={(event) => {
                      if (!['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(event.key)) {
                        return;
                      }
                      event.preventDefault();
                      const delta =
                        event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 1;
                      const next = Math.min(5, Math.max(1, (values.rating || 0) + delta));
                      set('rating', next);
                      document.getElementById(`review-rating-${next}`)?.focus();
                    }}
                  >
                    {Array.from({ length: 5 }, (_, index) => index + 1).map((rating) => (
                      <button
                        key={rating}
                        id={`review-rating-${rating}`}
                        type="button"
                        role="radio"
                        aria-checked={values.rating === rating}
                        aria-label={`${rating} ${t('reviewStars')}`}
                        tabIndex={
                          values.rating === rating || (!values.rating && rating === 1) ? 0 : -1
                        }
                        onMouseEnter={() => setHoverRating(rating)}
                        onFocus={() => setHoverRating(rating)}
                        onBlur={() => setHoverRating(0)}
                        onClick={() => set('rating', rating)}
                        className="rounded-lg p-1 text-[#c08a2c] outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring/60 motion-reduce:transform-none motion-reduce:transition-none"
                      >
                        <Star
                          aria-hidden="true"
                          className={`size-8 ${rating <= displayRating ? 'fill-current' : 'fill-transparent text-line-strong'}`}
                        />
                      </button>
                    ))}
                  </div>
                  {errors.rating ? (
                    <p id="review-rating-error" className="mt-1 text-xs text-destructive">
                      {errors.rating}
                    </p>
                  ) : null}
                </fieldset>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <Label htmlFor="review-message">
                      {t('reviewMessage')} <span className="text-destructive">*</span>
                    </Label>
                    <span
                      className={`text-xs tabular-nums ${
                        values.message.length > MESSAGE_MAX
                          ? 'text-destructive'
                          : 'text-muted-foreground'
                      }`}
                    >
                      {values.message.length}/{MESSAGE_MAX}
                    </span>
                  </div>
                  <Textarea
                    id="review-message"
                    rows={5}
                    maxLength={MESSAGE_MAX}
                    required
                    aria-required="true"
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? 'review-message-error' : 'review-message-hint'}
                    value={values.message}
                    onChange={(event) => set('message', event.target.value)}
                    placeholder={t('reviewMessagePlaceholder')}
                    className="min-h-32 resize-y leading-6"
                  />
                  <p id="review-message-hint" className="text-xs text-muted-foreground">
                    {t('reviewMessageHint', { min: MESSAGE_MIN, max: MESSAGE_MAX })}
                  </p>
                  {errors.message ? (
                    <p id="review-message-error" className="text-xs text-destructive">
                      {errors.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="review-email">
                    {t('reviewEmail')}{' '}
                    <span className="font-normal text-muted-foreground">
                      ({tCommon('optional')})
                    </span>
                  </Label>
                  <Input
                    id="review-email"
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'review-email-error' : 'review-email-hint'}
                    value={values.email}
                    onChange={(event) => set('email', event.target.value)}
                  />
                  <p id="review-email-hint" className="text-xs text-muted-foreground">
                    {t('reviewEmailHint')}
                  </p>
                  {errors.email ? (
                    <p id="review-email-error" className="text-xs text-destructive">
                      {errors.email}
                    </p>
                  ) : null}
                </div>

                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="review-website">Website</label>
                  <input
                    id="review-website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={values.website}
                    onChange={(event) => set('website', event.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="flex items-start gap-3 rounded-xl border border-line bg-muted/20 p-3 text-sm leading-6">
                    <input
                      id="review-consent"
                      type="checkbox"
                      className="mt-1 size-4 shrink-0 accent-primary"
                      checked={values.publicationConsent}
                      aria-invalid={Boolean(errors.consent)}
                      aria-describedby={errors.consent ? 'review-consent-error' : undefined}
                      onChange={(event) => set('publicationConsent', event.target.checked)}
                    />
                    <span>
                      {t('reviewConsent')} <span className="text-destructive">*</span>
                    </span>
                  </label>
                  {errors.consent ? (
                    <p id="review-consent-error" className="text-xs text-destructive">
                      {errors.consent}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="shrink-0 border-t border-line bg-white p-4">
                <Button type="submit" className="min-h-11 w-full" disabled={busy}>
                  {busy ? (
                    <>
                      <LoaderCircle aria-hidden="true" className="animate-spin" />
                      {t('reviewSubmitting')}
                    </>
                  ) : (
                    <>
                      <Send aria-hidden="true" />
                      {t('reviewSubmit')}
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
