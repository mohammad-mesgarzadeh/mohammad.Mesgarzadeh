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
import { prefetchPublicRoute } from '@/lib/routeModules'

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
          'glass-strip sticky top-0 z-40 border-b transition-[border-color,box-shadow,background-color] duration-300',
          scrolled
            ? 'border-line shadow-[0_12px_36px_-28px_rgb(0_0_0/0.55)]'
            : 'border-transparent',
        )}
      >
        <div
          aria-hidden
          className={cn(
            'absolute inset-x-0 top-0 h-px origin-left bg-gradient-to-r from-accent via-accent-bright/60 to-transparent transition-opacity duration-300',
            scrolled ? 'opacity-100' : 'opacity-0',
          )}
        />
        <Container className="flex h-[68px] items-center justify-between gap-3 sm:h-[74px]">
          <BrandLogo />

          <nav
            aria-label={t('common:primaryNavigation')}
            className="hidden items-center gap-0.5 lg:flex"
          >
            {mainNavigation.map((item) => (
              <NavLink
                key={item.to}
                to={to(item.to)}
                end={item.to === '/'}
                onMouseEnter={() => prefetchPublicRoute(to(item.to))}
                onFocus={() => prefetchPublicRoute(to(item.to))}
                className={({ isActive }) =>
                  cn(
                    'group relative px-3.5 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] transition-colors duration-200',
                    isActive ? 'text-accent' : 'text-ink-soft hover:text-ink',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {t(item.key)}
                    <span
                      aria-hidden
                      className={cn(
                        'absolute inset-x-3.5 bottom-0.5 h-px origin-left bg-accent transition-transform duration-300 ease-out',
                        isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100',
                      )}
                    />
                    <span
                      aria-hidden
                      className={cn(
                        'absolute start-1 top-1 h-1 w-1 bg-accent transition-opacity duration-300',
                        isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-60',
                      )}
                    />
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
