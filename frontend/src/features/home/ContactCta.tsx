import { ArrowRight, Mail } from 'lucide-react'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { Magnetic } from '@/components/motion/Magnetic'
import { useTranslation } from 'react-i18next'
import { siteConfig } from '@/data/site'
import { useLocale } from '@/i18n/LocaleProvider'

export function ContactCta() {
  const { t } = useTranslation(['home', 'common', 'navigation'])
  const { to } = useLocale()
  return (
    <section
      aria-labelledby="contact-heading"
      className="defer-render relative overflow-hidden border-b border-line bg-accent text-accent-ink"
    >
      <div aria-hidden className="paper-grid absolute inset-0 opacity-10 mix-blend-overlay" />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-10 end-4 select-none font-display text-[12rem] font-semibold leading-none tracking-[-0.06em] text-accent-ink/[0.08] sm:text-[18rem]"
      >
        05
      </span>
      <span
        aria-hidden
        className="pointer-events-none absolute start-5 top-6 h-5 w-5 border-s-2 border-t-2 border-accent-ink/50"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute bottom-6 end-5 h-5 w-5 border-b-2 border-e-2 border-accent-ink/50"
      />

      <Container className="relative py-20 sm:py-24 lg:py-28">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="flex items-center gap-3 font-mono text-[10.5px] font-semibold uppercase tracking-[0.22em] text-accent-ink/80">
              <span className="inline-flex h-6 min-w-6 items-center justify-center border border-accent-ink/45 px-1.5 text-[10px]">
                05
              </span>
              <span>{t('home:contactIndex')}</span>
              <span aria-hidden className="h-px w-10 bg-current opacity-60" />
            </p>
            <h2
              id="contact-heading"
              className="mt-5 max-w-4xl font-display text-[clamp(2.7rem,7vw,5.6rem)] font-semibold leading-[0.9] tracking-[-0.04em]"
            >
              {t('home:contactTitle')}
            </h2>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-accent-ink/85 sm:text-lg">
              {t('home:contactLead')}
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:col-span-4 lg:flex-col lg:items-end">
            <Magnetic className="w-full sm:w-auto lg:w-full lg:justify-end">
              <ButtonLink to={to('/contact')} variant="night" size="lg" icon={ArrowRight}>
                {t('navigation:startProject')}
              </ButtonLink>
            </Magnetic>
            <Magnetic className="w-full sm:w-auto lg:w-full lg:justify-end">
              <ButtonLink
                href={`mailto:${siteConfig.email}`}
                variant="outlineAccent"
                size="lg"
                icon={Mail}
                iconPosition="left"
              >
                {t('common:emailMe')}
              </ButtonLink>
            </Magnetic>
          </div>
        </div>
      </Container>
    </section>
  )
}
