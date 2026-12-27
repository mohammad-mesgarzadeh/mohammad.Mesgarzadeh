import { ArrowRight, ArrowUpRight, Download, Github, Linkedin, Mail, MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { useLocale } from '@/i18n/LocaleProvider'
import { usePageMeta } from '@/lib/seo'
import { siteConfig } from '@/data/site'

export function NotFoundPage() {
  const { t } = useTranslation(['notFound', 'common'])
  const { to } = useLocale()
  usePageMeta({
    title: t('metaTitle'),
    description: t('metaDescription'),
    path: to('/404'),
    noindex: true,
  })

  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="paper-grid pointer-events-none absolute inset-0 opacity-50" />
      <div
        aria-hidden
        className="pointer-events-none absolute -end-20 top-10 h-64 w-64 rounded-full bg-accent-bright/15 blur-3xl"
      />
      <div className="relative mx-auto flex min-h-[62vh] w-full max-w-[1240px] flex-col justify-center px-5 py-20 sm:px-8 sm:py-28 lg:px-10">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
          {t('eyebrow')}
        </p>
        <h1 className="mt-5 max-w-3xl font-display text-[clamp(2.8rem,7vw,5.8rem)] font-semibold leading-[0.93] tracking-[-0.04em] text-ink">
          {t('titleBefore')} <em className="font-light italic text-accent">{t('titleEmphasis')}</em>
        </h1>
        <p className="mt-6 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
          {t('description')}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink to={to('/')} size="lg" icon={ArrowRight}>
            {t('backHome')}
          </ButtonLink>
          <ButtonLink to={to('/projects')} variant="outline" size="lg">
            {t('browseProjects')}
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
            <ArrowUpRight aria-hidden className="size-3.5 flip-rtl" />
            <span className="sr-only">({t('common:opensInNewTab')})</span>
          </a>
          <a
            href={siteConfig.linkedin}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-2 font-semibold text-ink transition-colors hover:text-accent"
          >
            <Linkedin aria-hidden className="size-4" /> LinkedIn
            <ArrowUpRight aria-hidden className="size-3.5 flip-rtl" />
            <span className="sr-only">({t('common:opensInNewTab')})</span>
          </a>
          <a
            href={`mailto:${siteConfig.email}`}
            className="inline-flex items-center gap-2 font-semibold text-ink transition-colors hover:text-accent"
          >
            <Mail aria-hidden className="size-4" /> {t('common:email')}
          </a>
          <a
            href={siteConfig.resume}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-2 font-semibold text-ink transition-colors hover:text-accent"
          >
            <Download aria-hidden className="size-4" /> {t('common:resume')}
            <span className="sr-only">({t('common:opensInNewTab')})</span>
          </a>
          <span className="inline-flex items-center gap-2 text-muted">
            <MapPin aria-hidden className="size-4" /> {siteConfig.location}
          </span>
        </div>
      </div>
    </section>
  )
}
