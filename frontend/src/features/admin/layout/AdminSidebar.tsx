import { NavLink, Link } from 'react-router'
import {
  Award,
  Briefcase,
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

const NAV_ITEMS = [
  { to: '/admin/dashboard', key: 'nav.dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/messages', key: 'nav.messages', icon: Inbox, end: false },
  { to: '/admin/posts', key: 'nav.posts', icon: FileText, end: false },
  { to: '/admin/categories', key: 'nav.categories', icon: FolderOpen, end: false },
  { to: '/admin/tags', key: 'nav.tags', icon: Tags, end: false },
  { to: '/admin/media', key: 'nav.media', icon: ImageIcon, end: false },
  { to: '/admin/projects', key: 'nav.projects', icon: FolderKanban, end: false },
  { to: '/admin/services', key: 'nav.services', icon: Layers, end: false },
  { to: '/admin/skills', key: 'nav.skills', icon: Award, end: false },
  { to: '/admin/experience', key: 'nav.experience', icon: Briefcase, end: false },
  { to: '/admin/profile', key: 'nav.profile', icon: UserRound, end: false },
  { to: '/admin/settings', key: 'nav.settings', icon: Settings, end: false },
  { to: '/admin/settings/seo', key: 'nav.seo', icon: Search, end: false },
  { to: '/admin/account', key: 'nav.account', icon: KeyRound, end: false },
]

export function AdminSidebar({
  variant = 'desktop',
  onNavigate,
}: {
  variant?: 'desktop' | 'mobile'
  onNavigate?: () => void
}) {
  const { admin, logout } = useAdminAuth()
  const { t } = useTranslation('admin')

  const handleLogout = () => {
    onNavigate?.()
    void logout()
  }

  return (
    <div
      className={cn(
        'relative flex h-full flex-col justify-between overflow-hidden bg-night px-4 py-6 text-cream',
        variant === 'desktop' && 'sticky top-0 hidden h-screen w-64 shrink-0 lg:flex',
      )}
    >
      <div aria-hidden className="blueprint-grid pointer-events-none absolute inset-0 opacity-60" />
      <div className="relative">
        <Link
          to="/admin/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-3 border-b border-cream/10 px-2 pb-4"
        >
          <span className="grid size-9 shrink-0 place-items-center border border-accent-bright/60 bg-accent text-accent-ink">
            <ShieldCheck aria-hidden className="size-[18px]" />
          </span>
          <span className="flex min-w-0 flex-col leading-none">
            <span className="font-display text-base font-semibold tracking-[-0.01em] text-cream">
              {t('administration')}
            </span>
            <span className="mt-1.5 font-mono text-[9.5px] font-medium uppercase tracking-[0.16em] text-cream/50">
              {t('brandName')}
            </span>
          </span>
        </Link>

        <nav aria-label={t('administration')} className="mt-8">
          <p className="px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-cream/70">
            {t('workspace')}
          </p>
          <ul className="mt-2 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 rounded-[var(--radius)] px-3 py-2.5 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-cream/12 text-cream shadow-[inset_2px_0_0_var(--accent-bright)] rtl:shadow-[inset_-2px_0_0_var(--accent-bright)]'
                          : 'text-cream/65 hover:bg-cream/6 hover:text-cream',
                      )
                    }
                  >
                    <Icon aria-hidden className="size-4" strokeWidth={1.8} />
                    {t(item.key)}
                  </NavLink>
                </li>
              )
            })}
          </ul>

          <p className="mt-8 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-cream/70">
            {t('session')}
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-2 flex w-full items-center gap-2.5 rounded-[var(--radius)] px-3 py-2.5 text-start text-sm font-medium text-cream/65 transition-colors hover:bg-cream/6 hover:text-cream"
          >
            <LogOut aria-hidden className="size-4" strokeWidth={1.8} />
            {t('logout')}
          </button>
        </nav>
      </div>

      <div className="relative border border-cream/10 bg-cream/[0.04] px-3 py-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center border border-cream/15 bg-cream/10 font-mono text-[11px] font-semibold uppercase text-cream">
            {admin ? initialsOf(admin.name) : 'A'}
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-cream">
              {admin?.name ?? t('administration')}
            </p>
            <p className="truncate text-[11px] text-cream/50">{admin?.email}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
