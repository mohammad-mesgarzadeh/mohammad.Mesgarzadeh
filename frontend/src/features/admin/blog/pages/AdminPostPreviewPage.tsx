import '@/features/admin/adminI18n'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, Pencil } from 'lucide-react'
import { usePageMeta } from '@/lib/seo'
import { AdminErrorPanel, AdminFullScreenLoader } from '@/features/admin/ui/AdminStates'
import { StructuredContent } from '@/features/blog/content'
import { collectHeadings } from '@/features/blog/headings'
import { resolveAssetUrl } from '@/features/blog/contentSource'
import { formatBlogDate } from '@/features/blog/format'
import { TableOfContents } from '@/features/blog/components/TableOfContents'
import { PostStatusBadge } from '../components/PostStatusBadge'
import { getAdminPostPreview } from '../services/postsService'
import type { AdminPost } from '../types'

export function AdminPostPreviewPage() {
  const { id = '' } = useParams()
  const [post, setPost] = useState<AdminPost | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  usePageMeta({
    title: 'Article preview',
    description: 'Preview an article as it will appear on the blog.',
    path: `/admin/posts/${id}/preview`,
    noindex: true,
  })

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await getAdminPostPreview(id)
      setPost(result)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'We could not load this preview.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  const headings = useMemo(() => collectHeadings(post?.content), [post])
  const cover = resolveAssetUrl(post?.coverImageUrl)

  if (loading) {
    return <AdminFullScreenLoader label="Loading preview…" />
  }

  if (error || !post) {
    return (
      <div className="space-y-5">
        <Link
          to="/admin/posts"
          className="inline-flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-muted hover:text-accent"
        >
          <ArrowLeft aria-hidden className="size-3.5" />
          All articles
        </Link>
        <AdminErrorPanel
          title="Preview unavailable"
          message={error ?? 'This article could not be found.'}
          onRetry={() => void load()}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/posts"
          className="inline-flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-muted hover:text-accent"
        >
          <ArrowLeft aria-hidden className="size-3.5" />
          All articles
        </Link>
        <Link
          to={`/admin/posts/${post.id}/edit`}
          className="inline-flex h-10 items-center gap-2 rounded-[var(--radius)] border border-line bg-surface px-4 text-sm font-semibold text-ink hover:border-ink"
        >
          <Pencil aria-hidden className="size-4" />
          Edit article
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
          Admin preview
        </span>
        <PostStatusBadge status={post.status} />
        <span className="text-xs text-muted">
          {post.status === 'published'
            ? 'This article is published and publicly visible.'
            : 'This article is not publicly visible until it is published.'}
        </span>
      </div>

      <article className="border border-line bg-surface">
        <header className="border-b border-line bg-paper p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em]">
            {post.category ? <span className="text-accent">{post.category.name}</span> : null}
            {post.isFeatured ? <span className="text-gold">Featured</span> : null}
            <span className="text-muted">{post.readingMinutes} min read</span>
          </div>
          <h1 className="mt-4 max-w-4xl font-display text-4xl font-semibold leading-[0.98] tracking-[-0.03em] text-ink sm:text-5xl">
            {post.title}
          </h1>
          {post.excerpt ? (
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg">
              {post.excerpt}
            </p>
          ) : null}
          <p className="mt-4 text-sm text-muted">
            {post.publishedAt ? formatBlogDate(post.publishedAt) : 'Not published yet'}
          </p>
          {cover ? (
            <div className="mt-7 overflow-hidden border border-line">
              <img src={cover} alt="" className="h-auto w-full" />
            </div>
          ) : null}
        </header>

        <div className="grid gap-10 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_240px]">
          <div className="min-w-0">
            <StructuredContent content={post.content} />
          </div>
          <aside>
            <TableOfContents headings={headings} />
            {post.tags.length > 0 ? (
              <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Article tags">
                {post.tags.map((tag) => (
                  <li
                    key={tag.id}
                    className="rounded-full border border-line px-2.5 py-0.5 font-mono text-[10px] text-muted"
                  >
                    #{tag.name}
                  </li>
                ))}
              </ul>
            ) : null}
          </aside>
        </div>
      </article>
    </div>
  )
}
