import { useTranslation } from 'react-i18next'
import { usePageMeta } from '@/lib/seo'
import { useLocale } from '@/i18n/LocaleProvider'
import { AboutPreview } from '@/features/home/AboutPreview'
import { ContactCta } from '@/features/home/ContactCta'
import { FeaturedWork } from '@/features/home/FeaturedWork'
import { HeroSection } from '@/features/home/HeroSection'
import { ServicesPreview } from '@/features/home/ServicesPreview'
import { SkillsSection } from '@/features/home/SkillsSection'

export function HomePage() {
  const { t } = useTranslation('home')
  const { to } = useLocale()
  usePageMeta({
    description: t('metaDescription'),
    path: to('/'),
  })

  return (
    <>
      <HeroSection />
      <AboutPreview />
      <ServicesPreview />
      <FeaturedWork />
      <SkillsSection />
      <ContactCta />
    </>
  )
}
