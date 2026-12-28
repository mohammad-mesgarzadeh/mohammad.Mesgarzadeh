import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/classNames'

type ButtonVariant =
  'primary' | 'accent' | 'outline' | 'light' | 'outlineLight' | 'night' | 'outlineAccent' | 'ghost'

type ButtonSize = 'sm' | 'md' | 'lg'

interface BaseProps {
  children: ReactNode
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
  icon?: LucideIcon
  iconPosition?: 'left' | 'right'
  onClick?: () => void
}

type ButtonLinkProps = BaseProps &
  (
    | { to: string; href?: never; externalHint?: never }
    | { href: string; to?: never; externalHint?: string }
  )

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'border-ink bg-ink text-paper hover:border-accent hover:bg-accent hover:text-accent-ink',
  accent: 'border-accent bg-accent text-accent-ink hover:border-ink hover:bg-ink hover:text-paper',
  outline:
    'border-line-strong bg-transparent text-ink hover:border-ink hover:bg-ink hover:text-paper',
  light: 'border-cream bg-cream text-night hover:border-gold hover:bg-gold hover:text-night',
  outlineLight:
    'border-cream/35 bg-transparent text-cream hover:border-cream hover:bg-cream hover:text-night',
  night: 'border-night bg-night text-cream hover:border-cream hover:bg-cream hover:text-night',
  outlineAccent:
    'border-accent-ink/45 bg-transparent text-accent-ink hover:border-night hover:bg-night hover:text-cream',
  ghost: 'border-transparent bg-transparent px-0 text-ink hover:text-accent',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-xs',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-6 text-[0.9375rem]',
}

const RTL_FLIP_ICONS = new Set([
  'ArrowRight',
  'ArrowLeft',
  'ArrowUpRight',
  'ArrowUpLeft',
  'ChevronRight',
  'ChevronLeft',
])

function iconClasses(Icon: LucideIcon | undefined, animated: boolean): string {
  const flips = Icon?.displayName ? RTL_FLIP_ICONS.has(Icon.displayName) : false
  return cn('size-4 shrink-0', flips && 'flip-rtl', animated && 'icon-nudge')
}

function isExternalHttp(href: string): boolean {
  return /^https?:\/\//.test(href)
}

export function ButtonLink({
  children,
  variant = 'primary',
  size = 'md',
  className,
  icon: Icon,
  iconPosition = 'right',
  externalHint,
  onClick,
  ...rest
}: ButtonLinkProps) {
  const classes = cn(
    'group relative inline-flex shrink-0 items-center justify-center gap-2 rounded-[var(--radius)] border font-semibold leading-none transition-[color,background-color,border-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0',
    variantClasses[variant],
    variant === 'ghost' ? '' : sizeClasses[size],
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
      <Link to={rest.to} className={classes} onClick={onClick}>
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
      onClick={onClick}
      {...(external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
    >
      {content}
      {external && externalHint ? <span className="sr-only"> (Opens in a new tab)</span> : null}
    </a>
  )
}
