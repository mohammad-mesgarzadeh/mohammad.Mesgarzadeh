import workspaceImage from '@/assets/Developer workspace.jfif'
import type { Principle } from '@/types/content'

export const profile = {
  name: 'Mohammad Mesgarzadeh',
  role: 'Frontend Developer',
  location: 'Iran',
  summary:
    'I craft fast, pixel-perfect interfaces with modern web technologies, turning designs into precise, accessible digital experiences.',
  bio: 'As a Frontend Developer, I specialize in precise, optimized UI implementation. I use HTML, CSS, and JavaScript to deliver fast, interactive, and standards-compliant experiences.',
  priorities:
    'Pixel-perfect architecture, responsive design, and accessibility are my top priorities.',
  workspaceImage,
  workspaceAlt:
    'A laptop with a code editor open on a bright developer workspace desk next to a coffee cup.',
} as const

export const principles: Principle[] = [
  {
    number: '01',
    title: 'Fast & Optimized',
    description:
      'Performance-conscious markup, assets, and interaction details so pages stay quick and comfortable to use.',
  },
  {
    number: '02',
    title: 'Pixel Perfect',
    description:
      'Careful attention to spacing, typography, and layout so the implemented interface matches the intended design.',
  },
  {
    number: '03',
    title: 'Accessible',
    description:
      'Semantic structure, keyboard-friendly controls, and clear focus states built in from the start.',
  },
]
