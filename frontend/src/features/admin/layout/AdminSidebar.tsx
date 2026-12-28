import '@/features/admin/adminI18n'
import { NavLink, Link } from 'react-router'
import {
  Award,
  Briefcase,
  ExternalLink,
  FileText,
  FolderKanban,
  FolderOpen,
  Image as ImageIcon,
  Inbox,
  KeyRound,
  LayoutDashboard,
  Layers,
  LogOut,
  Search,
  Settings,
  ShieldCheck,
  Tags,
  UserRound,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAdminAuth } from '@/features/admin/auth/hooks/useAdminAuth'
import { cn } from '@/lib/cn'
import { initialsOf } from '@/features/admin/utils/format'
import { useLocale } from '@/i18n/LocaleProvider'
import { prefetchAdminRoute } from '@/lib/routeModules'

const GROUPS = [
  {
    key: 'groupContent',
    items: [
      { to: '/admin/dashboard', key: 'nav.dashboard', icon: LayoutDashboard, end: true },
      { to: '/admin/messages', key: 'nav.messages', icon: Inbox, end: false },
      { to: '/admin/posts', key: 'nav.posts', icon: FileText, end: false },
      { to: '/admin/categories', key: 'nav.categories', icon: FolderOpen, end: false },
      { to: '/admin/tags', key: 'nav.tags', icon: Tags, end: false },
      { to: '/admin/media', key: 'nav.media', icon: ImageIcon, end: false },
    ],
  },
  {
    key: 'groupPortfolio',
    items: [
      { to: '/admin/projects', key: 'nav.projects', icon: FolderKanban, end: false },
      { to: '/admin/services', key: 'nav.services', icon: Layers, end: false },
      { to: '/admin/skills', key: 'nav.skills', icon: Award, end: false },
      { to: '/admin/experience', key: 'nav.experience', icon: Briefcase, end: false },
    ],
  },
  {
    key: 'groupSystem',
    items: [
      { to: '/admin/profile', key: 'nav.profile', icon: UserRound, end: false },
      { to: '/admin/settings', key: 'nav.settings', icon: Settings, end: false },
      { to: '/admin/settings/seo', key: 'nav.seo', icon: Search, end: false },
      { to: '/admin/account', key: 'nav.account', icon: KeyRound, end: false },
    ],
  },
] as const

export function AdminSidebar({
  variant = 'desktop',
  onNavigate,
}: {
  variant?: 'desktop' | 'mobile'
  onNavigate?: () => void
}) {
  const { admin, logout } = useAdminAuth()
  const { t } = useTranslation('admin')
  const { to } = useLocale()

  const handleLogout = () => {
    onNavigate?.()
    void logout()
  }

  let counter = 0

  return (
    <div
      className={cn(
        'relative flex h-full flex-col justify-between overflow-hidden bg-night px-4 py-5 text-cream',
        variant === 'desktop' && 'sticky top-0 hidden h-screen w-[272px] shrink-0 lg:flex',
      )}
    >
      <div aria-hidden className="blueprint-grid pointer-events-none absolute inset-0 opacity-50" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-accent-bright/70"
      />

      <div className="relative overflow-y-auto">
        <Link
          to="/admin/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-3 border-b border-cream/10 px-1 pb-4"
        >
          <span className="grid size-9 shrink-0 place-items-center border border-accent-bright/60 bg-accent text-accent-ink">
            <ShieldCheck aria-hidden className="size-[18px]" />
          </span>
          <span className="flex min-w-0 flex-col leading-none">
            <span className="font-display text-base font-semibold tracking-[-0.01em] text-cream">
              {t('administration')}
            </span>
            <span className="mt-1.5 font-mono text-[9px] font-medium uppercase tracking-[0.18em] text-cream/50">
              {t('brandName')}
            </span>
          </span>
        </Link>

        <nav aria-label={t('administration')} className="mt-6 space-y-6">
          {GROUPS.map((group) => (
            <div key={group.key}>
              <p className="flex items-center gap-2 px-2 font-mono text-[9px] font-semibold uppercase tracking-[0.2em] text-cream/45">
                <span aria-hidden className="h-px w-3 bg-gold/60" />
                {t(group.key)}
              </p>
              <ul className="mt-2 space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon
                  counter += 1
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        onClick={onNavigate}
                        onMouseEnter={() => prefetchAdminRoute(item.to)}
                        onFocus={() => prefetchAdminRoute(item.to)}
                        className="admin-nav-link"
                      >
                        <Icon aria-hidden className="size-4 shrink-0" strokeWidth={1.8} />
                        <span className="truncate">{t(item.key)}</span>
                        <span aria-hidden className="admin-nav-index">
                          {String(counter).padStart(2, '0')}
                        </span>
                      </NavLink>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="relative mt-6 space-y-2">
        <Link
          to={to('/')}
          className="flex items-center justify-between gap-2 border border-cream/12 px-3 py-2 font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-cream/65 transition-colors hover:border-gold/50 hover:text-gold"
        >
          {t('viewWebsite')}
          <ExternalLink aria-hidden className="size-3.5" />
        </Link>

        <div className="border border-cream/12 bg-cream/[0.04] px-3 py-3">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center border border-cream/15 bg-cream/10 font-mono text-[11px] font-semibold uppercase text-cream">
              {admin ? initialsOf(admin.name) : 'A'}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-cream">
                {admin?.name ?? t('administration')}
              </p>
              <p className="truncate text-[11px] text-cream/50">{admin?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-2.5 flex w-full items-center gap-2 border-t border-cream/10 pt-2.5 text-start text-xs font-medium text-cream/60 transition-colors hover:text-gold"
          >
            <LogOut aria-hidden className="size-3.5" strokeWidth={1.8} />
            {t('logout')}
          </button>
        </div>
      </div>
    </div>
  )
}
