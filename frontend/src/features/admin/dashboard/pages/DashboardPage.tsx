import '@/features/admin/adminI18n'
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
import { useTranslation } from 'react-i18next'
import { usePageMeta } from '@/lib/seo'
import { useLocale } from '@/i18n/LocaleProvider'
import { cn } from '@/lib/cn'
import { AdminErrorPanel } from '@/features/admin/ui/AdminStates'
import { AdminPageHeading } from '@/features/admin/ui/AdminPageHeading'
import { formatDateTime } from '@/features/admin/utils/format'
import { StatusDistribution } from '../components/StatusDistribution'
import { StatCard } from '../components/StatCard'
import { RecentMessages } from '../components/RecentMessages'
import { useDashboard } from '../hooks/useDashboard'

function DashboardSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-4">
      <span className="sr-only">{label}</span>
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
  const { t } = useTranslation('admin')
  const { formatNumber } = useLocale()
  usePageMeta({
    title: t('dashboard.metaTitle'),
    description: t('dashboard.metaDescription'),
    path: '/admin/dashboard',
    noindex: true,
    hasTranslation: false,
  })

  const { data, loading, refreshing, error, refresh } = useDashboard()

  return (
    <div className="space-y-6">
      <AdminPageHeading
        title={t('dashboard.heading')}
        description={t('dashboard.description')}
        actions={
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={refreshing || loading}
            className="inline-flex items-center gap-2 rounded-[var(--radius)] border border-line bg-surface px-3.5 py-2 text-sm font-semibold text-ink transition-colors hover:border-ink disabled:opacity-60"
          >
            <RefreshCw aria-hidden className={cn('size-4', refreshing && 'animate-spin')} />
            {t('common.refresh')}
          </button>
        }
      />

      {loading ? <DashboardSkeleton label={t('dashboard.loading')} /> : null}

      {!loading && error ? (
        <AdminErrorPanel
          title={t('dashboard.unavailable')}
          message={error}
          onRetry={() => void refresh()}
        />
      ) : null}

      {!loading && !error && data ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label={t('dashboard.totalInquiries')}
              value={data.counts.total}
              hint={t('dashboard.totalInquiriesHint')}
              icon={Inbox}
            />
            <StatCard
              label={t('dashboard.new')}
              value={data.counts.new}
              hint={t('dashboard.newHint')}
              icon={Mail}
            />
            <StatCard
              label={t('dashboard.read')}
              value={data.counts.read}
              hint={t('dashboard.readHint')}
              icon={MailOpen}
            />
            <StatCard
              label={t('dashboard.archived')}
              value={data.counts.archived}
              hint={t('dashboard.archivedHint')}
              icon={Archive}
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-1 rounded-xl border border-line bg-surface px-5 py-3 text-sm">
            <span className="text-muted">{t('dashboard.latestInquiry')}</span>
            <span className="font-semibold text-ink">
              {data.latestInquiryAt
                ? formatDateTime(data.latestInquiryAt)
                : t('dashboard.noInquiries')}
            </span>
          </div>

          {data.posts ? (
            <section aria-labelledby="dashboard-articles" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="dashboard-articles"
                  className="font-display text-xl font-semibold tracking-[-0.02em] text-ink"
                >
                  {t('dashboard.articles')}
                </h2>
                <Link
                  to="/admin/posts"
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-accent transition-colors hover:text-ink"
                >
                  {t('common.manageArticles')}
                  <ArrowRight aria-hidden className="size-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label={t('dashboard.totalArticles')}
                  value={data.posts.counts.total}
                  hint={t('dashboard.totalArticlesHint')}
                  icon={BookOpen}
                />
                <StatCard
                  label={t('dashboard.published')}
                  value={data.posts.counts.published}
                  hint={t('dashboard.publishedHint')}
                  icon={Send}
                />
                <StatCard
                  label={t('dashboard.drafts')}
                  value={data.posts.counts.draft}
                  hint={t('dashboard.draftsHint')}
                  icon={Pencil}
                />
                <StatCard
                  label={t('dashboard.archived')}
                  value={data.posts.counts.archived}
                  hint={t('dashboard.archivedHintArticles')}
                  icon={Archive}
                />
              </div>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.4fr]">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-1 rounded-xl border border-line bg-surface px-5 py-3 text-sm">
                  <span className="text-muted">{t('dashboard.latestPublished')}</span>
                  <span className="font-semibold text-ink">
                    {data.posts.latestPublishedAt
                      ? formatDateTime(data.posts.latestPublishedAt)
                      : t('dashboard.nothingPublished')}
                  </span>
                </div>
                <section className="rounded-xl border border-line bg-surface">
                  <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                    <h3 className="font-display text-lg font-semibold text-ink">
                      {t('dashboard.recentArticleUpdates')}
                    </h3>
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                      {t('common.shown', { count: data.posts.recentUpdates.length })}
                    </span>
                  </header>
                  {data.posts.recentUpdates.length === 0 ? (
                    <p className="px-5 py-6 text-sm text-muted">{t('dashboard.noArticles')}</p>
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
                  {t('dashboard.portfolioContent')}
                </h2>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                  {t('dashboard.liveCounts')}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label={t('dashboard.projects')}
                  value={data.content.projects.total}
                  hint={t('dashboard.projectsHint', {
                    published: formatNumber(data.content.projects.published),
                    draft: formatNumber(data.content.projects.draft),
                  })}
                  icon={FolderKanban}
                />
                <StatCard
                  label={t('dashboard.activeServices')}
                  value={data.content.services.active}
                  hint={t('dashboard.servicesHint', {
                    total: formatNumber(data.content.services.total),
                  })}
                  icon={Layers}
                />
                <StatCard
                  label={t('dashboard.skills')}
                  value={data.content.skills.total}
                  hint={t('dashboard.skillsHint', {
                    active: formatNumber(data.content.skills.active),
                  })}
                  icon={Award}
                />
                <StatCard
                  label={t('dashboard.experience')}
                  value={data.content.experiences.total}
                  hint={t('dashboard.experienceHint', {
                    published: formatNumber(data.content.experiences.published),
                  })}
                  icon={Briefcase}
                />
              </div>
              <section className="rounded-xl border border-line bg-surface">
                <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                  <h3 className="font-display text-lg font-semibold text-ink">
                    {t('dashboard.latestContentUpdates')}
                  </h3>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                    {t('common.shown', { count: data.content.latestUpdates.length })}
                  </span>
                </header>
                {data.content.latestUpdates.length === 0 ? (
                  <p className="px-5 py-6 text-sm text-muted">
                    {t('dashboard.noPortfolioContent')}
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
                <h2 className="font-display text-lg font-semibold text-ink">
                  {t('dashboard.statusBreakdown')}
                </h2>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                  {t('common.total', { value: formatNumber(data.counts.total) })}
                </span>
              </header>
              <StatusDistribution entries={data.statusDistribution} total={data.counts.total} />
            </section>

            <section className="rounded-xl border border-line bg-surface">
              <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                <h2 className="font-display text-lg font-semibold text-ink">
                  {t('dashboard.recentInquiries')}
                </h2>
                <Link
                  to="/admin/messages"
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-accent transition-colors hover:text-ink"
                >
                  {t('common.viewAll')}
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
