import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { usePageMeta } from '@/lib/seo'
import { useLocale } from '@/i18n/LocaleProvider'
import { lazyWithRetry } from '@/lib/lazyWithRetry'
import { Reveal, type RevealVariant } from '@/components/ui/Reveal'
import { HeroSection } from '@/features/home/HeroSection'

const AboutPreview = lazyWithRetry(
  () => import('@/features/home/AboutPreview').then((module) => ({ default: module.AboutPreview })),
  'home-about',
)
const ServicesPreview = lazyWithRetry(
  () =>
    import('@/features/home/ServicesPreview').then((module) => ({
      default: module.ServicesPreview,
    })),
  'home-services',
)
const FeaturedWork = lazyWithRetry(
  () => import('@/features/home/FeaturedWork').then((module) => ({ default: module.FeaturedWork })),
  'home-featured',
)
const SkillsSection = lazyWithRetry(
  () =>
    import('@/features/home/SkillsSection').then((module) => ({ default: module.SkillsSection })),
  'home-skills',
)
const ContactCta = lazyWithRetry(
  () => import('@/features/home/ContactCta').then((module) => ({ default: module.ContactCta })),
  'home-contact',
)

function isPrerenderEnvironment(): boolean {
  return typeof navigator !== 'undefined' && /HeadlessChrome/i.test(navigator.userAgent)
}

function SectionSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite" className="border-b border-line bg-paper py-20 sm:py-28">
      <span className="sr-only">{label}</span>
      <div aria-hidden className="mx-auto w-full max-w-[1240px] px-5 sm:px-8 lg:px-10">
        <div className="h-3.5 w-28 animate-pulse bg-paper-deep" />
        <div className="mt-5 h-11 w-2/3 max-w-xl animate-pulse bg-paper-deep" />
        <div className="mt-4 h-11 w-1/2 max-w-md animate-pulse bg-paper-deep" />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <div className="h-48 animate-pulse border border-line bg-surface" />
          <div className="h-48 animate-pulse border border-line bg-surface" />
          <div className="h-48 animate-pulse border border-line bg-surface" />
        </div>
      </div>
    </div>
  )
}

function DeferredSection({
  children,
  force = false,
  minHeight,
  reveal = 'fade-up',
}: {
  children: ReactNode
  force?: boolean
  minHeight: number
  reveal?: RevealVariant
}) {
  const { t } = useTranslation('common')
  const [visible, setVisible] = useState(
    () => force || typeof IntersectionObserver === 'undefined' || isPrerenderEnvironment(),
  )
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (visible) {
      return
    }
    const element = ref.current
    if (!element) {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '360px 0px' },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [visible])

  return (
    <div ref={ref} style={visible ? undefined : { minHeight }}>
      {visible ? (
        <Suspense fallback={<SectionSkeleton label={t('loading')} />}>
          <Reveal variant={reveal} rootMargin="0px 0px -10% 0px" className="reveal-section">
            {children}
          </Reveal>
        </Suspense>
      ) : null}
    </div>
  )
}

export function HomePage() {
  const { t } = useTranslation('home')
  const { to } = useLocale()
  usePageMeta({
    description: t('metaDescription'),
    path: to('/'),
  })

  const hasDeepLink =
    typeof window !== 'undefined' &&
    (window.location.hash === '#about' || window.location.hash === '#skills')

  return (
    <>
      <HeroSection />
      <DeferredSection force={hasDeepLink} minHeight={760}>
        <AboutPreview />
      </DeferredSection>
      <DeferredSection minHeight={680} reveal="slide-right">
        <ServicesPreview />
      </DeferredSection>
      <DeferredSection minHeight={840}>
        <FeaturedWork />
      </DeferredSection>
      <DeferredSection force={hasDeepLink} minHeight={720}>
        <SkillsSection />
      </DeferredSection>
      <DeferredSection minHeight={320} reveal="scale-in">
        <ContactCta />
      </DeferredSection>
    </>
  )
}
