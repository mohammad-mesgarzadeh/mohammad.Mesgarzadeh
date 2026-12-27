import type { ProcessStep, Service } from '@/types/content'

export const services: Service[] = [
  {
    id: 'website-development',
    number: '01',
    title: 'Website Development',
    summary: 'Responsive, fast, and accessible websites built from clean, semantic front-end code.',
    deliverables: [
      'Responsive layouts for mobile, tablet, and desktop',
      'Semantic HTML, CSS, and modern JavaScript',
      'Accessible components with clear focus states',
      'Performance-conscious assets and loading behavior',
    ],
    relatedProjectSlugs: ['telecom-pbx-solutions-platform', 'ali-asghar-ebrahimi-portfolio'],
  },
  {
    id: 'web-applications-dashboards',
    number: '02',
    title: 'Web Applications & Dashboards',
    summary:
      'Interactive front-end applications and admin interfaces with clear navigation and structured data views.',
    deliverables: [
      'Dashboard layouts with sidebar navigation',
      'Data tables, search, filters, and pagination',
      'Role-aware interface flows',
      'Structured React and TypeScript components',
    ],
    relatedProjectSlugs: ['taskflow', 'linkedin-dataset-search-engine', 'admin-panel'],
  },
  {
    id: 'ecommerce-interfaces',
    number: '03',
    title: 'E-Commerce Interfaces',
    summary:
      'Product-focused storefront interfaces covering browsing, cart, search, and filtering.',
    deliverables: [
      'Product browsing and detail layouts',
      'Cart management flows',
      'Search and category filtering',
      'Responsive, router-driven navigation',
    ],
    relatedProjectSlugs: ['vesta-online-fashion-store'],
  },
]

export const processSteps: ProcessStep[] = [
  {
    number: '01',
    title: 'Discovery',
    description:
      'We start by understanding what you are building, who it is for, and what the interface needs to achieve.',
  },
  {
    number: '02',
    title: 'Scope & proposal',
    description:
      'The work is broken down into clear pages, features, and technical requirements before implementation begins.',
  },
  {
    number: '03',
    title: 'Development',
    description:
      'Interfaces are implemented with clean, component-based code and checked as each piece comes together.',
  },
  {
    number: '04',
    title: 'Review & testing',
    description:
      'Layouts are reviewed across screen sizes, with attention to responsiveness, accessibility, and interactions.',
  },
  {
    number: '05',
    title: 'Delivery',
    description:
      'The finished front end is handed over with its source code and clear notes on how to run and maintain it.',
  },
  {
    number: '06',
    title: 'Optional support',
    description:
      'If ongoing help is useful after launch, we can agree on a practical support arrangement.',
  },
]
