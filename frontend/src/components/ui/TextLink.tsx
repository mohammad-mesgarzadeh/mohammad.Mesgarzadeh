import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/classNames'

interface BaseProps {
  children: ReactNode
  icon?: LucideIcon
  iconPosition?: 'left' | 'right'
  className?: string
  tone?: 'default' | 'light'
}

type TextLinkProps = BaseProps &
  (
    | { to: string; href?: never; externalHint?: never }
    | { href: string; to?: never; externalHint?: string }
  )

const toneClasses = {
  default: 'text-ink decoration-line-strong hover:text-accent hover:decoration-accent',
  light: 'text-cream decoration-cream/30 hover:text-gold hover:decoration-gold',
} as const

const RTL_FLIP_ICONS = new Set([
  'ArrowRight',
  'ArrowLeft',
  'ArrowUpRight',
  'ArrowUpLeft',
  'ChevronRight',
  'ChevronLeft',
])

function isExternalHttp(href: string): boolean {
  return /^https?:\/\//.test(href)
}

function iconClasses(Icon: LucideIcon | undefined, animated: boolean): string {
  const flips = Icon?.displayName ? RTL_FLIP_ICONS.has(Icon.displayName) : false
  return cn('size-4 shrink-0', flips && 'flip-rtl', animated && 'icon-nudge')
}

export function TextLink({
  children,
  icon: Icon,
  iconPosition = 'right',
  className,
  tone = 'default',
  externalHint,
  ...rest
}: TextLinkProps) {
  const classes = cn(
    'group inline-flex items-center gap-1.5 text-sm font-semibold underline decoration-1 underline-offset-4 transition-colors duration-200',
    toneClasses[tone],
    className,
  )

  const content = (
    <>
      {Icon && iconPosition === 'left' ? (
        <Icon aria-hidden className={iconClasses(Icon, false)} strokeWidth={2} />
      ) : null}
      <span>{children}</span>
      {Icon && iconPosition === 'right' ? (
        <Icon aria-hidden className={iconClasses(Icon, true)} strokeWidth={2} />
      ) : null}
    </>
  )

  if ('to' in rest && rest.to) {
    return (
      <Link to={rest.to} className={classes}>
        {content}
      </Link>
    )
  }

  const href = rest.href
  if (!href) {
    return null
  }
  const external = isExternalHttp(href)

  return (
    <a
      href={href}
      className={classes}
      {...(external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
    >
      {content}
      {external && externalHint ? <span className="sr-only"> (Opens in a new tab)</span> : null}
    </a>
  )
}
