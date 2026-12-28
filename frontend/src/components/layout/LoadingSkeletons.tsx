import { useTranslation } from 'react-i18next'
import { Container } from '@/components/ui/Container'
import { cn } from '@/lib/classNames'

function Bar({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-pulse bg-paper-deep', className)} />
}

function Card({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('animate-pulse border border-line bg-surface', className)} />
  )
}

export function PageSkeleton({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation('common')
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-[68vh] bg-paper text-ink motion-safe:animate-[page-enter_0.42s_var(--ease-out-expo)_both]"
    >
      <span className="sr-only">{t('loadingPage')}</span>
      <div aria-hidden className="relative overflow-hidden border-b border-line bg-paper">
        <div className="paper-grid pointer-events-none absolute inset-0 opacity-60" />
        <Container className="relative pb-12 pt-12 sm:pb-16 sm:pt-16 lg:pb-20 lg:pt-20">
          <div aria-hidden className="flex items-center gap-3">
            <span className="h-7 w-16 animate-pulse border border-accent/25 bg-accent-soft" />
            <span className="h-px w-12 bg-accent/35" />
            <Bar className="h-3 w-28" />
          </div>
          <Bar className="mt-7 h-12 w-[60%] max-w-2xl sm:h-16" />
          <Bar className="mt-3 h-12 w-[42%] max-w-xl sm:h-16" />
          <div aria-hidden className="mt-8 flex max-w-2xl gap-4 border-s-2 border-accent/35 ps-5">
            <div className="w-full space-y-2.5">
              <Bar className="h-3.5 w-full" />
              <Bar className="h-3.5 w-4/5" />
            </div>
          </div>
        </Container>
      </div>
      {compact ? null : (
        <Container className="py-12 sm:py-16">
          <div aria-hidden className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Card className="h-56" />
            <Card className="h-56" />
            <Card className="h-56 md:col-span-2 lg:col-span-1" />
          </div>
          <div aria-hidden className="mt-10 space-y-4 border-t border-line pt-8">
            <Bar className="h-3.5 w-2/3" />
            <Bar className="h-3.5 w-1/2" />
            <Bar className="h-3.5 w-3/5" />
          </div>
        </Container>
      )}
    </div>
  )
}

export function AdminPageSkeleton() {
  const { t } = useTranslation('common')
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">{t('loadingAdmin')}</span>
      <div aria-hidden className="border-b-2 border-ink/20 pb-5">
        <div className="mb-4 flex items-center gap-1.5">
          <span className="h-1 w-6 animate-pulse bg-accent/50" />
          <span className="h-1 w-1.5 animate-pulse bg-accent/30" />
          <span className="h-1 w-1 animate-pulse bg-accent/20" />
        </div>
        <Bar className="h-10 w-56 max-w-[60%]" />
        <Bar className="mt-3 h-3.5 w-80 max-w-[80%]" />
      </div>
      <div aria-hidden className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="h-[132px]" />
        <Card className="h-[132px]" />
        <Card className="h-[132px]" />
        <Card className="h-[132px]" />
      </div>
      <div aria-hidden className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.4fr]">
        <div className="border border-line bg-surface">
          <div className="border-b border-line bg-paper-deep/50 px-5 py-4">
            <Bar className="h-4 w-36" />
          </div>
          <div className="space-y-4 p-5">
            <Bar className="h-3.5 w-full" />
            <Bar className="h-3.5 w-4/5" />
            <Bar className="h-3.5 w-3/5" />
            <Bar className="h-3.5 w-2/3" />
          </div>
        </div>
        <div className="border border-line bg-surface">
          <div className="border-b border-line bg-paper-deep/50 px-5 py-4">
            <Bar className="h-4 w-40" />
          </div>
          <div className="divide-y divide-line">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="flex items-center gap-4 px-5 py-4">
                <Bar className="h-3 w-20" />
                <Bar className="h-3.5 flex-1" />
                <Bar className="hidden h-3 w-24 sm:block" />
                <Bar className="h-3 w-14" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export function AdminShellSkeleton() {
  const { t } = useTranslation('common')
  return (
    <div
      role="status"
      aria-live="polite"
      className="admin-shell flex min-h-screen bg-paper text-ink"
    >
      <span className="sr-only">{t('loadingAdmin')}</span>
      <aside
        aria-hidden
        className="relative hidden w-[272px] shrink-0 overflow-hidden bg-night px-4 py-5 text-cream lg:block"
      >
        <div className="blueprint-grid pointer-events-none absolute inset-0 opacity-50" />
        <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-accent-bright/70" />
        <div className="relative flex items-center gap-3 border-b border-cream/10 px-1 pb-4">
          <span className="size-9 animate-pulse border border-accent-bright/40 bg-cream/10" />
          <div className="space-y-2">
            <span className="block h-4 w-28 animate-pulse bg-cream/10" />
            <span className="block h-2.5 w-20 animate-pulse bg-cream/[0.07]" />
          </div>
        </div>
        <div className="relative mt-7 space-y-5">
          {Array.from({ length: 3 }).map((_, group) => (
            <div key={group} className="space-y-2">
              <span className="block h-2.5 w-16 animate-pulse bg-cream/10" />
              {Array.from({ length: group === 0 ? 4 : 3 }).map((__, item) => (
                <span
                  key={item}
                  className="block h-8 w-full animate-pulse border border-cream/5 bg-cream/[0.05]"
                />
              ))}
            </div>
          ))}
        </div>
      </aside>
      <div className="relative flex min-w-0 flex-1 flex-col">
        <div className="flex h-16 items-center justify-between border-b border-line bg-paper/90 px-4 sm:px-6 lg:px-8">
          <Bar className="h-4 w-40" />
          <div className="flex items-center gap-2">
            <Bar className="h-8 w-24" />
            <Bar className="h-9 w-9" />
          </div>
        </div>
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          <div className="mx-auto w-full max-w-[1400px]">
            <AdminPageSkeleton />
          </div>
        </main>
      </div>
    </div>
  )
}

export function AdminLoginSkeleton() {
  const { t } = useTranslation('common')
  return (
    <div
      role="status"
      aria-live="polite"
      className="admin-shell grid min-h-screen bg-paper text-ink lg:grid-cols-[1.05fr_1fr]"
    >
      <span className="sr-only">{t('loadingAdmin')}</span>
      <div
        aria-hidden
        className="relative hidden flex-col justify-between overflow-hidden bg-deep px-12 py-12 lg:flex"
      >
        <div className="blueprint-grid pointer-events-none absolute inset-0 opacity-60" />
        <div aria-hidden className="absolute inset-x-0 top-0 h-1 bg-accent-bright/60" />
        <div className="relative flex items-center gap-3">
          <span className="size-10 animate-pulse border border-cream/15 bg-cream/10" />
          <div className="space-y-2">
            <span className="block h-4 w-32 animate-pulse bg-cream/10" />
            <span className="block h-2.5 w-24 animate-pulse bg-cream/[0.07]" />
          </div>
        </div>
        <div className="relative max-w-md space-y-4">
          <span className="block h-3 w-28 animate-pulse bg-accent-bright/30" />
          <span className="block h-14 w-full animate-pulse bg-cream/10" />
          <span className="block h-14 w-4/5 animate-pulse bg-cream/10" />
          <span className="block h-14 w-3/5 animate-pulse bg-cream/10" />
          <span className="mt-6 block h-3.5 w-2/3 animate-pulse bg-cream/[0.08]" />
        </div>
        <div className="relative h-16 animate-pulse border border-cream/10 bg-cream/[0.04]" />
      </div>
      <div className="relative flex items-center justify-center px-5 py-12 sm:px-8">
        <div aria-hidden className="absolute end-4 top-4 flex gap-2">
          <span className="h-8 w-24 animate-pulse border border-line bg-surface" />
          <span className="h-9 w-9 animate-pulse border border-line bg-surface" />
        </div>
        <div className="w-full max-w-md space-y-5">
          <Bar className="h-3.5 w-28" />
          <Bar className="h-10 w-40" />
          <Bar className="h-3.5 w-72" />
          <div className="space-y-2 pt-3">
            <Bar className="h-3.5 w-24" />
            <div className="h-11 animate-pulse border border-line bg-surface" />
          </div>
          <div className="space-y-2">
            <Bar className="h-3.5 w-20" />
            <div className="h-11 animate-pulse border border-line bg-surface" />
          </div>
          <div className="h-11 animate-pulse border border-ink bg-ink/90 shadow-[3px_3px_0_0_var(--accent)]" />
          <Bar className="h-3 w-64" />
        </div>
      </div>
    </div>
  )
}
