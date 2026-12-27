import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, ArrowRight, CalendarDays, Clock, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { absoluteUrl, usePageMeta } from '@/lib/seo'
import { useStructuredData } from '@/lib/structuredData'
import { usePortfolioContent } from '@/features/portfolio/PortfolioContentProvider'
import { useLocale } from '@/i18n/LocaleProvider'
import { cn } from '@/lib/classNames'
import { BlogCard } from './components/BlogCard'
import { ShareLinks } from './components/ShareLinks'
import { TableOfContents } from './components/TableOfContents'
import { StructuredContent } from './content'
import { collectHeadings } from './headings'
import * as blogContentSource from './contentSource'
import { formatBlogDate } from './format'
import type { BlogPostResponse } from './types'

function BlogDetailSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-4 py-6">
      <span className="sr-only">Loading article…</span>
      <div className="h-4 w-28 animate-pulse rounded bg-paper-deep" />
      <div className="h-12 w-3/4 animate-pulse rounded bg-paper-deep" />
      <div className="h-6 w-1/2 animate-pulse rounded bg-paper-deep" />
      <div className="mt-8 h-64 animate-pulse border border-line bg-surface" />
    </div>
  )
}

export function BlogDetailPage() {
  const { slug = '' } = useParams()
  const { t } = useTranslation(['blog', 'common'])
  const { to, locale, formatReadingTime } = useLocale()
  const [initial] = useState<BlogPostResponse | null>(() => {
    const getInitialPost = blogContentSource.getInitialBlogPost
    return typeof getInitialPost === 'function'
      ? getInitialPost(slug, blogContentSource.getBlogPost, locale)
      : null
  })
  const [data, setData] = useState<BlogPostResponse | null>(initial)
  const [loading, setLoading] = useState(initial === null)
  const [error, setError] = useState<string | null>(null)
  const [notFound, setNotFound] = useState(false)
  const requestSeq = useMemo(() => ({ current: 0 }), [])
  const activeController = useRef<AbortController | null>(null)
  const loadedKey = useRef<string | null>(initial ? `${locale}|${slug}` : null)
  const { seo, profile, identity } = usePortfolioContent()
  const origin = seo.canonicalOrigin

  const load = useCallback(async () => {
    const seq = ++requestSeq.current
    activeController.current?.abort()
    const controller = new AbortController()
    activeController.current = controller
    loadedKey.current = `${locale}|${slug}`
    setLoading(true)
    setError(null)
    setNotFound(false)
    try {
      const result = await blogContentSource.getBlogPost(slug, locale, controller.signal)
      if (seq === requestSeq.current && !controller.signal.aborted) {
        setData(result)
      }
    } catch (caught) {
      if (seq === requestSeq.current && !controller.signal.aborted) {
        const message = caught instanceof Error ? caught.message : t('common:loadingPage')
        const code = (caught as { code?: string } | null)?.code
        if (code === 'not_found' || /not found/i.test(message)) {
          setNotFound(true)
          setData(null)
        } else {
          setError(message)
        }
      }
    } finally {
      if (seq === requestSeq.current && !controller.signal.aborted) {
        setLoading(false)
      }
    }
  }, [slug, requestSeq, t, locale])

  useEffect(() => {
    if (loadedKey.current === `${locale}|${slug}`) {
      return
    }
    void load()
  }, [load, slug, locale])

  useEffect(() => {
    return () => {
      activeController.current?.abort()
    }
  }, [])

  const post = data?.post ?? null
  const headings = useMemo(() => collectHeadings(post?.content), [post])
  const cover = blogContentSource.resolveAssetUrl(post?.coverImageUrl)

  const metaTitle = post
    ? post.metaTitle || post.title
    : notFound
      ? t('notFoundMetaTitle')
      : t('metaTitle')
  const metaDescription = post
    ? post.metaDescription || post.excerpt || t('notFoundMetaDescription')
    : t('defaultMetaDescription')

  usePageMeta({
    title: metaTitle,
    description: metaDescription,
    path: to(`/blog/${post?.slug ?? slug}`),
    type: 'article',
    noindex: notFound,
    locale,
  })

  useStructuredData(
    'article-json-ld',
    post
      ? {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: post.title,
          description: metaDescription,
          datePublished: post.publishedAt,
          inLanguage: locale === 'fa' ? 'fa' : 'en',
          dateModified: post.updatedAt,
          image: post.coverImageUrl
            ? /^https?:\/\//i.test(post.coverImageUrl)
              ? post.coverImageUrl
              : absoluteUrl(post.coverImageUrl, origin)
            : undefined,
          author: { '@type': 'Person', name: profile.fullName || 'Mohammad Mesgarzadeh' },
          publisher: { '@type': 'Organization', name: identity.websiteName },
          mainEntityOfPage: absoluteUrl(to(`/blog/${post.slug}`), origin),
        }
      : null,
  )
  useStructuredData(
    'article-breadcrumb-json-ld',
    post
      ? {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: t('common:home'),
              item: absoluteUrl(to('/'), origin),
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: t('metaTitle'),
              item: absoluteUrl(to('/blog'), origin),
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: post.title,
              item: absoluteUrl(to(`/blog/${post.slug}`), origin),
            },
          ],
        }
      : null,
  )

  return (
    <>
      <header className="relative overflow-hidden border-b border-line bg-paper">
        <div aria-hidden className="paper-grid pointer-events-none absolute inset-0 opacity-50" />
        <Container className="relative pb-12 pt-10 sm:pb-16 sm:pt-14">
          <Link
            to={to('/blog')}
            className="inline-flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-muted transition-colors hover:text-accent"
          >
            <ArrowLeft aria-hidden className="size-3.5" strokeWidth={2} />
            {t('allArticles')}
          </Link>

          {loading ? <BlogDetailSkeleton /> : null}

          {!loading && (notFound || (!error && !post)) ? (
            <div className="mt-8 max-w-2xl">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-accent">
                {t('articleNotFound')}
              </p>
              <h1 className="mt-4 font-display text-4xl font-semibold leading-[0.98] tracking-[-0.03em] text-ink sm:text-5xl">
                {t('articleUnavailable')}
              </h1>
              <p className="mt-4 text-base leading-relaxed text-ink-soft">
                {t('articleUnavailableDesc')}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <ButtonLink to={to('/blog')} icon={ArrowRight}>
                  {t('backToBlog')}
                </ButtonLink>
                <ButtonLink to={to('/contact')} variant="outline">
                  {t('common:getInTouch')}
                </ButtonLink>
              </div>
            </div>
          ) : null}

          {!loading && error ? (
            <div role="alert" className="mt-8 max-w-2xl border border-line bg-surface p-6">
              <h1 className="font-display text-2xl font-semibold text-ink">
                {t('articleErrorTitle')}
              </h1>
              <p className="mt-2 text-sm text-ink-soft">{error}</p>
              <button
                type="button"
                onClick={() => void load()}
                className="mt-4 inline-flex items-center gap-2 rounded-[var(--radius)] border border-line px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-ink"
              >
                <RefreshCw aria-hidden className="size-4" />
                {t('common:tryAgain')}
              </button>
            </div>
          ) : null}

          {!loading && !error && post ? (
            <div className="mt-8 max-w-4xl">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em]">
                {post.category ? (
                  <Link
                    to={`${to('/blog')}?category=${post.category.slug}`}
                    className="text-accent hover:underline"
                  >
                    {post.category.name}
                  </Link>
                ) : null}
                {post.isFeatured ? <span className="text-gold">{t('featured')}</span> : null}
              </div>
              <h1 className="mt-4 font-display text-[clamp(2.3rem,5.6vw,4.4rem)] font-semibold leading-[0.96] tracking-[-0.035em] text-ink">
                {post.title}
              </h1>
              {post.excerpt ? (
                <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg">
                  {post.excerpt}
                </p>
              ) : null}
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays aria-hidden className="size-4" />
                  <time dateTime={post.publishedAt ?? undefined}>
                    {formatBlogDate(post.publishedAt, locale) || t('unpublishedDate')}
                  </time>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock aria-hidden className="size-4" />
                  {formatReadingTime(post.readingMinutes)}
                </span>
              </div>
              {cover ? (
                <div className="mt-8 overflow-hidden border border-line bg-surface">
                  <img
                    src={cover}
                    alt={post.title}
                    className="h-auto w-full"
                    loading="eager"
                    decoding="async"
                  />
                </div>
              ) : null}
            </div>
          ) : null}
        </Container>
      </header>

      {!loading && !error && post ? (
        <section className="border-b border-line py-12 sm:py-16">
          <Container>
            <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_240px]">
              <article className="min-w-0">
                <StructuredContent content={post.content} />
                {post.tags.length > 0 ? (
                  <ul className="mt-10 flex flex-wrap gap-2" aria-label={t('articleTags')}>
                    {post.tags.map((tag) => (
                      <li key={tag.slug}>
                        <Link
                          to={`${to('/blog')}?tag=${tag.slug}`}
                          className="inline-flex rounded-full border border-line px-3 py-1 font-mono text-[11px] text-muted transition-colors hover:border-ink hover:text-ink"
                        >
                          #{tag.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <div className="mt-8 border-t border-line pt-6">
                  <ShareLinks slug={post.slug} title={post.title} />
                </div>
              </article>

              <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
                <TableOfContents headings={headings} />
                <div className="border border-line bg-surface p-5">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
                    {t('aboutAuthor')}
                  </p>
                  <p className="mt-2 font-display text-lg font-semibold text-ink">
                    Mohammad Mesgarzadeh
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-soft">{t('authorBio')}</p>
                  <Link
                    to={to('/about')}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                  >
                    {t('common:moreAboutMe')}
                    <ArrowRight aria-hidden className="size-3.5 flip-rtl" />
                  </Link>
                </div>
              </aside>
            </div>

            {data && data.related.length > 0 ? (
              <section
                aria-labelledby="related-articles"
                className="mt-16 border-t border-line pt-10"
              >
                <h2
                  id="related-articles"
                  className="font-display text-3xl font-semibold tracking-[-0.02em] text-ink"
                >
                  {t('relatedArticles')}
                </h2>
                <div className={cn('mt-6 grid gap-6', 'sm:grid-cols-2 lg:grid-cols-3')}>
                  {data.related.map((related) => (
                    <BlogCard key={related.slug} post={related} />
                  ))}
                </div>
              </section>
            ) : null}
          </Container>
        </section>
      ) : null}
    </>
  )
}
