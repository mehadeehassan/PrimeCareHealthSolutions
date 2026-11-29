'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { apiRequest, errorDetails, errorMessage } from '@/lib/api';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

interface ContactFormValues {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  website?: string;
}

export function ContactForm({ defaultSubject = '' }: { defaultSubject?: string }) {
  const t = useTranslations('contact');
  const tValidation = useTranslations('validation');
  const tCommon = useTranslations('common');

  const schema = z.object({
    name: z.string().min(1, tValidation('required')).max(120),
    email: z
      .string()
      .min(1, tValidation('required'))
      .refine((value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), tValidation('email')),
    phone: z.string().max(30).optional().or(z.literal('')),
    subject: z.string().min(1, tValidation('required')).max(200),
    message: z.string().min(5, tValidation('min')).max(5000, tValidation('max')),
    website: z.string().max(200).optional().or(z.literal('')),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      subject: defaultSubject.slice(0, 200),
      message: '',
      website: '',
    },
  });

  async function onSubmit(values: ContactFormValues) {
    try {
      await apiRequest('/api/v1/contact-messages', { method: 'POST', body: values, token: null });
      toast.success(t('success'));
      reset();
    } catch (error) {
      const details = errorDetails(error);
      toast.error(details[0] || errorMessage(error) || t('error'));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate data-lpignore="true" className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">{t('name')}</Label>
          <Input
            id="name"
            {...register('name')}
            aria-invalid={!!errors.name}
            placeholder={t('namePlaceholder')}
            className="h-11 rounded-control border-line-strong bg-white"
          />
          {errors.name ? <p className="text-xs text-destructive">{errors.name.message}</p> : null}
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">{t('email')}</Label>
          <Input
            id="email"
            type="email"
            {...register('email')}
            aria-invalid={!!errors.email}
            placeholder={t('emailPlaceholder')}
            className="h-11 rounded-control border-line-strong bg-white"
          />
          {errors.email ? <p className="text-xs text-destructive">{errors.email.message}</p> : null}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="phone">
          {t('phone')} <span className="text-muted-foreground">({tCommon('optional')})</span>
        </Label>
        <Input
          id="phone"
          type="tel"
          {...register('phone')}
          placeholder={t('phonePlaceholder')}
          className="h-11 rounded-control border-line-strong bg-white"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="subject">{t('subject')}</Label>
        <Input
          id="subject"
          {...register('subject')}
          aria-invalid={!!errors.subject}
          placeholder={t('subjectPlaceholder')}
          className="h-11 rounded-control border-line-strong bg-white"
        />
        {errors.subject ? (
          <p className="text-xs text-destructive">{errors.subject.message}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="message">{t('message')}</Label>
        <Textarea
          id="message"
          rows={5}
          {...register('message')}
          aria-invalid={!!errors.message}
          placeholder={t('messagePlaceholder')}
          className="min-h-32 rounded-control border-line-strong bg-white"
        />
        {errors.message ? (
          <p className="text-xs text-destructive">{errors.message.message}</p>
        ) : null}
      </div>

      <div className="hidden" aria-hidden="true">
        <Label htmlFor="website">Website</Label>
        <input id="website" type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
      </div>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="h-11 w-full rounded-control bg-primary px-6 font-semibold hover:bg-primary-hover sm:w-auto"
      >
        {isSubmitting ? t('sending') : t('send')}
      </Button>
    </form>
  );
}
