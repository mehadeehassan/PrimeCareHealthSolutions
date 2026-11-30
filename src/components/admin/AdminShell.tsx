'use client';

import { useAuth } from '@/components/auth-provider';
import { LanguageSwitcher } from '@/components/shared/LanguageSwitcher';
import { SmartImage } from '@/components/shared/SmartImage';
import { BRAND_LOGOS } from '@/lib/brand';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { hasPermission } from '@/lib/permissions';
import {
  BriefcaseMedical,
  Building2,
  ClipboardList,
  FileText,
  FlaskConical,
  HelpCircle,
  Home,
  Image,
  Languages,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  ScrollText,
  Settings,
  ShieldCheck,
  Star,
  Stethoscope,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';

interface NavItem {
  href: string;
  key: string;
  icon: LucideIcon;
  permission?: string;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/admin', key: 'dashboard', icon: LayoutDashboard, permission: 'dashboard.view' },
  { href: '/admin/doctors', key: 'doctors', icon: Stethoscope, permission: 'doctors.view' },
  { href: '/admin/tests', key: 'tests', icon: FlaskConical, permission: 'tests.view' },
  {
    href: '/admin/categories',
    key: 'categories',
    icon: ClipboardList,
    permission: 'testCategories.view',
  },
  {
    href: '/admin/departments',
    key: 'departments',
    icon: Building2,
    permission: 'departments.view',
  },
  { href: '/admin/services', key: 'services', icon: BriefcaseMedical, permission: 'services.view' },
  { href: '/admin/homepage', key: 'homepage', icon: Home, permission: 'homepage.view' },
  { href: '/admin/pages', key: 'pages', icon: FileText, permission: 'pages.view' },
  { href: '/admin/gallery', key: 'gallery', icon: Image, permission: 'gallery.view' },
  {
    href: '/admin/messages',
    key: 'messages',
    icon: MessageSquare,
    permission: 'contactMessages.view',
  },
  { href: '/admin/faqs', key: 'faqs', icon: HelpCircle, permission: 'faqs.view' },
  { href: '/admin/testimonials', key: 'testimonials', icon: Star, permission: 'testimonials.view' },
  {
    href: '/admin/translations',
    key: 'translations',
    icon: Languages,
    permission: 'translations.view',
  },
  { href: '/admin/settings', key: 'settings', icon: Settings, permission: 'settings.view' },
  { href: '/admin/users', key: 'users', icon: Users, permission: 'users.view' },
  { href: '/admin/roles', key: 'roles', icon: ShieldCheck, permission: 'roles.view' },
  {
    href: '/admin/activity-logs',
    key: 'activityLogs',
    icon: ScrollText,
    permission: 'activityLogs.view',
  },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const t = useTranslations('admin');
  const tCommon = useTranslations('common');
  const { user, permissions, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const showCacheWarning = () => toast.error(t('translations.cacheWarning'));
    window.addEventListener('primecare:cache-invalidation-failed', showCacheWarning);
    return () => {
      window.removeEventListener('primecare:cache-invalidation-failed', showCacheWarning);
    };
  }, [t]);

  const visible = NAV_ITEMS.filter(
    (item) => !item.permission || hasPermission(permissions, item.permission),
  );
  const isActive = (href: string) =>
    href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);

  const renderNav = (onClick?: () => void) => (
    <nav className="space-y-1">
      {visible.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onClick}
            className={`relative flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors duration-200 ${active ? 'bg-[#0e4b9f] text-white before:absolute before:inset-y-2 before:left-0 before:w-0.75 before:rounded-full before:bg-teal-bright' : 'text-white/70 hover:bg-white/8 hover:text-white'}`}
            aria-current={active ? 'page' : undefined}
          >
            <Icon className="size-4 shrink-0" />
            {t(`nav.${item.key}`)}
          </Link>
        );
      })}
    </nav>
  );

  async function handleLogout() {
    await logout();
    router.replace('/admin/login');
  }

  return (
    <div className="flex min-h-screen bg-[#f3f6fb]">
      <aside className="hidden w-58 shrink-0 border-r border-[#17417e] bg-[#082f68] text-white lg:block">
        <div className="flex h-16 items-center border-b border-white/10 px-4">
          <div className="rounded-lg bg-white px-2.5 py-1.5">
            <SmartImage
              src={BRAND_LOGOS.compact.src}
              alt={tCommon('appName')}
              width={BRAND_LOGOS.compact.width}
              height={BRAND_LOGOS.compact.height}
              className="h-8 w-auto max-w-full object-contain"
              fallback={BRAND_LOGOS.compact.src}
            />
          </div>
        </div>
        <div className="px-3 py-4">
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[.18em] text-white/45">
            PrimeCare
          </p>
          {renderNav()}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-white/95 px-4 backdrop-blur-xl sm:px-5">
          <div className="flex items-center gap-3">
            <Sheet open={open} onOpenChange={setOpen}>
              <Button
                variant="outline"
                size="icon"
                className="lg:hidden"
                onClick={() => setOpen(true)}
                aria-label={t('nav.openMenu')}
              >
                <Menu className="size-5" />
              </Button>
              <SheetContent
                side="left"
                className="w-58 overflow-y-auto border-[#17417e] bg-[#082f68] p-0 text-white"
              >
                <SheetTitle className="sr-only">{t('nav.menu')}</SheetTitle>
                <div className="flex h-16 items-center border-b border-white/10 pl-5 pr-12">
                  <div className="rounded-lg bg-white px-2.5 py-1.5">
                    <SmartImage
                      src={BRAND_LOGOS.compact.src}
                      alt={tCommon('appName')}
                      width={BRAND_LOGOS.compact.width}
                      height={BRAND_LOGOS.compact.height}
                      className="h-8 w-auto max-w-full object-contain"
                      fallback={BRAND_LOGOS.compact.src}
                    />
                  </div>
                </div>
                <div className="px-3 py-4">
                  <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[.18em] text-white/45">
                    PrimeCare
                  </p>
                  {renderNav(() => setOpen(false))}
                </div>
              </SheetContent>
            </Sheet>
            <span className="hidden text-sm font-semibold min-[380px]:inline lg:hidden">
              {t('nav.adminPanel')}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="hidden text-xs font-medium text-slate-400 sm:inline">
              {t('nav.adminPanel')}
            </span>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="hidden rounded-full border-line-strong bg-white px-4 font-semibold text-teal-dark hover:bg-(--brand-mint) sm:inline-flex"
            >
              <Link href="/">{t('shell.viewWebsite')}</Link>
            </Button>
            <LanguageSwitcher compact className="sm:hidden" />
            <LanguageSwitcher className="hidden sm:inline-flex" />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="gap-2 rounded-full pl-2 pr-3 hover:bg-[#f1f6f4]"
                  aria-label={t('nav.profile')}
                >
                  <span className="flex size-9 items-center justify-center rounded-full bg-(--brand-mint) text-xs font-bold text-primary ring-1 ring-primary/15">
                    {(user?.name || user?.email || '?').slice(0, 1).toUpperCase()}
                  </span>
                  <span className="hidden max-w-35 truncate text-sm sm:inline">
                    {user?.name || user?.email}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="truncate">{user?.name}</div>
                  <div className="truncate text-xs text-muted-foreground">{user?.email}</div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {t('nav.profile')}: {user?.role}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push('/admin/settings')}>
                  <Settings className="size-4" /> {t('nav.settings')}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-destructive">
                  <LogOut className="size-4" /> {t('shell.logout')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              variant="ghost"
              size="icon"
              className="hidden"
              aria-label={t('nav.closeMenu')}
              onClick={() => setOpen(false)}
            >
              <X className="size-4" />
            </Button>
          </div>
        </header>

        <main className="admin-surface min-w-0 flex-1 p-4 sm:p-5 lg:p-7">{children}</main>
      </div>
    </div>
  );
}
