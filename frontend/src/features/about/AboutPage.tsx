import { ArrowRight, Download, Mail } from 'lucide-react'
import { ContactCta } from '@/features/home/ContactCta'
import { ExperienceSection } from '@/features/about/ExperienceSection'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { PageHeader } from '@/components/ui/PageHeader'
import { Reveal } from '@/components/ui/Reveal'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { principles } from '@/data/profile'
import { usePortfolioContent } from '@/features/portfolio/PortfolioContentProvider'
import { absoluteUrl, usePageMeta } from '@/lib/seo'
import { useStructuredData } from '@/lib/structuredData'
import { getWorkspaceImageSrcSet } from '@/lib/responsiveImages'
import { useTranslation } from 'react-i18next'
import { useLocale } from '@/i18n/LocaleProvider'

const focusAreas = ['HTML5', 'CSS3', 'JavaScript', 'TypeScript', 'React', 'Tailwind CSS']

export function AboutPage() {
  const { profile, socialLinks, seo, identity } = usePortfolioContent()
  const { t } = useTranslation(['about', 'common', 'home'])
  const { to } = useLocale()
  const primaryEmail = profile.publicEmail
  const github = socialLinks.find((link) => link.platform === 'github')?.url
  const linkedin = socialLinks.find((link) => link.platform === 'linkedin')?.url
  const workspaceSrcSet = getWorkspaceImageSrcSet(profile.avatarUrl)

  useStructuredData('profile-page-json-ld', {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: absoluteUrl(to('/about'), seo.canonicalOrigin),
    mainEntity: {
      '@type': 'Person',
      name: profile.fullName,
      jobTitle: profile.professionalTitle,
      description: profile.shortBio,
      email: profile.publicEmail ?? undefined,
      image: profile.avatarUrl ?? undefined,
      sameAs: socialLinks.filter((link) => link.url.startsWith('http')).map((link) => link.url),
      worksFor: identity.websiteName
        ? { '@type': 'Organization', name: identity.websiteName }
        : undefined,
    },
  })

  usePageMeta({
    title: t('about:metaTitle'),
    description: t('about:metaDescription'),
    path: to('/about'),
  })

  return (
    <>
      <PageHeader
        index="01"
        eyebrow={t('about:eyebrow')}
        title={
          <>
            {t('about:titleBefore')}{' '}
            <em className="font-light italic text-accent">{t('about:titleEmphasis')}</em>
          </>
        }
        description={t('about:description')}
      />

      <section className="border-b border-line py-16 sm:py-24">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-7">
              <SectionLabel index="01.1">{t('about:profileLabel')}</SectionLabel>
              <h2 className="mt-5 font-display text-3xl font-semibold leading-[1.02] tracking-[-0.025em] text-ink sm:text-4xl">
                {t('about:profileTitleBefore')}{' '}
                <em className="font-light italic text-accent">{t('about:profileTitleEmphasis')}</em>
              </h2>
              <div className="mt-6 space-y-4 text-base leading-relaxed text-ink-soft">
                <p className="drop-cap text-[1.05rem] leading-[1.8]">{profile.shortBio}</p>
                {profile.biography ? <p>{profile.biography}</p> : null}
                <p>{t('about:profileParagraph')}</p>
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                {profile.resumeUrl ? (
                  <ButtonLink
                    href={profile.resumeUrl}
                    icon={Download}
                    iconPosition="left"
                    externalHint={t('common:opensInNewTab')}
                  >
                    {t('common:downloadResume')}
                  </ButtonLink>
                ) : null}
                <ButtonLink to={to('/projects')} variant="outline" icon={ArrowRight}>
                  {t('about:viewProjects')}
                </ButtonLink>
                {primaryEmail ? (
                  <ButtonLink
                    href={`mailto:${primaryEmail}`}
                    variant="outline"
                    icon={Mail}
                    iconPosition="left"
                  >
                    {t('common:emailMe')}
                  </ButtonLink>
                ) : null}
              </div>
            </div>

            <div className="min-w-0 lg:col-span-5">
              <figure>
                <div className="relative me-3 mb-3 max-w-[400px]">
                  <div aria-hidden className="absolute -bottom-3 -end-3 h-full w-full bg-gold" />
                  <div className="relative overflow-hidden border border-ink/70 bg-surface">
                    {profile.avatarUrl ? (
                      <picture className="block">
                        {workspaceSrcSet ? (
                          <source
                            type="image/webp"
                            srcSet={workspaceSrcSet}
                            sizes="(min-width: 640px) 400px, calc(100vw - 52px)"
                          />
                        ) : null}
                        <img
                          src={profile.avatarUrl}
                          alt={t('home:workspaceAlt', {
                            name: profile.fullName,
                            defaultValue: `${profile.fullName} — workspace`,
                          })}
                          width={400}
                          height={266}
                          loading="eager"
                          decoding="async"
                          className="h-auto w-full object-cover"
                        />
                      </picture>
                    ) : null}
                  </div>
                </div>
                <figcaption className="mt-4 font-mono text-[10px] uppercase leading-relaxed tracking-[0.13em] text-muted">
                  {t('common:workspaceCaption')}
                </figcaption>
              </figure>

              <dl className="mt-8 divide-y divide-line border-y border-line">
                <div className="grid grid-cols-[7rem_1fr] gap-4 py-3.5">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                    {t('common:role')}
                  </dt>
                  <dd className="text-sm font-semibold text-ink">{profile.professionalTitle}</dd>
                </div>
                <div className="grid grid-cols-[7rem_1fr] gap-4 py-3.5">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                    {t('common:location')}
                  </dt>
                  <dd className="text-sm font-semibold text-ink">{profile.location || '—'}</dd>
                </div>
                <div className="grid grid-cols-[7rem_1fr] gap-4 py-3.5">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                    {t('common:focus')}
                  </dt>
                  <dd className="text-sm font-semibold leading-relaxed text-ink">
                    {focusAreas.join(' · ')}
                  </dd>
                </div>
                <div className="grid grid-cols-[7rem_1fr] gap-4 py-3.5">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                    {t('common:elsewhere')}
                  </dt>
                  <dd className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold">
                    {github ? (
                      <a
                        href={github}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent"
                      >
                        GitHub<span className="sr-only"> ({t('common:opensInNewTab')})</span>
                      </a>
                    ) : null}
                    {linkedin ? (
                      <a
                        href={linkedin}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent"
                      >
                        LinkedIn<span className="sr-only"> ({t('common:opensInNewTab')})</span>
                      </a>
                    ) : null}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="mt-16 sm:mt-20">
            <SectionLabel index="01.2">{t('about:principlesLabel')}</SectionLabel>
            <h2 className="mt-5 font-display text-3xl font-semibold leading-[1.02] tracking-[-0.025em] text-ink sm:text-4xl">
              {t('about:principlesTitle')}
            </h2>
            <div className="mt-7 grid gap-px border border-line bg-line sm:grid-cols-3">
              {principles.map((principle, index) => (
                <Reveal key={principle.number} delay={index * 0.07} className="bg-paper p-6 sm:p-7">
                  <p className="font-mono text-[10.5px] font-medium tracking-[0.12em] text-accent">
                    {principle.number}
                  </p>
                  <h3 className="mt-4 font-display text-2xl font-semibold tracking-[-0.015em] text-ink">
                    {t(`about:principle${index + 1}Title`)}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                    {t(`about:principle${index + 1}Desc`) || principle.description}
                  </p>
                </Reveal>
              ))}
            </div>
          </div>
        </Container>
      </section>

      <ExperienceSection />

      <ContactCta />
    </>
  )
}
