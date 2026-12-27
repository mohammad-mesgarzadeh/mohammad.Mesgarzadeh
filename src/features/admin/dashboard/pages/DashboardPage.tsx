import { Link } from 'react-router'
import {
  Archive,
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  FileText,
  FolderKanban,
  Inbox,
  Layers,
  Mail,
  MailOpen,
  Pencil,
  RefreshCw,
  Send,
} from 'lucide-react'
import { usePageMeta } from '@/lib/seo'
import { cn } from '@/lib/cn'
import { AdminErrorPanel } from '@/features/admin/ui/AdminStates'
import { AdminPageHeading } from '@/features/admin/ui/AdminPageHeading'
import { formatDateTime } from '@/features/admin/utils/format'
import { StatusDistribution } from '../components/StatusDistribution'
import { StatCard } from '../components/StatCard'
import { RecentMessages } from '../components/RecentMessages'
import { useDashboard } from '../hooks/useDashboard'

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-4">
      <span className="sr-only">Loading dashboard statistics…</span>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-[132px] animate-pulse rounded-xl border border-line bg-surface"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.4fr]">
        <div className="h-72 animate-pulse rounded-xl border border-line bg-surface" />
        <div className="h-72 animate-pulse rounded-xl border border-line bg-surface" />
      </div>
    </div>
  )
}

export function DashboardPage() {
  usePageMeta({
    title: 'Admin dashboard',
    description: 'Overview of contact inquiries stored in the portfolio database.',
    path: '/admin/dashboard',
    noindex: true,
  })

  const { data, loading, refreshing, error, refresh } = useDashboard()

  return (
    <div className="space-y-6">
      <AdminPageHeading
        title="Overview"
        description="Live counts and recent activity from contact inquiries stored in MySQL."
        actions={
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={refreshing || loading}
            className="inline-flex items-center gap-2 rounded-[var(--radius)] border border-line bg-surface px-3.5 py-2 text-sm font-semibold text-ink transition-colors hover:border-ink disabled:opacity-60"
          >
            <RefreshCw aria-hidden className={cn('size-4', refreshing && 'animate-spin')} />
            Refresh
          </button>
        }
      />

      {loading ? <DashboardSkeleton /> : null}

      {!loading && error ? (
        <AdminErrorPanel
          title="Dashboard unavailable"
          message={error}
          onRetry={() => void refresh()}
        />
      ) : null}

      {!loading && !error && data ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total inquiries"
              value={data.counts.total}
              hint="All stored contact requests"
              icon={Inbox}
            />
            <StatCard label="New" value={data.counts.new} hint="Waiting for review" icon={Mail} />
            <StatCard
              label="Read"
              value={data.counts.read}
              hint="Opened and in progress"
              icon={MailOpen}
            />
            <StatCard
              label="Archived"
              value={data.counts.archived}
              hint="Filed away, still retained"
              icon={Archive}
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-1 rounded-xl border border-line bg-surface px-5 py-3 text-sm">
            <span className="text-muted">Latest inquiry</span>
            <span className="font-semibold text-ink">
              {data.latestInquiryAt ? formatDateTime(data.latestInquiryAt) : 'No inquiries yet'}
            </span>
          </div>

          {data.posts ? (
            <section aria-labelledby="dashboard-articles" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="dashboard-articles"
                  className="font-display text-xl font-semibold tracking-[-0.02em] text-ink"
                >
                  Articles
                </h2>
                <Link
                  to="/admin/posts"
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-accent transition-colors hover:text-ink"
                >
                  Manage articles
                  <ArrowRight aria-hidden className="size-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="Total articles"
                  value={data.posts.counts.total}
                  hint="Drafts, published, and archived"
                  icon={BookOpen}
                />
                <StatCard
                  label="Published"
                  value={data.posts.counts.published}
                  hint="Visible on the public blog"
                  icon={Send}
                />
                <StatCard
                  label="Drafts"
                  value={data.posts.counts.draft}
                  hint="Work still in progress"
                  icon={Pencil}
                />
                <StatCard
                  label="Archived"
                  value={data.posts.counts.archived}
                  hint="Retained but hidden"
                  icon={Archive}
                />
              </div>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.4fr]">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-1 rounded-xl border border-line bg-surface px-5 py-3 text-sm">
                  <span className="text-muted">Latest published</span>
                  <span className="font-semibold text-ink">
                    {data.posts.latestPublishedAt
                      ? formatDateTime(data.posts.latestPublishedAt)
                      : 'Nothing published yet'}
                  </span>
                </div>
                <section className="rounded-xl border border-line bg-surface">
                  <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                    <h3 className="font-display text-lg font-semibold text-ink">
                      Recent article updates
                    </h3>
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                      {data.posts.recentUpdates.length} shown
                    </span>
                  </header>
                  {data.posts.recentUpdates.length === 0 ? (
                    <p className="px-5 py-6 text-sm text-muted">
                      No articles yet. Create the first article from the Articles page.
                    </p>
                  ) : (
                    <ul className="divide-y divide-line">
                      {data.posts.recentUpdates.map((post) => (
                        <li key={post.id}>
                          <Link
                            to={`/admin/posts/${post.id}/edit`}
                            className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-paper-deep/40"
                          >
                            <FileText aria-hidden className="size-4 shrink-0 text-muted" />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold text-ink">
                                {post.title}
                              </span>
                              <span className="mt-0.5 block truncate font-mono text-[11px] text-muted">
                                /{post.slug}
                              </span>
                            </span>
                            <span className="hidden font-mono text-[10px] uppercase tracking-[0.12em] text-muted sm:block">
                              {post.status}
                            </span>
                            <time className="hidden font-mono text-[10px] text-muted md:block">
                              {formatDateTime(post.updatedAt)}
                            </time>
                            <ArrowRight aria-hidden className="size-4 shrink-0 text-muted" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </section>
          ) : null}

          {data.content ? (
            <section aria-labelledby="dashboard-portfolio" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="dashboard-portfolio"
                  className="font-display text-xl font-semibold tracking-[-0.02em] text-ink"
                >
                  Portfolio content
                </h2>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                  Live database counts
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="Projects"
                  value={data.content.projects.total}
                  hint={`${data.content.projects.published} published · ${data.content.projects.draft} drafts`}
                  icon={FolderKanban}
                />
                <StatCard
                  label="Active services"
                  value={data.content.services.active}
                  hint={`${data.content.services.total} total services`}
                  icon={Layers}
                />
                <StatCard
                  label="Skills"
                  value={data.content.skills.total}
                  hint={`${data.content.skills.active} active`}
                  icon={Award}
                />
                <StatCard
                  label="Experience"
                  value={data.content.experiences.total}
                  hint={`${data.content.experiences.published} published entries`}
                  icon={Briefcase}
                />
              </div>
              <section className="rounded-xl border border-line bg-surface">
                <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                  <h3 className="font-display text-lg font-semibold text-ink">
                    Latest content updates
                  </h3>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                    {data.content.latestUpdates.length} shown
                  </span>
                </header>
                {data.content.latestUpdates.length === 0 ? (
                  <p className="px-5 py-6 text-sm text-muted">
                    No portfolio content has been created yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-line">
                    {data.content.latestUpdates.map((update) => {
                      const href =
                        update.type === 'project'
                          ? `/admin/projects/${update.id}/edit`
                          : update.type === 'service'
                            ? `/admin/services/${encodeURIComponent(String(update.id))}/edit`
                            : update.type === 'skill'
                              ? `/admin/skills/${update.id}/edit`
                              : `/admin/experience/${update.id}/edit`
                      return (
                        <li key={`${update.type}-${update.id}`}>
                          <Link
                            to={href}
                            className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-paper-deep/40"
                          >
                            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-accent">
                              {update.type}
                            </span>
                            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
                              {update.title}
                            </span>
                            <span className="hidden font-mono text-[10px] uppercase tracking-[0.12em] text-muted sm:block">
                              {update.status}
                            </span>
                            <time className="hidden font-mono text-[10px] text-muted md:block">
                              {formatDateTime(update.updatedAt)}
                            </time>
                            <ArrowRight aria-hidden className="size-4 shrink-0 text-muted" />
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </section>
            </section>
          ) : null}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.4fr]">
            <section className="rounded-xl border border-line bg-surface">
              <header className="flex items-center justify-between border-b border-line px-5 py-4">
                <h2 className="font-display text-lg font-semibold text-ink">Status breakdown</h2>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                  {data.counts.total} total
                </span>
              </header>
              <StatusDistribution entries={data.statusDistribution} total={data.counts.total} />
            </section>

            <section className="rounded-xl border border-line bg-surface">
              <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                <h2 className="font-display text-lg font-semibold text-ink">Recent inquiries</h2>
                <Link
                  to="/admin/messages"
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-accent transition-colors hover:text-ink"
                >
                  View all
                  <ArrowRight aria-hidden className="size-3.5" />
                </Link>
              </header>
              <RecentMessages messages={data.recentMessages} />
            </section>
          </div>
        </>
      ) : null}
    </div>
  )
}
