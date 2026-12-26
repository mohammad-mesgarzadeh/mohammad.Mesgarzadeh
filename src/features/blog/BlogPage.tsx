import { ArrowRight } from 'lucide-react'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { PageHeader } from '@/components/ui/PageHeader'
import { usePageMeta } from '@/lib/seo'

export function BlogPage() {
  usePageMeta({
    title: 'Blog',
    description:
      'Notes on frontend craft by Mohammad Mesgarzadeh — React, TypeScript, CSS, accessibility, and building for the web.',
    path: '/blog',
  })

  return (
    <>
      <PageHeader
        index="04"
        eyebrow="Blog"
        title={
          <>
            Notes on frontend <em className="font-light italic text-accent">craft.</em>
          </>
        }
        description="Articles and engineering notes about React, TypeScript, CSS, accessibility, and building for the web."
      />

      <section className="border-b border-line py-16 sm:py-24">
        <Container>
          <div className="border border-dashed border-line-strong bg-surface p-7 sm:p-12">
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-accent">
              No published articles yet
            </p>
            <h2 className="mt-4 max-w-xl font-display text-3xl font-semibold leading-[1.02] tracking-[-0.025em] text-ink sm:text-4xl">
              Writing will appear here once it is published.
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-soft">
              There are no articles to read yet. In the meantime, explore the projects or get in
              touch about a front-end project.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink to="/projects" icon={ArrowRight}>
                Explore projects
              </ButtonLink>
              <ButtonLink to="/contact" variant="outline">
                Get in touch
              </ButtonLink>
            </div>
          </div>
        </Container>
      </section>
    </>
  )
}
