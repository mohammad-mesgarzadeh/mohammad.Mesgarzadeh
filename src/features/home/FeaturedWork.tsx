import { ArrowRight } from 'lucide-react'
import { ProjectFeatureCard } from '@/components/projects/ProjectFeatureCard'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Container } from '@/components/ui/Container'
import { Reveal } from '@/components/ui/Reveal'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { featuredProjects, projects } from '@/data/projects'

export function FeaturedWork() {
  return (
    <section aria-labelledby="work-heading" className="border-b border-line py-20 sm:py-28">
      <Container>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <SectionLabel index="03">Selected work</SectionLabel>
            <h2
              id="work-heading"
              className="mt-5 font-display text-4xl font-semibold leading-[0.96] tracking-[-0.03em] text-ink sm:text-5xl lg:text-6xl"
            >
              Projects, <em className="font-light italic text-accent">built</em> and public.
            </h2>
          </div>
          <ButtonLink to="/projects" variant="outline" icon={ArrowRight}>
            All projects ({projects.length})
          </ButtonLink>
        </div>

        <div className="mt-14 space-y-20 sm:mt-16 sm:space-y-24">
          {featuredProjects.map((project, index) => (
            <Reveal key={project.slug}>
              <ProjectFeatureCard project={project} index={index} />
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  )
}
