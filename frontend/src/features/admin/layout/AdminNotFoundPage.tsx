import { Link } from 'react-router'
import { ArrowLeft, Compass } from 'lucide-react'
import { usePageMeta } from '@/lib/seo'
import { AdminEmptyState, OUTLINE_BUTTON } from '@/features/admin/ui/AdminStates'

export function AdminNotFoundPage() {
  usePageMeta({
    title: 'Admin page not found',
    description: 'The requested administration page does not exist.',
    path: '/admin',
    noindex: true,
  })

  return (
    <div className="rounded-xl border border-line bg-surface px-4 py-6">
      <AdminEmptyState
        icon={<Compass aria-hidden className="size-5" />}
        title="This admin page does not exist"
        description="Check the address or return to the dashboard to continue managing inquiries."
        action={
          <Link to="/admin/dashboard" className={OUTLINE_BUTTON}>
            <ArrowLeft aria-hidden className="size-4" />
            Back to dashboard
          </Link>
        }
      />
    </div>
  )
}
