import { ArrowRight, ArrowUpRight, Download, Github, Linkedin, Mail, MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Magnetic } from '@/components/motion/Magnetic'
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
      <div aria-hidden className="paper-grid pointer-events-none absolute inset-0 opacity-70" />
      <div className="relative mx-auto flex min-h-[62vh] w-full max-w-[1240px] flex-col justify-center px-5 py-20 sm:px-8 sm:py-28 lg:px-10">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-2 border border-accent/45 bg-accent-soft px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
              <span aria-hidden className="h-1 w-1 bg-accent" />
              {t('eyebrow')}
            </p>
            <h1 className="hero-enter mt-5 max-w-3xl font-display text-[clamp(2.8rem,7.4vw,6.2rem)] font-semibold leading-[0.9] tracking-[-0.045em] text-ink">
              {t('titleBefore')}{' '}
              <em className="font-light italic text-accent">{t('titleEmphasis')}</em>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
              {t('description')}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Magnetic>
                <ButtonLink to={to('/')} size="lg" icon={ArrowRight}>
                  {t('backHome')}
                </ButtonLink>
              </Magnetic>
              <Magnetic>
                <ButtonLink to={to('/projects')} variant="outline" size="lg">
                  {t('browseProjects')}
                </ButtonLink>
              </Magnetic>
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

          <div aria-hidden className="hidden lg:col-span-5 lg:block">
            <div className="tick-frame relative border border-line bg-surface">
              <div className="flex items-center justify-between border-b border-line bg-paper-deep px-4 py-2.5 font-mono text-[9.5px] uppercase tracking-[0.16em] text-muted">
                <span>GET /unknown-route</span>
                <span aria-hidden className="h-1.5 w-1.5 bg-accent" />
              </div>
              <div className="paper-grid relative p-6">
                <p className="font-display text-[9rem] font-semibold leading-none tracking-[-0.06em] text-ink">
                  4<span className="text-accent">0</span>4
                </p>
                <div className="mt-5 space-y-2 border-t border-line pt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                  <p className="flex items-center justify-between gap-4">
                    <span>status</span>
                    <span className="text-accent">not_found</span>
                  </p>
                  <p className="flex items-center justify-between gap-4">
                    <span>route</span>
                    <span className="text-ink">—</span>
                  </p>
                  <p className="flex items-center justify-between gap-4">
                    <span>hint</span>
                    <span className="text-ink">/projects</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
