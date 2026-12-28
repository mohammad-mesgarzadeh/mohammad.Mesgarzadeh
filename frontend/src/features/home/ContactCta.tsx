import { ArrowRight, Mail } from 'lucide-react'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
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
      <Container className="relative py-20 sm:py-24 lg:py-28">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-accent-ink/80">
              <span className="inline-flex h-5 min-w-5 items-center justify-center border border-accent-ink/40 px-1.5 text-[10px]">
                05
              </span>
              <span>{t('home:contactIndex')}</span>
              <span aria-hidden className="h-px w-7 bg-current opacity-60" />
            </p>
            <h2
              id="contact-heading"
              className="mt-5 font-display text-[clamp(2.7rem,6.6vw,5.2rem)] font-semibold leading-[0.94] tracking-[-0.035em]"
            >
              {t('home:contactTitle')}
            </h2>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-accent-ink/85 sm:text-lg">
              {t('home:contactLead')}
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:col-span-4 lg:flex-col">
            <ButtonLink to={to('/contact')} variant="night" size="lg" icon={ArrowRight}>
              {t('navigation:startProject')}
            </ButtonLink>
            <ButtonLink
              href={`mailto:${siteConfig.email}`}
              variant="outlineAccent"
              size="lg"
              icon={Mail}
              iconPosition="left"
            >
              {t('common:emailMe')}
            </ButtonLink>
          </div>
        </div>
      </Container>
    </section>
  )
}
