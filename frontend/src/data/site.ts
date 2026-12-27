export interface NavItem {
  label: string
  key: string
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
  { label: 'Home', key: 'navigation:home', to: '/' },
  { label: 'About', key: 'navigation:about', to: '/about' },
  { label: 'Services', key: 'navigation:services', to: '/services' },
  { label: 'Projects', key: 'navigation:projects', to: '/projects' },
  { label: 'Blog', key: 'navigation:blog', to: '/blog' },
  { label: 'Contact', key: 'navigation:contact', to: '/contact' },
]

export const footerNavigation: NavItem[] = mainNavigation
