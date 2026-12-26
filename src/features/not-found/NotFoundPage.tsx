import { ArrowRight, ArrowUpRight, Download, Github, Linkedin, Mail, MapPin } from 'lucide-react'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { usePageMeta } from '@/lib/seo'
import { siteConfig } from '@/data/site'

export function NotFoundPage() {
  usePageMeta({
    title: 'Page not found',
    description: 'The page you are looking for could not be found.',
    path: '/404',
    noindex: true,
  })

  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="paper-grid pointer-events-none absolute inset-0 opacity-50" />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-20 top-10 h-64 w-64 rounded-full bg-accent-bright/15 blur-3xl"
      />
      <div className="relative mx-auto flex min-h-[62vh] w-full max-w-[1240px] flex-col justify-center px-5 py-20 sm:px-8 sm:py-28 lg:px-10">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
          Error 404
        </p>
        <h1 className="mt-5 max-w-3xl font-display text-[clamp(2.8rem,7vw,5.8rem)] font-semibold leading-[0.93] tracking-[-0.04em] text-ink">
          This page is <em className="font-light italic text-accent">out of frame.</em>
        </h1>
        <p className="mt-6 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
          The page you were looking for doesn&apos;t exist or may have moved. Use one of the links
          below to get back on track.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink to="/" size="lg" icon={ArrowRight}>
            Back to home
          </ButtonLink>
          <ButtonLink to="/projects" variant="outline" size="lg">
            View projects
          </ButtonLink>
        </div>

        <div className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-5 text-sm">
          <a
            href={siteConfig.github}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-2 font-semibold text-ink transition-colors hover:text-accent"
          >
            <Github aria-hidden className="size-4" /> GitHub
            <ArrowUpRight aria-hidden className="size-3.5" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
          <a
            href={siteConfig.linkedin}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-2 font-semibold text-ink transition-colors hover:text-accent"
          >
            <Linkedin aria-hidden className="size-4" /> LinkedIn
            <ArrowUpRight aria-hidden className="size-3.5" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
          <a
            href={`mailto:${siteConfig.email}`}
            className="inline-flex items-center gap-2 font-semibold text-ink transition-colors hover:text-accent"
          >
            <Mail aria-hidden className="size-4" /> Email
          </a>
          <a
            href={siteConfig.resume}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-2 font-semibold text-ink transition-colors hover:text-accent"
          >
            <Download aria-hidden className="size-4" /> Resume
            <span className="sr-only">(opens in a new tab)</span>
          </a>
          <span className="inline-flex items-center gap-2 text-muted">
            <MapPin aria-hidden className="size-4" /> {siteConfig.location}
          </span>
        </div>
      </div>
    </section>
  )
}
