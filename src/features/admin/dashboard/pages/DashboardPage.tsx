import { Link } from 'react-router'
import { Archive, ArrowRight, Inbox, Mail, MailOpen, RefreshCw } from 'lucide-react'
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
