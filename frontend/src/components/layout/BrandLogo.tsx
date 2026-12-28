import { useState } from 'react'
import { Link } from 'react-router'
import { BrandMark } from '@/components/ui/BrandMark'
import { useLocale } from '@/i18n/LocaleProvider'
import { usePortfolioContent } from '@/features/portfolio/PortfolioContentProvider'
import { cn } from '@/lib/classNames'

export function BrandLogo({
  inverted = false,
  onNavigate,
}: {
  inverted?: boolean
  onNavigate?: () => void
}) {
  const { identity, profile } = usePortfolioContent()
  const { to } = useLocale()
  const [failedLogo, setFailedLogo] = useState<string | null>(null)
  const showLogo = Boolean(identity.logoUrl) && failedLogo !== identity.logoUrl
  return (
    <Link
      to={to('/')}
      onClick={onNavigate}
      className="group inline-flex min-w-0 items-center gap-2.5 sm:gap-3"
    >
      {showLogo ? (
        <img
          src={identity.logoUrl ?? undefined}
          alt=""
          onError={() => setFailedLogo(identity.logoUrl)}
          className="h-9 w-9 shrink-0 object-contain sm:h-10 sm:w-10"
        />
      ) : (
        <BrandMark inverted={inverted} className="h-9 w-9 sm:h-10 sm:w-10" />
      )}
      <span className="flex min-w-0 flex-col leading-none">
        <span
          className={cn(
            'truncate font-display text-base font-semibold tracking-[-0.015em] sm:text-[1.05rem]',
            inverted ? 'text-cream' : 'text-ink',
          )}
        >
          {identity.websiteName}
        </span>
        <span
          className={cn(
            'mt-1.5 hidden font-mono text-[9.5px] font-medium uppercase tracking-[0.18em] sm:block',
            inverted ? 'text-cream/55' : 'text-muted',
          )}
        >
          {profile.professionalTitle}
        </span>
        <span className="sr-only">{identity.websiteName}</span>
      </span>
    </Link>
  )
}
