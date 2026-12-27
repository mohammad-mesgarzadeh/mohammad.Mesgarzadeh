import { cn } from '@/lib/classNames'

export function BrandMark({
  inverted = false,
  className,
}: {
  inverted?: boolean
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center',
        inverted ? 'bg-cream text-night' : 'bg-ink text-paper',
        className ?? 'h-10 w-10',
      )}
    >
      <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none">
        <path
          d="M5 25V7l11 13L27 7v18"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <rect x="24" y="21" width="4" height="4" fill="var(--accent)" />
      </svg>
    </span>
  )
}
