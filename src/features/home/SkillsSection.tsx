import { Container } from '@/components/ui/Container'
import { Reveal } from '@/components/ui/Reveal'
import { SectionLabel } from '@/components/ui/SectionLabel'
import { skillGroups } from '@/data/skills'

export function SkillsSection() {
  return (
    <section
      id="skills"
      aria-labelledby="skills-heading"
      className="border-b border-line bg-paper-deep py-20 sm:py-28"
    >
      <Container>
        <div className="max-w-2xl">
          <SectionLabel index="04">Toolkit</SectionLabel>
          <h2
            id="skills-heading"
            className="mt-5 font-display text-4xl font-semibold leading-[0.96] tracking-[-0.03em] text-ink sm:text-5xl lg:text-6xl"
          >
            Tools I <em className="font-light italic text-accent">work</em> with.
          </h2>
          <p className="mt-5 text-base leading-relaxed text-ink-soft">
            The everyday tools behind the projects in this portfolio — from semantic markup and
            styling to component-driven interfaces.
          </p>
        </div>

        <div className="mt-12 grid gap-px border border-line bg-line lg:grid-cols-3">
          {skillGroups.map((group, index) => (
            <Reveal key={group.id} delay={index * 0.07} className="bg-paper p-6 sm:p-7">
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
                {group.title}
              </h3>
              <p className="mt-2 text-sm text-muted">{group.description}</p>
              <ul className="mt-6 space-y-2.5">
                {group.skills.map((skill) => (
                  <li
                    key={skill.name}
                    className="flex items-center gap-3 border-b border-line/70 pb-2.5 last:border-b-0 last:pb-0"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-line bg-[#fbf8f1] p-1.5">
                      <img
                        src={skill.logo}
                        alt=""
                        width={24}
                        height={24}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-contain"
                      />
                    </span>
                    <span className="text-sm font-semibold text-ink">{skill.name}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  )
}
