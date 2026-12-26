export interface NavItem {
  label: string
  to: string
}

export const siteConfig = {
  name: 'Mohammad Mesgarzadeh',
  shortName: 'MM',
  role: 'Frontend Developer',
  location: 'Iran',
  url: 'https://mohammad-mesgarzadeh.github.io/mohammad.Mesgarzadeh',
  title: 'Mohammad Mesgarzadeh — Frontend Developer',
  description:
    'Mohammad Mesgarzadeh is a Frontend Developer building fast, pixel-perfect, accessible web interfaces with React, TypeScript, and Tailwind CSS. Explore selected projects, services, and get in touch.',
  email: 'm_mesgarzade@yahoo.com',
  alternateEmail: 'mohammadmesgarzadeh8@gmail.com',
  github: 'https://github.com/mohammad-mesgarzadeh',
  linkedin: 'https://www.linkedin.com/in/mohammad-mesgarzadeh-a5422837a/',
  resume:
    'https://raw.githubusercontent.com/mohammad-mesgarzadeh/mohammadMesgarzadeh/main/files/MyResume-40%5Bwww.cvbuilder.me%5D484.pdf',
} as const

export const mainNavigation: NavItem[] = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Services', to: '/services' },
  { label: 'Projects', to: '/projects' },
  { label: 'Blog', to: '/blog' },
  { label: 'Contact', to: '/contact' },
]

export const footerNavigation: NavItem[] = mainNavigation
