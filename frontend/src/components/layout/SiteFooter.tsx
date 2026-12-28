import { Link } from 'react-router'
import { ArrowUp, ArrowUpRight, Download, Github, Globe, Linkedin, Mail } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { BrandLogo } from '@/components/layout/BrandLogo'
import { Container } from '@/components/ui/Container'
import { footerNavigation } from '@/data/site'
import { useLocale } from '@/i18n/LocaleProvider'
import { usePortfolioContent } from '@/features/portfolio/PortfolioContentProvider'
import type { LucideIcon } from 'lucide-react'

const socialIcons: Record<string, LucideIcon> = {
  github: Github,
  linkedin: Linkedin,
  email: Mail,
}

function iconFor(platform: string): LucideIcon {
  return socialIcons[platform] ?? Globe
}

export function SiteFooter() {
  const year = new Date().getFullYear()
  const { t } = useTranslation(['common', 'navigation'])
  const { to } = useLocale()
  const { identity, profile, socialLinks, services } = usePortfolioContent()
  const contactEmail = identity.publicContactEmail ?? profile.publicEmail

  return (
    <footer className="relative overflow-hidden bg-night text-cream">
      <div aria-hidden className="blueprint-grid pointer-events-none absolute inset-0 opacity-60" />
      <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-accent-bright/60" />
      <span
        aria-hidden
        className="pointer-events-none absolute start-5 top-8 h-5 w-5 border-s-2 border-t-2 border-gold/40"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute end-5 top-8 h-5 w-5 border-e-2 border-t-2 border-gold/40"
      />

      <Container className="relative pt-16 sm:pt-20">
        <div className="grid gap-12 border-b border-cream/12 pb-14 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <BrandLogo inverted />
            <p className="mt-6 max-w-sm text-sm leading-relaxed text-cream/65">
              {identity.footerDescription || identity.websiteDescription}
            </p>
            <div className="mt-6 flex items-center gap-2">
              {socialLinks.map(({ label, url, platform }) => {
                const Icon = iconFor(platform)
                const isExternal = url.startsWith('http')
                return (
                  <a
                    key={platform}
                    href={url}
                    aria-label={isExternal ? t('navigation:openInNewTab', { label }) : label}
                    {...(isExternal ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius)] border border-cream/20 text-cream transition-[color,background-color,border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-gold hover:bg-gold hover:text-night"
                  >
                    <Icon aria-hidden className="size-[18px]" strokeWidth={1.8} />
                  </a>
                )
              })}
            </div>
            <p className="mt-7 inline-flex items-center gap-2 border border-cream/15 px-3 py-1.5 font-mono text-[9.5px] uppercase tracking-[0.16em] text-cream/60">
              <span aria-hidden className="h-1.5 w-1.5 bg-gold" />
              {profile.location || '—'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            <div>
              <h2 className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-cream/55">
                <span aria-hidden className="h-px w-4 bg-gold/70" />
                {t('navigation:explore')}
              </h2>
              <ul className="mt-4 space-y-2.5">
                {footerNavigation.map((item) => (
                  <li key={item.to}>
                    <Link
                      to={to(item.to)}
                      className="link-sweep text-sm text-cream/80 transition-colors hover:text-gold"
                    >
                      {t(item.key)}
                    </Link>
                  </li>
                ))}
                {identity.footerLinks.map((item) => (
                  <li key={`${item.label}-${item.url}`}>
                    {item.url.startsWith('/') ? (
                      <Link
                        to={to(item.url)}
                        className="link-sweep text-sm text-cream/80 transition-colors hover:text-gold"
                      >
                        {item.label}
                      </Link>
                    ) : (
                      <a
                        href={item.url}
                        {...(item.url.startsWith('http')
                          ? { target: '_blank', rel: 'noreferrer noopener' }
                          : {})}
                        className="link-sweep text-sm text-cream/80 transition-colors hover:text-gold"
                      >
                        {item.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-cream/55">
                <span aria-hidden className="h-px w-4 bg-gold/70" />
                {t('navigation:servicesColumn')}
              </h2>
              <ul className="mt-4 space-y-2.5">
                {services.map((service) => (
                  <li key={service.id}>
                    <Link
                      to={`${to('/services')}#${service.id}`}
                      className="link-sweep text-sm text-cream/80 transition-colors hover:text-gold"
                    >
                      {service.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h2 className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-cream/55">
                <span aria-hidden className="h-px w-4 bg-gold/70" />
                {t('navigation:connect')}
              </h2>
              <ul className="mt-4 space-y-2.5">
                {socialLinks.map((link) => (
                  <li key={`connect-${link.platform}`}>
                    <a
                      href={link.url}
                      {...(link.url.startsWith('http')
                        ? { target: '_blank', rel: 'noreferrer noopener' }
                        : {})}
                      className="link-sweep inline-flex items-center gap-1.5 break-all text-sm text-cream/80 transition-colors hover:text-gold"
                    >
                      {link.platform === 'email' && contactEmail ? contactEmail : link.label}
                      {link.url.startsWith('http') ? (
                        <>
                          <ArrowUpRight aria-hidden className="size-3.5 flip-rtl" />
                          <span className="sr-only">({t('common:opensInNewTab')})</span>
                        </>
                      ) : null}
                    </a>
                  </li>
                ))}
                {profile.resumeUrl ? (
                  <li>
                    <a
                      href={profile.resumeUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="link-sweep inline-flex items-center gap-1.5 text-sm text-cream/80 transition-colors hover:text-gold"
                    >
                      {t('common:resume')}
                      <Download aria-hidden className="size-3.5" />
                      <span className="sr-only">({t('common:opensInNewTab')})</span>
                    </a>
                  </li>
                ) : null}
              </ul>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 py-6 text-xs text-cream/60 sm:flex-row sm:items-center sm:justify-between">
          <p>
            {identity.copyrightText ||
              t('common:allRightsReserved', { year, name: identity.websiteName })}
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <p className="font-mono uppercase tracking-[0.12em]">{t('common:builtWith')}</p>
            <a
              href="#top"
              className="inline-flex items-center gap-1.5 font-mono uppercase tracking-[0.12em] text-cream/70 transition-colors hover:text-gold"
            >
              {t('common:backToTop')}
              <ArrowUp aria-hidden className="size-3.5" />
            </a>
          </div>
        </div>

        <div aria-hidden className="footer-wordmark select-none overflow-hidden pb-2 pt-4" />
      </Container>
    </footer>
  )
}
