import { AlertTriangle, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'

export function RouteLoadError({
  scope,
  onRetry,
}: {
  scope: 'public' | 'admin'
  onRetry: () => void
}) {
  const { t } = useTranslation('common')
  const content = (
    <div
      role="alert"
      className="tick-frame relative max-w-xl border border-line bg-surface p-7 shadow-[0_24px_60px_-40px_rgb(0_0_0/0.45)] sm:p-9"
    >
      <span className="inline-flex h-9 w-9 items-center justify-center border border-accent/45 bg-accent-soft text-accent">
        <AlertTriangle aria-hidden className="size-4" strokeWidth={2} />
      </span>
      <h1 className="mt-5 font-display text-3xl font-semibold leading-[1.02] tracking-[-0.03em] text-ink">
        {t('pageLoadErrorTitle')}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">{t('pageLoadErrorDescription')}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius)] border border-ink bg-ink px-5 text-sm font-semibold text-paper shadow-[3px_3px_0_0_var(--accent)] transition-colors hover:border-accent hover:bg-accent hover:text-accent-ink"
        >
          <RefreshCw aria-hidden className="size-4" />
          {t('pageLoadRetry')}
        </button>
        <ButtonLink to="/" variant="outline">
          {t('home')}
        </ButtonLink>
      </div>
    </div>
  )
  if (scope === 'admin') {
    return (
      <div className="admin-shell flex min-h-[60vh] items-center justify-center bg-paper px-4 py-16 text-ink">
        {content}
      </div>
    )
  }
  return (
    <div className="relative overflow-hidden border-b border-line bg-paper py-16 sm:py-24">
      <div aria-hidden className="paper-grid pointer-events-none absolute inset-0 opacity-60" />
      <Container className="relative flex justify-center">{content}</Container>
    </div>
  )
}
