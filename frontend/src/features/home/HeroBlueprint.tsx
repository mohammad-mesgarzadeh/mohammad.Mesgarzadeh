import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/classNames'

const NODES = [
  { index: '01', title: 'blueprintNodeUi', tech: 'blueprintUiTech' },
  { index: '02', title: 'blueprintNodeSystem', tech: 'blueprintSystemTech' },
  { index: '03', title: 'blueprintNodeDelivery', tech: 'blueprintDeliveryTech' },
] as const

export function HeroBlueprint({ className }: { className?: string }) {
  const { t } = useTranslation('home')

  return (
    <div
      role="group"
      className={cn('tick-frame relative border border-line bg-surface', className)}
      aria-label={t('blueprintTitle')}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line bg-paper-deep px-3.5 py-2.5">
        <p className="min-w-0 font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted">
          {t('blueprintsMeta')}
        </p>
        <span
          dir="ltr"
          className="hidden min-w-0 truncate font-mono text-[9px] uppercase tracking-[0.16em] text-accent sm:inline"
        >
          {t('blueprintPath')}
        </span>
      </div>

      <div className="paper-grid relative px-4 py-4 sm:px-5 sm:py-5">
        <div className="grid gap-3 sm:grid-cols-3">
          {NODES.map((node, index) => (
            <div
              key={node.index}
              className="relative border border-line bg-surface px-3 py-2.5 transition-colors duration-200 hover:border-line-strong"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold tracking-[0.1em] text-accent">
                  {node.index}
                </span>
                {index < NODES.length - 1 ? (
                  <ArrowRight
                    aria-hidden
                    className="flip-rtl hidden size-3 text-line-strong sm:block"
                    strokeWidth={2}
                  />
                ) : null}
              </div>
              <p className="mt-2 font-display text-[0.95rem] font-semibold leading-tight text-ink">
                {t(node.title)}
              </p>
              <p
                dir="ltr"
                className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.08em] text-muted"
              >
                {t(node.tech)}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-4 flex items-start gap-2 border-t border-line pt-3 font-mono text-[9.5px] leading-relaxed text-muted">
          <span aria-hidden className="mt-1.5 h-1 w-1 shrink-0 bg-accent" />
          <span>{t('blueprintCaption')}</span>
        </p>
      </div>
    </div>
  )
}
