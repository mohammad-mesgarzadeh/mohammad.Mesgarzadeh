import { Link } from 'react-router'
import { ArrowUp, ArrowUpRight, Download, Github, Globe, Linkedin, Mail } from 'lucide-react'
import { BrandLogo } from '@/components/layout/BrandLogo'
import { Container } from '@/components/ui/Container'
import { footerNavigation } from '@/data/site'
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
  const { identity, profile, socialLinks, services } = usePortfolioContent()
  const contactEmail = identity.publicContactEmail ?? profile.publicEmail

  return (
    <footer className="relative overflow-hidden bg-night text-cream">
      <Container className="pt-16 sm:pt-20">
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
                    aria-label={isExternal ? `${label} (opens in a new tab)` : label}
                    {...(isExternal ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius)] border border-cream/20 text-cream transition-colors hover:border-gold hover:bg-gold hover:text-night"
                  >
                    <Icon aria-hidden className="size-[18px]" strokeWidth={1.8} />
                  </a>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            <div>
              <h2 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.18em] text-cream/60">
                Explore
              </h2>
              <ul className="mt-4 space-y-2.5">
                {footerNavigation.map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className="text-sm text-cream/80 transition-colors hover:text-gold"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
                {identity.footerLinks.map((item) => (
                  <li key={`${item.label}-${item.url}`}>
                    {item.url.startsWith('/') ? (
                      <Link
                        to={item.url}
                        className="text-sm text-cream/80 transition-colors hover:text-gold"
                      >
                        {item.label}
                      </Link>
                    ) : (
                      <a
                        href={item.url}
                        {...(item.url.startsWith('http')
                          ? { target: '_blank', rel: 'noreferrer noopener' }
                          : {})}
                        className="text-sm text-cream/80 transition-colors hover:text-gold"
                      >
                        {item.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.18em] text-cream/60">
                Services
              </h2>
              <ul className="mt-4 space-y-2.5">
                {services.map((service) => (
                  <li key={service.id}>
                    <Link
                      to={`/services#${service.id}`}
                      className="text-sm text-cream/80 transition-colors hover:text-gold"
                    >
                      {service.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h2 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.18em] text-cream/60">
                Connect
              </h2>
              <ul className="mt-4 space-y-2.5">
                {socialLinks.map((link) => (
                  <li key={`connect-${link.platform}`}>
                    <a
                      href={link.url}
                      {...(link.url.startsWith('http')
                        ? { target: '_blank', rel: 'noreferrer noopener' }
                        : {})}
                      className="inline-flex items-center gap-1.5 break-all text-sm text-cream/80 transition-colors hover:text-gold"
                    >
                      {link.platform === 'email' && contactEmail ? contactEmail : link.label}
                      {link.url.startsWith('http') ? (
                        <>
                          <ArrowUpRight aria-hidden className="size-3.5" />
                          <span className="sr-only">(opens in a new tab)</span>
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
                      className="inline-flex items-center gap-1.5 text-sm text-cream/80 transition-colors hover:text-gold"
                    >
                      Resume
                      <Download aria-hidden className="size-3.5" />
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  </li>
                ) : null}
              </ul>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 py-6 text-xs text-cream/60 sm:flex-row sm:items-center sm:justify-between">
          <p>
            {identity.copyrightText || `© ${year} ${identity.websiteName}. All rights reserved.`}
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <p className="font-mono uppercase tracking-[0.1em]">
              Built with React · TypeScript · Tailwind CSS
            </p>
            <a
              href="#top"
              className="inline-flex items-center gap-1.5 font-mono uppercase tracking-[0.1em] text-cream/70 transition-colors hover:text-gold"
            >
              Back to top
              <ArrowUp aria-hidden className="size-3.5" />
            </a>
          </div>
        </div>

        <div aria-hidden className="footer-wordmark select-none overflow-hidden pb-2 pt-4" />
      </Container>
    </footer>
  )
}
