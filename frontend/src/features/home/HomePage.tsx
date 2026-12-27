import { usePageMeta } from '@/lib/seo'
import { AboutPreview } from '@/features/home/AboutPreview'
import { ContactCta } from '@/features/home/ContactCta'
import { FeaturedWork } from '@/features/home/FeaturedWork'
import { HeroSection } from '@/features/home/HeroSection'
import { ServicesPreview } from '@/features/home/ServicesPreview'
import { SkillsSection } from '@/features/home/SkillsSection'

export function HomePage() {
  usePageMeta({
    description:
      'Frontend Developer crafting fast, pixel-perfect, accessible web interfaces with React, TypeScript, and Tailwind CSS. Explore selected projects, services, and get in touch.',
    path: '/',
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
