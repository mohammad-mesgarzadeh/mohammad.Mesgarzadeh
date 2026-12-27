import { useTranslation } from 'react-i18next'
import type { ArticleHeading } from '../headings'

export function TableOfContents({ headings }: { headings: ArticleHeading[] }) {
  const { t } = useTranslation('blog')
  if (headings.length === 0) {
    return null
  }
  return (
    <nav aria-label={t('tocLabel')} className="border border-line bg-surface p-5">
      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
        {t('inThisArticle')}
      </p>
      <ul className="mt-3 space-y-2 text-sm">
        {headings.map((heading) => (
          <li key={heading.id} style={{ paddingInlineStart: `${(heading.level - 1) * 0.85}rem` }}>
            <a
              href={`#${heading.id}`}
              className="block text-ink-soft transition-colors hover:text-accent"
            >
              {heading.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
