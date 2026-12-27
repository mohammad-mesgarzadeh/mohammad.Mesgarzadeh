import type { SkillGroup } from '@/types/content'

export const skillGroups: SkillGroup[] = [
  {
    id: 'languages-markup',
    title: 'Languages & Markup',
    description: 'The foundations of every interface I build.',
    skills: [
      { name: 'HTML5', logo: '/skills/html5-original.svg' },
      { name: 'CSS3', logo: '/skills/css3-original.svg' },
      { name: 'JavaScript', logo: '/skills/javascript-original.svg' },
      { name: 'TypeScript', logo: '/skills/typescript-original.svg' },
    ],
  },
  {
    id: 'frameworks-styling',
    title: 'Frameworks & Styling',
    description: 'Tools used across the projects in this portfolio.',
    skills: [
      { name: 'React', logo: '/skills/react-original.svg' },
      { name: 'Next.js', logo: '/skills/NextJs.svg' },
      { name: 'React Native', logo: '/skills/react-native.svg' },
      { name: 'Tailwind CSS', logo: '/skills/tailwindcss-original.svg' },
      { name: 'Bootstrap', logo: '/skills/bootstrap-original.svg' },
      { name: 'NativeWind', logo: '/skills/NativeWind.png' },
    ],
  },
  {
    id: 'workflow',
    title: 'Workflow & Practice',
    description: 'Habits that shape how the work is delivered.',
    skills: [
      { name: 'Git & GitHub', logo: '/skills/Git.svg' },
      { name: 'Responsive Design', logo: '/skills/Responsive.png' },
    ],
  },
]
