import { useEffect, useState } from 'react'
import { NavLink } from 'react-router'
import { ArrowUpRight, Menu } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { BrandLogo } from '@/components/layout/BrandLogo'
import { MobileMenu } from '@/components/layout/MobileMenu'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { mainNavigation } from '@/data/site'
import { LanguageSwitcher } from '@/i18n/LanguageSwitcher'
import { useLocale } from '@/i18n/LocaleProvider'
import { cn } from '@/lib/classNames'

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { t } = useTranslation(['navigation', 'common'])
  const { to } = useLocale()

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 8)
    }
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <>
      <header
        className={cn(
          'sticky top-0 z-40 border-b bg-paper/92 backdrop-blur-md transition-[border-color,box-shadow] duration-300',
          scrolled
            ? 'border-line shadow-[0_10px_30px_-24px_rgb(0_0_0/0.45)]'
            : 'border-transparent',
        )}
      >
        <Container className="flex h-[70px] items-center justify-between gap-3 sm:h-[76px]">
          <BrandLogo />

          <nav
            aria-label={t('common:primaryNavigation')}
            className="hidden items-center gap-1 lg:flex"
          >
            {mainNavigation.map((item) => (
              <NavLink
                key={item.to}
                to={to(item.to)}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'relative px-3 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.15em] transition-colors duration-200',
                    isActive ? 'text-accent' : 'text-ink-soft hover:text-ink',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {t(item.key)}
                    {isActive ? (
                      <span
                        aria-hidden
                        className="absolute inset-x-3 -bottom-[3px] h-px bg-accent"
                      />
                    ) : null}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <LanguageSwitcher className="hidden md:inline-flex" />
            <ThemeToggle />
            <span className="hidden sm:inline-flex">
              <ButtonLink to={to('/contact')} size="sm" icon={ArrowUpRight}>
                {t('navigation:letsTalk')}
              </ButtonLink>
            </span>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={t('common:openMenu')}
              aria-haspopup="dialog"
              className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius)] border border-line text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper lg:hidden"
            >
              <Menu aria-hidden className="size-5" strokeWidth={1.8} />
            </button>
          </div>
        </Container>
      </header>

      <MobileMenu open={mobileOpen} onClose={() => setMobileOpen(false)} />
    </>
  )
}
