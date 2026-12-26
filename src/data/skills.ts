import bootstrapLogo from '@/assets/Skills/bootstrap-original.svg'
import css3Logo from '@/assets/Skills/css3-original.svg'
import gitLogo from '@/assets/Skills/Git.svg'
import html5Logo from '@/assets/Skills/html5-original.svg'
import javascriptLogo from '@/assets/Skills/javascript-original.svg'
import nativeWindLogo from '@/assets/Skills/NativeWind.png'
import nextJsLogo from '@/assets/Skills/NextJs.svg'
import reactNativeLogo from '@/assets/Skills/react-native.svg'
import reactLogo from '@/assets/Skills/react-original.svg'
import responsiveLogo from '@/assets/Skills/Responsive.png'
import tailwindLogo from '@/assets/Skills/tailwindcss-original.svg'
import typescriptLogo from '@/assets/Skills/typescript-original.svg'
import type { SkillGroup } from '@/types/content'

export const skillGroups: SkillGroup[] = [
  {
    id: 'languages-markup',
    title: 'Languages & Markup',
    description: 'The foundations of every interface I build.',
    skills: [
      { name: 'HTML5', logo: html5Logo },
      { name: 'CSS3', logo: css3Logo },
      { name: 'JavaScript', logo: javascriptLogo },
      { name: 'TypeScript', logo: typescriptLogo },
    ],
  },
  {
    id: 'frameworks-styling',
    title: 'Frameworks & Styling',
    description: 'Tools used across the projects in this portfolio.',
    skills: [
      { name: 'React', logo: reactLogo },
      { name: 'Next.js', logo: nextJsLogo },
      { name: 'React Native', logo: reactNativeLogo },
      { name: 'Tailwind CSS', logo: tailwindLogo },
      { name: 'Bootstrap', logo: bootstrapLogo },
      { name: 'NativeWind', logo: nativeWindLogo },
    ],
  },
  {
    id: 'workflow',
    title: 'Workflow & Practice',
    description: 'Habits that shape how the work is delivered.',
    skills: [
      { name: 'Git & GitHub', logo: gitLogo },
      { name: 'Responsive Design', logo: responsiveLogo },
    ],
  },
]
