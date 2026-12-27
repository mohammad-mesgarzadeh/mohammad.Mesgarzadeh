import type { ArticleHeading } from '../headings'

export function TableOfContents({ headings }: { headings: ArticleHeading[] }) {
  if (headings.length === 0) {
    return null
  }
  return (
    <nav aria-label="Table of contents" className="border border-line bg-surface p-5">
      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
        In this article
      </p>
      <ul className="mt-3 space-y-2 text-sm">
        {headings.map((heading) => (
          <li key={heading.id} style={{ paddingLeft: `${(heading.level - 1) * 0.85}rem` }}>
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
