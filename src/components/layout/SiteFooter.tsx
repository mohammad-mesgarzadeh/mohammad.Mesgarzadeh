import { Link } from 'react-router'
import { ArrowUp, ArrowUpRight, Download, Github, Linkedin, Mail } from 'lucide-react'
import { BrandLogo } from '@/components/layout/BrandLogo'
import { Container } from '@/components/ui/Container'
import { services } from '@/data/services'
import { footerNavigation, siteConfig } from '@/data/site'

const socialLinks = [
  { label: 'GitHub', href: siteConfig.github, icon: Github },
  { label: 'LinkedIn', href: siteConfig.linkedin, icon: Linkedin },
  { label: 'Email', href: `mailto:${siteConfig.email}`, icon: Mail },
] as const

export function SiteFooter() {
  const year = new Date().getFullYear()

  return (
    <footer className="relative overflow-hidden bg-night text-cream">
      <Container className="pt-16 sm:pt-20">
        <div className="grid gap-12 border-b border-cream/12 pb-14 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <BrandLogo inverted />
            <p className="mt-6 max-w-sm text-sm leading-relaxed text-cream/65">
              Frontend Developer based in Iran, crafting fast, pixel-perfect, accessible interfaces
              with modern web technologies.
            </p>
            <div className="mt-6 flex items-center gap-2">
              {socialLinks.map(({ label, href, icon: Icon }) => {
                const isExternal = href.startsWith('http')
                return (
                  <a
                    key={label}
                    href={href}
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
                <li>
                  <a
                    href={siteConfig.github}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1.5 text-sm text-cream/80 transition-colors hover:text-gold"
                  >
                    GitHub
                    <ArrowUpRight aria-hidden className="size-3.5" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </li>
                <li>
                  <a
                    href={siteConfig.linkedin}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1.5 text-sm text-cream/80 transition-colors hover:text-gold"
                  >
                    LinkedIn
                    <ArrowUpRight aria-hidden className="size-3.5" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${siteConfig.email}`}
                    className="break-all text-sm text-cream/80 transition-colors hover:text-gold"
                  >
                    {siteConfig.email}
                  </a>
                </li>
                <li>
                  <a
                    href={siteConfig.resume}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1.5 text-sm text-cream/80 transition-colors hover:text-gold"
                  >
                    Resume
                    <Download aria-hidden className="size-3.5" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 py-6 text-xs text-cream/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Mohammad Mesgarzadeh. All rights reserved.</p>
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
