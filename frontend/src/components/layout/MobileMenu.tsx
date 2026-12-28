import { useEffect, useRef } from 'react'
import { NavLink } from 'react-router'
import { ArrowUpRight, Github, Linkedin, Mail, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { BrandLogo } from '@/components/layout/BrandLogo'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { mainNavigation, siteConfig } from '@/data/site'
import { LanguageSwitcher } from '@/i18n/LanguageSwitcher'
import { useLocale } from '@/i18n/LocaleProvider'
import { prefetchPublicRoute } from '@/lib/routeModules'

export function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const { t } = useTranslation(['navigation', 'common'])
  const { to } = useLocale()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) {
      return
    }

    if (open) {
      if (!dialog.open) {
        dialog.showModal()
      }
      const previousOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = previousOverflow
      }
    }

    if (dialog.open) {
      dialog.close()
    }
    return undefined
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      className="mobile-menu-dialog lg:hidden"
      aria-label={t('common:siteNavigation')}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          onClose()
        }
      }}
    >
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <BrandLogo onNavigate={onClose} />
        <button
          type="button"
          onClick={onClose}
          aria-label={t('common:closeMenu')}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius)] border border-line text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper"
        >
          <X aria-hidden className="size-5" strokeWidth={1.8} />
        </button>
      </div>

      <nav aria-label={t('common:mobileNavigation')} className="flex-1 overflow-y-auto px-5 py-6">
        <ul className="divide-y divide-line border-y border-line">
          {mainNavigation.map((item, index) => (
            <li key={item.to}>
              <NavLink
                to={to(item.to)}
                end={item.to === '/'}
                onClick={onClose}
                onMouseEnter={() => prefetchPublicRoute(to(item.to))}
                onFocus={() => prefetchPublicRoute(to(item.to))}
                className={({ isActive }) =>
                  `flex items-baseline justify-between gap-4 py-4 font-display text-[1.7rem] font-semibold tracking-[-0.02em] transition-colors ${
                    isActive ? 'text-accent' : 'text-ink hover:text-accent'
                  }`
                }
              >
                <span>{t(item.key)}</span>
                <span className="font-mono text-[10px] font-medium tracking-[0.16em] text-muted">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="mt-7 space-y-3">
          <ButtonLink
            to={to('/contact')}
            variant="primary"
            className="w-full"
            icon={ArrowUpRight}
            onClick={onClose}
          >
            {t('navigation:startProject')}
          </ButtonLink>
          <ButtonLink
            href={`mailto:${siteConfig.email}`}
            variant="outline"
            className="w-full"
            icon={Mail}
            iconPosition="left"
          >
            {t('common:emailMe')}
          </ButtonLink>
        </div>
        <div className="mt-5">
          <LanguageSwitcher />
        </div>
      </nav>

      <div className="flex items-center gap-2 border-t border-line px-5 py-4">
        <a
          href={siteConfig.github}
          target="_blank"
          rel="noreferrer noopener"
          aria-label={t('navigation:openInNewTab', { label: 'GitHub' })}
          className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius)] border border-line text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper"
        >
          <Github aria-hidden className="size-[18px]" strokeWidth={1.8} />
        </a>
        <a
          href={siteConfig.linkedin}
          target="_blank"
          rel="noreferrer noopener"
          aria-label={t('navigation:openInNewTab', { label: 'LinkedIn' })}
          className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius)] border border-line text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper"
        >
          <Linkedin aria-hidden className="size-[18px]" strokeWidth={1.8} />
        </a>
      </div>
    </dialog>
  )
}
