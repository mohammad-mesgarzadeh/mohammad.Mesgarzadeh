import '@/features/admin/adminI18n'
import { useEffect, useRef, useState } from 'react'
import { Outlet } from 'react-router'
import { Toaster } from 'sonner'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { AdminHeader } from './AdminHeader'
import { AdminSidebar } from './AdminSidebar'

export function AdminLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const { t } = useTranslation('admin')

  useEffect(() => {
    if (!mobileNavOpen) {
      return
    }
    closeButtonRef.current?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileNavOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [mobileNavOpen])

  return (
    <div className="admin-shell relative flex min-h-screen bg-paper text-ink">
      <div aria-hidden className="paper-grid pointer-events-none fixed inset-0 opacity-40" />
      <AdminSidebar />

      <div className="relative flex min-w-0 flex-1 flex-col">
        <AdminHeader onOpenMobileNav={() => setMobileNavOpen(true)} />
        <main id="admin-main" className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>

      {mobileNavOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label={t('common.close')}
            onClick={() => setMobileNavOpen(false)}
            className="absolute inset-0 bg-black/55 backdrop-blur-sm"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={t('administration')}
            className="absolute inset-y-0 start-0 z-10 w-[280px] max-w-[85vw] overflow-y-auto border-e border-white/10 bg-night shadow-[0_24px_80px_-20px_rgb(0_0_0/0.7)]"
          >
            <button
              ref={closeButtonRef}
              type="button"
              aria-label={t('common.close')}
              onClick={() => setMobileNavOpen(false)}
              className="absolute end-3 top-4 z-10 grid size-9 place-items-center rounded-[var(--radius)] text-cream/70 transition-colors hover:bg-white/10 hover:text-cream"
            >
              <X aria-hidden className="size-5" />
            </button>
            <AdminSidebar variant="mobile" onNavigate={() => setMobileNavOpen(false)} />
          </aside>
        </div>
      ) : null}

      <Toaster position="bottom-right" closeButton richColors />
    </div>
  )
}
