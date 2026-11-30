'use client';

import { useAuth } from '@/components/auth-provider';
import { LanguageSwitcher } from '@/components/shared/LanguageSwitcher';
import { SmartImage } from '@/components/shared/SmartImage';
import { BRAND_LOGOS } from '@/lib/brand';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Link, useRouter } from '@/i18n/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

const schema = z.object({
  email: z
    .string()
    .min(1, 'required')
    .refine((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'email'),
  password: z.string().min(1, 'required').min(8, 'passwordMin').max(128, 'passwordMax'),
});

type LoginValues = { email: string; password: string };

export default function LoginPage() {
  const t = useTranslations('auth');
  const tCommon = useTranslations('common');
  const { login, user, isLoading } = useAuth();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  useEffect(() => {
    if (!isLoading && user) router.replace('/admin');
  }, [isLoading, user, router]);

  async function onSubmit(values: LoginValues) {
    setSubmitting(true);
    try {
      await login(values.email, values.password);
      toast.success(t('loginSuccess'));
      router.replace('/admin');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('invalidCredentials'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-[#f3f6fb] lg:grid-cols-[minmax(0,1.05fr)_minmax(480px,.95fr)]">
      <aside className="relative hidden min-h-screen overflow-hidden bg-[linear-gradient(145deg,#00a99a_0%,#0e4b9f_54%,#082f68_100%)] p-10 text-white lg:flex lg:flex-col lg:justify-between lg:p-14 xl:p-16">
        <div
          aria-hidden="true"
          className="absolute -right-44 -top-40 size-152 rounded-full border border-white/10"
        />
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-20 size-108 rounded-full border border-white/10"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-48 -left-36 size-136 rounded-full bg-teal-bright/15 blur-3xl"
        />
        <div className="relative z-10">
          <div className="inline-flex rounded-2xl bg-white px-3.5 py-2.5 shadow-lg shadow-blue-950/15">
            <SmartImage
              src={BRAND_LOGOS.compact.src}
              alt={tCommon('appName')}
              width={BRAND_LOGOS.compact.width}
              height={BRAND_LOGOS.compact.height}
              className="h-20 w-auto object-contain"
              fallback={BRAND_LOGOS.compact.src}
            />
          </div>
        </div>
        <div className="relative z-10 max-w-xl pb-8 xl:pb-14">
          <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold tracking-wide text-white shadow-sm backdrop-blur-sm">
            <ShieldCheck className="size-4 text-teal-bright" />
            {t('secureAccess')}
          </span>
          <p className="max-w-lg text-5xl font-semibold leading-[1.07] tracking-[-.055em] xl:text-6xl">
            {t('loginTitle')}
          </p>
          <p className="mt-5 max-w-md text-base leading-7 text-white/80">{t('loginSubtitle')}</p>
          <div className="mt-10 flex max-w-md items-start gap-3.5 rounded-2xl border border-white/12 bg-black/10 p-4 backdrop-blur-sm">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/12 text-teal-bright">
              <LockKeyhole className="size-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-white">{t('secureAccess')}</p>
              <p className="mt-1 text-xs leading-5 text-white/70">
                {t('secureAccessDescription')}
              </p>
            </div>
          </div>
        </div>
        <p className="relative z-10 text-xs text-white/50">
          © {new Date().getFullYear()} PrimeCare Health Solutions
        </p>
      </aside>
      <main className="relative flex min-h-screen flex-col overflow-hidden bg-[radial-gradient(ellipse_at_80%_0%,rgba(0,169,154,.08),transparent_38%),linear-gradient(180deg,#fcfdff_0%,#f3f6fb_100%)] px-4 py-5 sm:px-8 lg:justify-center lg:px-12 xl:px-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 -right-28 hidden size-120 rounded-full border border-primary/5 lg:block"
        />
        <div className="relative z-10 mx-auto flex w-full max-w-md items-center justify-between lg:absolute lg:right-8 lg:top-7 lg:mx-0 lg:w-auto xl:right-12">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="rounded-full text-slate-500 hover:bg-white/80 hover:text-[var(--ink)]"
          >
            <Link href="/">← {t('backToWebsite')}</Link>
          </Button>
          <LanguageSwitcher />
        </div>
        <div className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10 lg:flex-none lg:py-0">
          <div className="mb-7 flex items-center justify-between lg:hidden">
            <SmartImage
              src={BRAND_LOGOS.primary.src}
              alt={tCommon('appName')}
              width={BRAND_LOGOS.primary.width}
              height={BRAND_LOGOS.primary.height}
              className="h-9 w-auto max-w-[min(58vw,14rem)] object-contain"
              fallback={BRAND_LOGOS.primary.src}
            />
            <span className="inline-flex size-10 items-center justify-center rounded-2xl border border-line bg-white text-primary shadow-sm">
              <ShieldCheck className="size-5" />
            </span>
          </div>
          <Card className="w-full rounded-[1.75rem] border-white/90 bg-white/95 py-2 shadow-[0_30px_80px_-42px_rgba(14,75,159,.24)] ring-1 ring-primary/5 backdrop-blur-xl">
            <CardHeader className="gap-3 px-6 pb-5 pt-7 sm:px-9 sm:pt-9">
              <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-[var(--brand-mint)] text-primary ring-1 ring-primary/5">
                <ShieldCheck className="size-6" />
              </span>
              <div className="space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-[.18em] text-primary">
                  {t('secureAccess')}
                </p>
                <CardTitle className="text-[1.7rem] font-semibold tracking-[-.04em] text-[var(--ink)] sm:text-3xl">
                  {t('loginTitle')}
                </CardTitle>
                <CardDescription className="max-w-sm leading-6 text-slate-500">
                  {t('loginSubtitle')}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="px-6 pb-7 sm:px-9 sm:pb-9">
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-[13px] font-semibold">
                    {t('email')}
                  </Label>
                  <div className="relative">
                    <Mail
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3.5 top-1/2 size-4.25 -translate-y-1/2 text-slate-400"
                    />
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder={t('emailPlaceholder')}
                      className="h-12 rounded-xl border-slate-200 pl-10 shadow-none focus-visible:bg-white"
                      {...register('email')}
                      aria-invalid={!!errors.email}
                    />
                  </div>
                  {errors.email ? (
                    <p className="text-xs text-destructive">
                      {t(errors.email.message === 'email' ? 'invalidEmail' : 'requiredEmail')}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-[13px] font-semibold">
                    {t('password')}
                  </Label>
                  <div className="relative">
                    <LockKeyhole
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3.5 top-1/2 size-4.25 -translate-y-1/2 text-slate-400"
                    />
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder={t('passwordPlaceholder')}
                      className="h-12 rounded-xl border-slate-200 pl-10 pr-12 shadow-none focus-visible:bg-white"
                      {...register('password')}
                      aria-invalid={!!errors.password}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((shown) => !shown)}
                      aria-label={t(showPassword ? 'hidePassword' : 'showPassword')}
                      title={t(showPassword ? 'hidePassword' : 'showPassword')}
                      className="absolute right-2.5 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-[var(--brand-mint)] hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    >
                      {showPassword ? (
                        <EyeOff className="size-4.5" aria-hidden="true" />
                      ) : (
                        <Eye className="size-4.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {errors.password ? (
                    <p className="text-xs text-destructive">
                      {errors.password.message === 'passwordMin'
                        ? t('passwordMin')
                        : t('requiredPassword')}
                    </p>
                  ) : null}
                </div>
                <Button
                  type="submit"
                  className="mt-2 h-12 w-full rounded-xl bg-primary font-semibold shadow-[0_8px_18px_-8px_rgba(15,118,110,.65)] transition hover:-translate-y-0.5 hover:bg-primary-hover"
                  disabled={submitting}
                >
                  {submitting ? t('signingIn') : t('signIn')}
                  <ArrowRight className="size-4" />
                </Button>
              </form>
              <div className="mt-6 flex items-center justify-center gap-2 border-t border-slate-100 pt-5 text-[11px] text-slate-400">
                <LockKeyhole className="size-3.5" />
                {t('secureAccessDescription')}
              </div>
            </CardContent>
          </Card>
          <p className="mt-5 text-center text-[11px] text-slate-400 lg:hidden">
            © {new Date().getFullYear()} PrimeCare Health Solutions
          </p>
        </div>
      </main>
    </div>
  );
}
