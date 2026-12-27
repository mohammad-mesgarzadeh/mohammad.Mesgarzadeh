import { Link } from 'react-router'
import { ArrowUpRight, Clock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLocale } from '@/i18n/LocaleProvider'
import { resolveAssetUrl } from '../contentSource'
import { formatBlogDate } from '../format'
import type { BlogPostSummary } from '../types'

export function BlogCard({ post }: { post: BlogPostSummary }) {
  const { t } = useTranslation(['blog', 'common'])
  const { locale, to, formatReadingTime } = useLocale()
  const cover = resolveAssetUrl(post.coverImageUrl)
  const published = formatBlogDate(post.publishedAt, locale)

  return (
    <article className="group relative flex h-full flex-col border border-line bg-surface transition-colors hover:border-ink">
      <Link
        to={to(`/blog/${post.slug}`)}
        className="flex h-full flex-col focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {cover ? (
          <div className="aspect-[16/9] overflow-hidden border-b border-line bg-paper-deep">
            <img
              src={cover}
              alt={post.title}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          </div>
        ) : null}
        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em]">
            {post.category ? <span className="text-accent">{post.category.name}</span> : null}
            {post.isFeatured ? <span className="text-gold">{t('featured')}</span> : null}
            {published ? <span className="text-muted">{published}</span> : null}
          </div>
          <h2 className="mt-3 font-display text-2xl font-semibold leading-[1.08] tracking-[-0.02em] text-ink">
            {post.title}
          </h2>
          {post.excerpt ? (
            <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-soft">{post.excerpt}</p>
          ) : (
            <div className="flex-1" />
          )}
          <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Clock aria-hidden className="size-3.5" />
              {formatReadingTime(post.readingMinutes)}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-ink transition-colors group-hover:text-accent">
              {t('readArticle')}
              <ArrowUpRight aria-hidden className="size-3.5 flip-rtl" />
            </span>
          </div>
          {post.tags.length > 0 ? (
            <ul className="mt-4 flex flex-wrap gap-1.5" aria-label={t('tags')}>
              {post.tags.slice(0, 4).map((tag) => (
                <li
                  key={tag.slug}
                  className="rounded-full border border-line px-2 py-0.5 font-mono text-[10px] text-muted"
                >
                  #{tag.name}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Link>
    </article>
  )
}
