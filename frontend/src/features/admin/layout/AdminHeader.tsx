import '@/features/admin/adminI18n'
import { Link, useLocation, useNavigate } from 'react-router'
import { ChevronRight, LogOut, Menu, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/app/components/ui/dropdown-menu'
import { useAdminAuth } from '@/features/admin/auth/hooks/useAdminAuth'
import { initialsOf } from '@/features/admin/utils/format'
import { LanguageSwitcher } from '@/i18n/LanguageSwitcher'

function pageTitleKey(pathname: string): string {
  if (pathname === '/admin/dashboard') return 'pageTitles.dashboard'
  if (pathname === '/admin/messages') return 'pageTitles.messages'
  if (/^\/admin\/messages\/[^/]+$/.test(pathname)) return 'pageTitles.messageDetails'
  const titles: [RegExp, string][] = [
    [/^\/admin\/posts(\/.*)?$/, 'pageTitles.articles'],
    [/^\/admin\/categories$/, 'pageTitles.categories'],
    [/^\/admin\/tags$/, 'pageTitles.tags'],
    [/^\/admin\/media(\/.*)?$/, 'pageTitles.media'],
    [/^\/admin\/projects(\/.*)?$/, 'pageTitles.projects'],
    [/^\/admin\/services(\/.*)?$/, 'pageTitles.services'],
    [/^\/admin\/skills(\/.*)?$/, 'pageTitles.skills'],
    [/^\/admin\/skill-categories$/, 'pageTitles.skillCategories'],
    [/^\/admin\/experience(\/.*)?$/, 'pageTitles.experience'],
    [/^\/admin\/profile$/, 'pageTitles.profile'],
    [/^\/admin\/settings$/, 'pageTitles.settings'],
    [/^\/admin\/settings\/seo$/, 'pageTitles.seo'],
    [/^\/admin\/account$/, 'pageTitles.account'],
  ]
  return titles.find(([pattern]) => pattern.test(pathname))?.[1] ?? 'pageTitles.notFound'
}

export function AdminHeader({ onOpenMobileNav }: { onOpenMobileNav: () => void }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { admin, logout } = useAdminAuth()
  const { t } = useTranslation('admin')
  const current = t(pageTitleKey(location.pathname))

  const handleLogout = async () => {
    await logout()
    navigate('/admin/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur-md">
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-accent/70 via-accent/20 to-transparent"
      />
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenMobileNav}
            aria-label={t('common.openMenu')}
            className="inline-flex size-10 items-center justify-center rounded-[var(--radius)] border border-line text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper lg:hidden"
          >
            <Menu aria-hidden className="size-5" strokeWidth={1.8} />
          </button>

          <nav aria-label="Breadcrumb" className="min-w-0">
            <ol className="flex items-center gap-1.5 text-sm">
              <li>
                <Link
                  to="/admin/dashboard"
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-muted transition-colors hover:text-ink"
                >
                  <ShieldCheck aria-hidden className="size-3.5" />
                  {t('admin')}
                </Link>
              </li>
              <li aria-hidden className="text-muted">
                <ChevronRight className="size-3.5 flip-rtl" />
              </li>
              <li aria-current="page" className="truncate font-semibold text-ink">
                {current}
              </li>
            </ol>
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-[var(--radius)] border border-line bg-surface px-2 py-1.5 text-start transition-colors hover:border-ink/60"
              >
                <span className="grid size-7 place-items-center border border-accent/40 bg-night font-mono text-[10px] font-semibold uppercase text-cream">
                  {admin ? initialsOf(admin.name) : 'A'}
                </span>
                <span className="hidden max-w-[140px] truncate text-sm font-semibold text-ink sm:block">
                  {admin?.name ?? t('common.administrator')}
                </span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuLabel>
                <span className="block truncate text-sm font-semibold">{admin?.name}</span>
                <span className="mt-0.5 block truncate text-xs font-normal text-muted">
                  {admin?.email}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => {
                  void handleLogout()
                }}
                className="gap-2 text-destructive focus:text-destructive"
              >
                <LogOut aria-hidden className="size-4" />
                {t('logout')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
