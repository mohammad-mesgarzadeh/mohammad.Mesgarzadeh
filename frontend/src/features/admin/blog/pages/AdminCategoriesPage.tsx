import '@/features/admin/adminI18n'
import { usePageMeta } from '@/lib/seo'
import { TaxonomyManager } from '../components/TaxonomyManager'

export function AdminCategoriesPage() {
  usePageMeta({
    title: 'Categories',
    description: 'Manage blog article categories.',
    path: '/admin/categories',
    noindex: true,
  })

  return <TaxonomyManager kind="categories" />
}
