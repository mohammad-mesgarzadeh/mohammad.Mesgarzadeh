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
import { useAdminAuth } from '@/features/admin/auth/hooks/useAdminAuth'
import { cn } from '@/lib/cn'
import { initialsOf } from '@/features/admin/utils/format'

const NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/messages', label: 'Contact Messages', icon: Inbox, end: false },
  { to: '/admin/posts', label: 'Articles', icon: FileText, end: false },
  { to: '/admin/categories', label: 'Categories', icon: FolderOpen, end: false },
  { to: '/admin/tags', label: 'Tags', icon: Tags, end: false },
  { to: '/admin/media', label: 'Media Library', icon: ImageIcon, end: false },
  { to: '/admin/projects', label: 'Projects', icon: FolderKanban, end: false },
  { to: '/admin/services', label: 'Services', icon: Layers, end: false },
  { to: '/admin/skills', label: 'Skills', icon: Award, end: false },
  { to: '/admin/experience', label: 'Experience', icon: Briefcase, end: false },
  { to: '/admin/profile', label: 'Profile', icon: UserRound, end: false },
  { to: '/admin/settings', label: 'Website Settings', icon: Settings, end: false },
  { to: '/admin/settings/seo', label: 'SEO', icon: Search, end: false },
  { to: '/admin/account', label: 'Account', icon: KeyRound, end: false },
]

export function AdminSidebar({
  variant = 'desktop',
  onNavigate,
}: {
  variant?: 'desktop' | 'mobile'
  onNavigate?: () => void
}) {
  const { admin, logout } = useAdminAuth()

  const handleLogout = () => {
    onNavigate?.()
    void logout()
  }

  return (
    <div
      className={cn(
        'flex h-full flex-col justify-between bg-night px-4 py-6 text-cream',
        variant === 'desktop' && 'sticky top-0 hidden h-screen w-64 shrink-0 lg:flex',
      )}
    >
      <div>
        <Link
          to="/admin/dashboard"
          onClick={onNavigate}
          aria-label="Admin dashboard home"
          className="flex items-center gap-3 rounded-[var(--radius)] px-2 py-1.5"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-[var(--radius)] bg-accent text-accent-ink">
            <ShieldCheck aria-hidden className="size-[18px]" />
          </span>
          <span className="flex min-w-0 flex-col leading-none">
            <span className="font-display text-base font-semibold tracking-[-0.01em] text-cream">
              Administration
            </span>
            <span className="mt-1.5 font-mono text-[9.5px] font-medium uppercase tracking-[0.16em] text-cream/50">
              M. Mesgarzadeh
            </span>
          </span>
        </Link>

        <nav aria-label="Admin navigation" className="mt-8">
          <p className="px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-cream/40">
            Workspace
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
                          ? 'bg-cream/12 text-cream shadow-[inset_2px_0_0_var(--accent-bright)]'
                          : 'text-cream/65 hover:bg-cream/6 hover:text-cream',
                      )
                    }
                  >
                    <Icon aria-hidden className="size-4" strokeWidth={1.8} />
                    {item.label}
                  </NavLink>
                </li>
              )
            })}
          </ul>

          <p className="mt-8 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-cream/40">
            Session
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-2 flex w-full items-center gap-2.5 rounded-[var(--radius)] px-3 py-2.5 text-left text-sm font-medium text-cream/65 transition-colors hover:bg-cream/6 hover:text-cream"
          >
            <LogOut aria-hidden className="size-4" strokeWidth={1.8} />
            Logout
          </button>
        </nav>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-cream/12 font-mono text-[11px] font-semibold uppercase text-cream">
            {admin ? initialsOf(admin.name) : 'A'}
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-cream">
              {admin?.name ?? 'Administrator'}
            </p>
            <p className="truncate text-[11px] text-cream/55">{admin?.email ?? ''}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
