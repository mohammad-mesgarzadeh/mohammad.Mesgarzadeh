import '@/features/admin/adminI18n'
import { usePageMeta } from '@/lib/seo'
import { TaxonomyManager } from '../components/TaxonomyManager'

export function AdminTagsPage() {
  usePageMeta({
    title: 'Tags',
    description: 'Manage blog article tags.',
    path: '/admin/tags',
    noindex: true,
  })

  return <TaxonomyManager kind="tags" />
}
