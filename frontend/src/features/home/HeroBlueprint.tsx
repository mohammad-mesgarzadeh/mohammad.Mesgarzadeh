import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/classNames'

const NODES = [
  { index: '01', title: 'atlasNode1', tech: 'atlasNode1Tech', desc: 'atlasNode1Desc' },
  { index: '02', title: 'atlasNode2', tech: 'atlasNode2Tech', desc: 'atlasNode2Desc' },
  { index: '03', title: 'atlasNode3', tech: 'atlasNode3Tech', desc: 'atlasNode3Desc' },
  { index: '04', title: 'atlasNode4', tech: 'atlasNode4Tech', desc: 'atlasNode4Desc' },
] as const

export function HeroBlueprint({ className }: { className?: string }) {
  const { t } = useTranslation('home')
  const [active, setActive] = useState(0)
  const activeNode = NODES[active] ?? NODES[0]

  return (
    <div
      role="group"
      className={cn('tick-frame relative border border-ink/75 bg-surface', className)}
      aria-label={t('atlasTitle')}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line bg-paper-deep px-4 py-2.5">
        <p className="min-w-0 font-mono text-[9.5px] font-semibold uppercase tracking-[0.18em] text-ink-soft">
          {t('atlasMeta')}
        </p>
        <span
          dir="ltr"
          className="hidden min-w-0 truncate font-mono text-[9px] uppercase tracking-[0.16em] text-accent sm:inline"
        >
          {t('atlasPath')}
        </span>
      </div>

      <div className="paper-grid relative p-4 sm:p-5">
        <div className="space-y-3">
          <div className="relative">
            <ol className="grid gap-2 sm:grid-cols-2">
              {NODES.map((node, index) => {
                const isActive = index === active
                return (
                  <li key={node.index}>
                    <button
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setActive(index)}
                      onMouseEnter={() => setActive(index)}
                      onFocus={() => setActive(index)}
                      className="atlas-node group flex items-center gap-3"
                    >
                      <span
                        aria-hidden
                        className={cn(
                          'relative z-[1] grid size-6 shrink-0 place-items-center border font-mono text-[9px] font-semibold transition-colors',
                          isActive
                            ? 'border-accent bg-accent text-accent-ink'
                            : 'border-line bg-surface text-muted group-hover:border-ink/50',
                        )}
                      >
                        {node.index}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-[0.95rem] font-semibold leading-tight text-ink">
                          {t(node.title)}
                        </span>
                        <span
                          dir="ltr"
                          className="mt-1 block font-mono text-[8px] uppercase leading-tight tracking-[0.05em] text-muted"
                        >
                          {t(node.tech)}
                        </span>
                      </span>
                      <ArrowRight
                        aria-hidden
                        className={cn(
                          'size-3.5 shrink-0 flip-rtl transition-all duration-200',
                          isActive
                            ? 'translate-x-0 text-accent opacity-100'
                            : '-translate-x-1 text-line-strong opacity-0 group-hover:translate-x-0 group-hover:opacity-100',
                        )}
                        strokeWidth={2}
                      />
                    </button>
                  </li>
                )
              })}
            </ol>
          </div>

          <div key={active} className="atlas-panel relative border border-line bg-paper/80 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line pb-2.5">
              <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-muted">
                {t('atlasReadout')} · {activeNode.index} / 04
              </span>
              <span
                dir="ltr"
                className="font-mono text-[8.5px] uppercase tracking-[0.1em] text-accent"
              >
                {t(activeNode.tech)}
              </span>
            </div>
            <p className="mt-3 font-display text-xl font-semibold leading-[1.05] tracking-[-0.02em] text-ink">
              {t(activeNode.title)}
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">{t(activeNode.desc)}</p>
            <p className="mt-3 flex items-start gap-2 border-t border-line pt-3 font-mono text-[8.5px] uppercase leading-relaxed tracking-[0.1em] text-muted">
              <span aria-hidden className="mt-1 h-1 w-1 shrink-0 bg-accent" />
              {t('atlasHint')}
            </p>
          </div>
        </div>

        <p className="mt-4 flex items-start gap-2 border-t border-line pt-3 font-mono text-[9.5px] leading-relaxed text-muted">
          <span aria-hidden className="mt-1.5 h-1 w-1 shrink-0 bg-accent" />
          <span>{t('atlasCaption')}</span>
        </p>
      </div>
    </div>
  )
}
