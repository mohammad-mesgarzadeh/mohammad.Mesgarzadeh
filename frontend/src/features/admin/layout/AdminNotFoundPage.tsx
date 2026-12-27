import { Link } from 'react-router'
import { ArrowLeft, Compass } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { usePageMeta } from '@/lib/seo'
import { AdminEmptyState, OUTLINE_BUTTON } from '@/features/admin/ui/AdminStates'

export function AdminNotFoundPage() {
  const { t } = useTranslation('admin')
  usePageMeta({
    title: t('notFound.title'),
    description: t('notFound.description'),
    path: '/admin',
    noindex: true,
    hasTranslation: false,
  })

  return (
    <div className="rounded-xl border border-line bg-surface px-4 py-6">
      <AdminEmptyState
        icon={<Compass aria-hidden className="size-5" />}
        title={t('notFound.heading')}
        description={t('notFound.body')}
        action={
          <Link to="/admin/dashboard" className={OUTLINE_BUTTON}>
            <ArrowLeft aria-hidden className="size-4" />
            {t('notFound.back')}
          </Link>
        }
      />
    </div>
  )
}
