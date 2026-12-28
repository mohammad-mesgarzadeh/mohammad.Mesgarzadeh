import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { ArrowRight, RefreshCw, Search, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { PageHeader } from '@/components/ui/PageHeader'
import { Reveal } from '@/components/ui/Reveal'
import { usePageMeta } from '@/lib/seo'
import { useLocale } from '@/i18n/LocaleProvider'
import { cn } from '@/lib/classNames'
import { BlogCard } from './components/BlogCard'
import * as blogContentSource from './contentSource'
import type { BlogCategory, BlogPostsPage, BlogTag } from './types'

const PER_PAGE = 9

function BlogSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-live="polite" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <span className="sr-only">{label}</span>
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="h-80 animate-pulse border border-line bg-surface" />
      ))}
    </div>
  )
}

export function BlogPage() {
  const { t } = useTranslation(['blog', 'common'])
  const { to, locale, formatNumber } = useLocale()
  const SORT_OPTIONS: { value: string; label: string }[] = [
    { value: 'latest', label: t('newest') },
    { value: 'oldest', label: t('oldest') },
    { value: 'updated', label: t('recentlyUpdated') },
  ]
  usePageMeta({
    title: t('metaTitle'),
    description: t('metaDescription'),
    path: to('/blog'),
  })

  const [searchParams, setSearchParams] = useSearchParams()

  const rawPage = Number.parseInt(searchParams.get('page') ?? '1', 10)
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1
  const q = searchParams.get('q')?.trim() ?? ''
  const category = searchParams.get('category')?.trim() ?? ''
  const tag = searchParams.get('tag')?.trim() ?? ''
  const sortParam = searchParams.get('sort') ?? 'latest'
  const sort = SORT_OPTIONS.some((option) => option.value === sortParam) ? sortParam : 'latest'

  const [searchDraft, setSearchDraft] = useState(q)
  useEffect(() => {
    setSearchDraft(q)
  }, [q])

  const [initial] = useState<{
    posts: BlogPostsPage | null
    categories: BlogCategory[] | null
    tags: BlogTag[] | null
  }>(() => {
    const getInitialPosts = blogContentSource.getInitialBlogPosts
    const getInitialCategories = blogContentSource.getInitialBlogCategories
    const getInitialTags = blogContentSource.getInitialBlogTags
    return {
      posts:
        typeof getInitialPosts === 'function'
          ? getInitialPosts(
              {
                page,
                perPage: PER_PAGE,
                search: q !== '' ? q : undefined,
                category: category !== '' ? category : undefined,
                tag: tag !== '' ? tag : undefined,
                sort: sort as 'latest' | 'oldest' | 'updated',
              },
              blogContentSource.getBlogPosts,
              locale,
            )
          : null,
      categories:
        typeof getInitialCategories === 'function'
          ? getInitialCategories(blogContentSource.getBlogCategories, locale)
          : null,
      tags:
        typeof getInitialTags === 'function'
          ? getInitialTags(blogContentSource.getBlogTags, locale)
          : null,
    }
  })
  const queryKey = `${locale}|${page}|${q}|${category}|${tag}|${sort}`

  const [data, setData] = useState<BlogPostsPage | null>(initial.posts)
  const [loading, setLoading] = useState(initial.posts === null)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [categories, setCategories] = useState<BlogCategory[]>(() => initial.categories ?? [])
  const [tags, setTags] = useState<BlogTag[]>(() => initial.tags ?? [])
  const requestSeq = useRef(0)
  const activeController = useRef<AbortController | null>(null)
  const lastLoadedQuery = useRef<string | null>(initial.posts === null ? null : queryKey)

  const load = useCallback(
    async (mode: 'initial' | 'refresh') => {
      const seq = ++requestSeq.current
      activeController.current?.abort()
      const controller = new AbortController()
      activeController.current = controller
      lastLoadedQuery.current = queryKey
      if (mode === 'initial') {
        setLoading(true)
      } else {
        setRefreshing(true)
      }
      setError(null)
      try {
        const result = await blogContentSource.getBlogPosts({
          page,
          perPage: PER_PAGE,
          search: q !== '' ? q : undefined,
          category: category !== '' ? category : undefined,
          tag: tag !== '' ? tag : undefined,
          sort: sort as 'latest' | 'oldest' | 'updated',
          locale,
        })
        if (seq === requestSeq.current && !controller.signal.aborted) {
          setData(result)
        }
      } catch (caught) {
        if (seq === requestSeq.current && !controller.signal.aborted) {
          setError(caught instanceof Error ? caught.message : t('loadError'))
        }
      } finally {
        if (seq === requestSeq.current && !controller.signal.aborted) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    [page, q, category, tag, sort, queryKey, t, locale],
  )

  useEffect(() => {
    if (lastLoadedQuery.current === queryKey) {
      return
    }
    void load('initial')
  }, [load, queryKey])

  const categoriesLocaleRef = useRef(locale)
  const categoriesController = useRef<AbortController | null>(null)
  useEffect(() => {
    if (
      categoriesLocaleRef.current === locale &&
      initial.categories !== null &&
      initial.tags !== null
    ) {
      return
    }
    let cancelled = false
    categoriesController.current?.abort()
    const controller = new AbortController()
    categoriesController.current = controller
    Promise.all([
      blogContentSource.getBlogCategories(locale, controller.signal),
      blogContentSource.getBlogTags(locale, controller.signal),
    ])
      .then(([categoryList, tagList]) => {
        if (!cancelled && !controller.signal.aborted) {
          categoriesLocaleRef.current = locale
          setCategories(categoryList)
          setTags(tagList)
        }
      })
      .catch(() => {
        if (!cancelled && !controller.signal.aborted) {
          setCategories([])
          setTags([])
        }
      })
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [initial.categories, initial.tags, locale])

  const updateParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === '') {
        next.delete(key)
      } else {
        next.set(key, value)
      }
    }
    setSearchParams(next, { replace: true })
  }

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = searchDraft.trim()
    updateParams({ q: trimmed !== '' ? trimmed : null, page: null })
  }

  const hasFilters = q !== '' || category !== '' || tag !== '' || sort !== 'latest'
  const posts = data?.posts ?? []
  const pagination = data?.pagination
  const showFeaturedHint = page === 1 && !hasFilters && posts.some((post) => post.isFeatured)

  return (
    <>
      <PageHeader
        index="04"
        eyebrow={t('eyebrow')}
        title={
          <>
            {t('titleBefore')}{' '}
            <em className="font-light italic text-accent">{t('titleEmphasis')}</em>
          </>
        }
        description={t('description')}
      />

      <section className="border-b border-line py-14 sm:py-20">
        <Container>
          <div className="tick-frame border border-line bg-surface p-4 sm:p-5">
            <form
              onSubmit={handleSearchSubmit}
              role="search"
              className="flex flex-col gap-3 sm:flex-row"
            >
              <label htmlFor="blog-search" className="sr-only">
                {t('searchLabel')}
              </label>
              <div className="relative flex-1">
                <Search
                  aria-hidden
                  className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                />
                <input
                  id="blog-search"
                  type="search"
                  value={searchDraft}
                  onChange={(event) => setSearchDraft(event.target.value)}
                  placeholder={t('searchPlaceholder')}
                  maxLength={100}
                  className="h-11 w-full rounded-[var(--radius)] border border-line bg-paper ps-9 pe-3 text-sm text-ink placeholder:text-muted focus:border-ink focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-3">
                <label htmlFor="blog-category" className="sr-only">
                  {t('categoryLabel')}
                </label>
                <select
                  id="blog-category"
                  value={category}
                  onChange={(event) =>
                    updateParams({ category: event.target.value || null, page: null })
                  }
                  className="h-11 rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink focus:border-ink focus:outline-none"
                >
                  <option value="">{t('allCategories')}</option>
                  {categories.map((item) => (
                    <option key={item.slug} value={item.slug}>
                      {item.name}
                    </option>
                  ))}
                </select>

                <label htmlFor="blog-tag" className="sr-only">
                  {t('tagLabel')}
                </label>
                <select
                  id="blog-tag"
                  value={tag}
                  onChange={(event) =>
                    updateParams({ tag: event.target.value || null, page: null })
                  }
                  className="h-11 rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink focus:border-ink focus:outline-none"
                >
                  <option value="">{t('allTags')}</option>
                  {tags.map((item) => (
                    <option key={item.slug} value={item.slug}>
                      {item.name}
                    </option>
                  ))}
                </select>

                <label htmlFor="blog-sort" className="sr-only">
                  {t('sortLabel')}
                </label>
                <select
                  id="blog-sort"
                  value={sort}
                  onChange={(event) =>
                    updateParams({
                      sort: event.target.value === 'latest' ? null : event.target.value,
                      page: null,
                    })
                  }
                  className="h-11 rounded-[var(--radius)] border border-line bg-paper px-3 text-sm text-ink focus:border-ink focus:outline-none"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius)] bg-ink px-4 text-sm font-semibold text-paper transition-colors hover:bg-accent hover:text-accent-ink"
                >
                  {t('search')}
                </button>
              </div>
            </form>

            {hasFilters ? (
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted">
                <span>
                  {pagination
                    ? t('found', { total: formatNumber(pagination.total) })
                    : t('filtering')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSearchDraft('')
                    updateParams({ q: null, category: null, tag: null, sort: null, page: null })
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                >
                  <X aria-hidden className="size-3.5" />
                  {t('clearFilters')}
                </button>
              </div>
            ) : null}
          </div>

          {showFeaturedHint ? (
            <p className="mt-5 font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted">
              {t('featuredHint')}
            </p>
          ) : null}

          <div className="mt-8">
            {loading ? <BlogSkeleton label={t('loading')} /> : null}

            {!loading && error ? (
              <div role="alert" className="border border-line bg-surface p-8 text-center">
                <h2 className="font-display text-xl font-semibold text-ink">{t('unavailable')}</h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">{error}</p>
                <button
                  type="button"
                  onClick={() => void load('refresh')}
                  disabled={refreshing}
                  className="mt-5 inline-flex items-center gap-2 rounded-[var(--radius)] border border-line px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-ink disabled:opacity-60"
                >
                  <RefreshCw aria-hidden className={cn('size-4', refreshing && 'animate-spin')} />
                  {t('common:tryAgain')}
                </button>
              </div>
            ) : null}

            {!loading && !error && posts.length === 0 ? (
              <div className="border border-dashed border-line-strong bg-surface p-7 sm:p-12">
                <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-accent">
                  {hasFilters ? t('noMatches') : t('noPublished')}
                </p>
                <h2 className="mt-4 max-w-xl font-display text-3xl font-semibold leading-[1.02] tracking-[-0.025em] text-ink sm:text-4xl">
                  {hasFilters ? t('noMatchesTitle') : t('noPublishedTitle')}
                </h2>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-soft">
                  {hasFilters ? t('noMatchesDesc') : t('noPublishedDesc')}
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  {hasFilters ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchDraft('')
                        updateParams({ q: null, category: null, tag: null, sort: null, page: null })
                      }}
                      className="inline-flex items-center gap-2 rounded-[var(--radius)] border border-ink bg-ink px-5 py-2.5 text-sm font-semibold text-paper transition-colors hover:border-accent hover:bg-accent hover:text-accent-ink"
                    >
                      {t('clearFilters')}
                    </button>
                  ) : null}
                  <ButtonLink to={to('/projects')} icon={ArrowRight}>
                    {t('exploreProjects')}
                  </ButtonLink>
                  <ButtonLink to={to('/contact')} variant="outline">
                    {t('getInTouch')}
                  </ButtonLink>
                </div>
              </div>
            ) : null}

            {!loading && !error && posts.length > 0 ? (
              <>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {posts.map((post, index) => (
                    <Reveal
                      key={post.slug}
                      variant="fade-up"
                      delay={Math.min(index * 0.06, 0.3)}
                      className="h-full"
                    >
                      <BlogCard post={post} />
                    </Reveal>
                  ))}
                </div>

                {pagination && pagination.totalPages > 1 ? (
                  <nav
                    aria-label={t('metaTitle')}
                    className="mt-10 flex items-center justify-between gap-4 border-t border-line pt-6"
                  >
                    <button
                      type="button"
                      onClick={() => updateParams({ page: String(page - 1) })}
                      disabled={!pagination.hasPreviousPage}
                      className="inline-flex items-center gap-2 rounded-[var(--radius)] border border-line px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {t('previous')}
                    </button>
                    <p className="text-sm text-muted">
                      {t('pageOf', {
                        page: formatNumber(pagination.page),
                        total: formatNumber(pagination.totalPages),
                      })}
                    </p>
                    <button
                      type="button"
                      onClick={() => updateParams({ page: String(page + 1) })}
                      disabled={!pagination.hasNextPage}
                      className="inline-flex items-center gap-2 rounded-[var(--radius)] border border-line px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {t('next')}
                    </button>
                  </nav>
                ) : null}
              </>
            ) : null}
          </div>
        </Container>
      </section>
    </>
  )
}
