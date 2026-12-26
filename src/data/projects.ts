import AdminPanelImage from '@/assets/Portfolio/adminpanel.webp'
import aliAsgharEbrahimiPortfolioImage from '@/assets/Portfolio/ali-asghar-ebrahimi-portfolio.webp'
import linkedinSearchEngineImage from '@/assets/Portfolio/linkedin-search-engine.webp'
import morseCodeTranslatorImage from '@/assets/Portfolio/MorseCodeTranslator.webp'
import onlineShopImage from '@/assets/Portfolio/online-shop.webp'
import taskFlowImage from '@/assets/Portfolio/TaskFlow.webp'
import telecomPbxImage from '@/assets/Portfolio/Telecom & PBX Solutions Platform.webp'
import weatherImage from '@/assets/Portfolio/Weather.webp'
import type {
  Project,
  ProjectAccent,
  ProjectAccentId,
  ProjectCategory,
  ProjectCategoryId,
} from '@/types/content'

export const projectCategories: ProjectCategory[] = [
  { id: 'applications', label: 'Web applications', shortLabel: 'Applications' },
  { id: 'websites', label: 'Websites', shortLabel: 'Websites' },
  { id: 'tools', label: 'Tools', shortLabel: 'Tools' },
]

export const projectAccents: Record<ProjectAccentId, ProjectAccent> = {
  terracotta: { background: '#d9542f', foreground: '#fff6ee' },
  navy: { background: '#1f3555', foreground: '#f3f0e4' },
  forest: { background: '#244a37', foreground: '#f1f3e8' },
  gold: { background: '#d9a23b', foreground: '#1c1508' },
  coral: { background: '#e57a57', foreground: '#23100a' },
}

export const projects: Project[] = [
  {
    slug: 'vesta-online-fashion-store',
    title: 'VESTA — Online Fashion Store',
    description:
      'Modern e-commerce platform featuring product browsing, cart management, search, filtering, and responsive design.',
    category: 'applications',
    featured: true,
    features: [
      'Product browsing with a focused storefront layout',
      'Cart management flow',
      'Search and category filtering',
      'Responsive design across screen sizes',
    ],
    technologies: ['React', 'Vite', 'Bootstrap', 'JavaScript', 'React Router DOM'],
    link: 'https://mohammad-mesgarzadeh.github.io/online-shop/',
    linkKind: 'live',
    image: onlineShopImage,
    imageAlt:
      'VESTA online fashion store interface showing a product banner, navigation bar, ratings, and product highlights.',
    imageWidth: 1736,
    imageHeight: 800,
    accent: 'terracotta',
  },
  {
    slug: 'linkedin-dataset-search-engine',
    title: 'LinkedIn Dataset Search Engine',
    description:
      'Full-stack search engine for LinkedIn profiles with keyword search, skills and job title filters, pagination, and a PostgreSQL data pipeline.',
    category: 'applications',
    featured: true,
    features: [
      'Keyword search across a LinkedIn profile dataset',
      'Skills and job title filters',
      'Paginated search results',
      'PostgreSQL data pipeline',
    ],
    technologies: [
      'React',
      'TypeScript',
      'Vite',
      'Node.js',
      'Express',
      'Prisma',
      'PostgreSQL',
      'Docker Compose',
    ],
    link: 'https://github.com/mohammad-mesgarzadeh/linkedin-search-engine/tree/main',
    linkKind: 'source',
    image: linkedinSearchEngineImage,
    imageAlt:
      'LinkedIn Dataset Search Engine landing page with a headline, search input, and search button.',
    imageWidth: 2050,
    imageHeight: 800,
    accent: 'navy',
  },
  {
    slug: 'taskflow',
    title: 'TaskFlow — Project Management Platform',
    description:
      'Full-stack Jira-inspired project management app with issue tracking, role-based access, and drag-and-drop Kanban boards.',
    category: 'applications',
    featured: true,
    features: [
      'Issue tracking across projects',
      'Role-based access',
      'Drag-and-drop Kanban boards',
      'Project summary dashboards',
    ],
    technologies: [
      'React',
      'TypeScript',
      'Vite',
      'Tailwind CSS',
      'shadcn/ui',
      'Zustand',
      'TanStack Query',
      'NestJS',
      'Prisma',
      'PostgreSQL',
      'Docker',
    ],
    link: 'https://github.com/mohammad-mesgarzadeh/taskflow',
    linkKind: 'source',
    image: taskFlowImage,
    imageAlt:
      'TaskFlow project management dashboard with issue counts, project cards, and team activity panels.',
    imageWidth: 1829,
    imageHeight: 800,
    accent: 'forest',
  },
  {
    slug: 'admin-panel',
    title: 'Admin Panel',
    description: 'Fully responsive admin dashboard with sidebar and data tables.',
    category: 'applications',
    featured: false,
    features: [
      'Sidebar navigation',
      'Responsive data tables',
      'Dashboard summary cards',
      'Works across desktop and mobile widths',
    ],
    technologies: ['HTML', 'Tailwind CSS', 'JavaScript'],
    link: 'https://mohammad-mesgarzadeh.github.io/admin-panel/',
    linkKind: 'live',
    image: AdminPanelImage,
    imageAlt:
      'Admin dashboard interface with a dark sidebar, summary cards, a recent orders table, and a weekly sales chart.',
    imageWidth: 1756,
    imageHeight: 800,
    accent: 'gold',
  },
  {
    slug: 'telecom-pbx-solutions-platform',
    title: 'Telecom & PBX Solutions Platform',
    description:
      'Professional telecom and PBX website showcasing services, training, and projects.',
    category: 'websites',
    featured: false,
    features: [
      'Services overview layout',
      'Training and project presentation sections',
      'Responsive, right-to-left Persian interface',
      'Motion-assisted section reveals',
    ],
    technologies: ['React', 'TypeScript', 'Tailwind CSS', 'Vite', 'Motion'],
    link: 'https://mohammad-mesgarzadeh.github.io/reza-mesgarzadeh/',
    linkKind: 'live',
    image: telecomPbxImage,
    imageAlt:
      'Persian-language telecom and PBX services website with a hero headline and numeric service highlights.',
    imageWidth: 1746,
    imageHeight: 800,
    accent: 'navy',
  },
  {
    slug: 'ali-asghar-ebrahimi-portfolio',
    title: 'Ali Asghar Ebrahimi Portfolio',
    description:
      'A responsive portfolio website for a civil engineer and project manager, showcasing professional experience, construction projects, technical skills, and engineering expertise.',
    category: 'websites',
    featured: false,
    features: [
      'Professional experience presentation',
      'Construction project showcase',
      'Technical skills and engineering expertise sections',
      'Responsive portfolio layout',
    ],
    technologies: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Motion', 'Lucide React'],
    link: 'https://mohammad-mesgarzadeh.github.io/ali-asghar-ebrahimi-portfolio/',
    linkKind: 'live',
    image: aliAsgharEbrahimiPortfolioImage,
    imageAlt:
      'Dark-themed Persian portfolio landing page for a civil engineer with a bold headline and call-to-action buttons.',
    imageWidth: 1777,
    imageHeight: 800,
    accent: 'coral',
  },
  {
    slug: 'weather-app',
    title: 'Weather App',
    description: 'Real-time weather lookup using a public API with dynamic UI updates.',
    category: 'tools',
    featured: false,
    features: [
      'Real-time weather lookup',
      'Public API integration',
      'Dynamic UI updates',
      'Current conditions display',
    ],
    technologies: ['HTML', 'Tailwind CSS', 'JavaScript'],
    link: 'https://mohammad-mesgarzadeh.github.io/Weather/',
    linkKind: 'live',
    image: weatherImage,
    imageAlt:
      'Dark weather app interface showing a search bar and a forecast card for Tehran at 25 degrees and sunny.',
    imageWidth: 1760,
    imageHeight: 800,
    accent: 'navy',
  },
  {
    slug: 'morse-translator',
    title: 'Morse Translator',
    description: 'Convert text to Morse code and back with audio playback support.',
    category: 'tools',
    featured: false,
    features: [
      'Text to Morse code conversion',
      'Morse code to text conversion',
      'Audio playback support',
      'Dark, matrix-inspired interface',
    ],
    technologies: ['HTML', 'Tailwind CSS', 'JavaScript'],
    link: 'https://mohammad-mesgarzadeh.github.io/Morse-code-translator/',
    linkKind: 'live',
    image: morseCodeTranslatorImage,
    imageAlt:
      'Morse Code Translator interface with a dark green matrix-style background and translation controls.',
    imageWidth: 1773,
    imageHeight: 800,
    accent: 'forest',
  },
]

export const featuredProjects = projects.filter((project) => project.featured)

export function getProjectBySlug(slug: string | undefined): Project | undefined {
  return projects.find((project) => project.slug === slug)
}

export function getCategory(id: ProjectCategoryId): ProjectCategory {
  const category = projectCategories.find((item) => item.id === id)
  if (!category) {
    throw new Error(`Unknown project category: ${id}`)
  }
  return category
}
