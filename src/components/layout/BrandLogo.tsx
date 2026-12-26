import { Link } from 'react-router'
import { BrandMark } from '@/components/ui/BrandMark'
import { siteConfig } from '@/data/site'
import { cn } from '@/lib/cn'

export function BrandLogo({
  inverted = false,
  onNavigate,
}: {
  inverted?: boolean
  onNavigate?: () => void
}) {
  return (
    <Link
      to="/"
      onClick={onNavigate}
      aria-label={`${siteConfig.name} — Home`}
      className="group inline-flex min-w-0 items-center gap-2.5 sm:gap-3"
    >
      <BrandMark inverted={inverted} className="h-9 w-9 sm:h-10 sm:w-10" />
      <span className="flex min-w-0 flex-col leading-none">
        <span
          className={cn(
            'truncate font-display text-base font-semibold tracking-[-0.015em] sm:text-[1.05rem]',
            inverted ? 'text-cream' : 'text-ink',
          )}
        >
          <span className="sm:hidden">M. Mesgarzadeh</span>
          <span className="hidden sm:inline">{siteConfig.name}</span>
        </span>
        <span
          className={cn(
            'mt-1.5 hidden font-mono text-[9.5px] font-medium uppercase tracking-[0.18em] sm:block',
            inverted ? 'text-cream/55' : 'text-muted',
          )}
        >
          {siteConfig.role}
        </span>
      </span>
    </Link>
  )
}
