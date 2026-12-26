# Mohammad Mesgarzadeh — Portfolio

Personal website of **Mohammad Mesgarzadeh**, Frontend Developer. This repository currently contains **Phase 0 and Phase 1**: a rebuilt static portfolio with dedicated pages for work, services, about, contact, a blog placeholder, and project detail routes.

Live site: [mohammad-mesgarzadeh.github.io/mohammad.Mesgarzadeh](https://mohammad-mesgarzadeh.github.io/mohammad.Mesgarzadeh/)

## Stack

- React 18 + TypeScript (strict)
- React Router 7 (`BrowserRouter`)
- Vite 6 + Tailwind CSS 4
- Motion (subtle reveals with reduced-motion support)
- Lucide icons
- Self-hosted variable fonts: Fraunces, Manrope, JetBrains Mono
- ESLint 9 (flat config) + Prettier

`npm` is the authoritative package manager (`package-lock.json`). Legacy `pnpm` configuration files are left in place but are not the current install path. Do not add a second lockfile.

## Getting started

```bash
npm install
npm run dev
```

Open the URL printed by Vite. In development the site is served from `/`.

```bash
npm run build     # GitHub Pages build, base: /mohammad.Mesgarzadeh/
npm run preview   # preview the GitHub Pages build
npm run build:root # root-domain / custom-domain build, base: /
```

### Scripts

| Script                 | Purpose                                                |
| ---------------------- | ------------------------------------------------------ |
| `npm run dev`          | Start Vite development server                          |
| `npm run build`        | Production build for `/mohammad.Mesgarzadeh/`          |
| `npm run build:root`   | Production build for `/` (local root or custom domain) |
| `npm run preview`      | Preview the built GitHub Pages output locally          |
| `npm run typecheck`    | Run `tsc --noEmit`                                     |
| `npm run lint`         | Run ESLint across the project                          |
| `npm run format`       | Format with Prettier                                   |
| `npm run format:check` | Verify formatting without writing files                |

## Base path and GitHub Pages

`vite.config.ts` resolves the base path from the Vite mode:

- `dev` / `root` → `/`
- default production build (`npm run build`, mode `pages`) → `/mohammad.Mesgarzadeh/`
- `VITE_BASE_PATH` overrides either default at build time (see `.env.example`)

Because this is a client-side SPA on GitHub Pages without per-route HTML files, `public/404.html` catches direct deep-link requests and redirects them to the site entry with the original path, query, and hash preserved. A small inline script in `index.html` restores the URL before React starts. When the base path changes, keep the base constant in `public/404.html` in sync with `vite.config.ts`.

This fallback works for people and preserves shareable URLs, but deep links still receive GitHub Pages' 404 HTTP status until static per-route HTML or prerendering is added in a later phase. Search engines should therefore be treated as primarily indexing the home page for now. `public/sitemap.xml`, canonical links in `index.html` / `src/lib/seo.ts`, and `public/404.html` all use `https://mohammad-mesgarzadeh.github.io/mohammad.Mesgarzadeh`; update them together if a custom domain is adopted.

`public/.nojekyll` is included so GitHub Pages serves the built assets as-is.

## Structure

```text
src/
  app/                 App shell, routes, providers, scroll restoration
  components/
    layout/            Header, mobile dialog menu, theme toggle, footer
    projects/          Project cards and visual frame
    ui/                Shared presentation primitives
  data/                Editable site, profile, project, service, skill data
  features/            Page sections grouped by route (home, projects, about, ...)
  lib/                 cn helper, theme context, SEO metadata hook
  styles/              Design tokens, base styles, fonts, Tailwind entry
  types/               Content model types
public/                Static metadata, favicon, OG cover, sitemap, 404 fallback
```

Legacy files from the earlier Figma export/shadcn scaffold remain under `src/app/components/ui`, `src/app/components/figma`, and root `assets/` for reference. The current app does not import them; they are left untouched and excluded from lint/format where noted in the config files.

## Editing content

- **Site details, navigation, links:** `src/data/site.ts`
- **Bio, principles, workspace image:** `src/data/profile.ts`
- **Projects, categories, accent colours, screenshots:** `src/data/projects.ts`
- **Services and process steps:** `src/data/services.ts`
- **Skills and logos:** `src/data/skills.ts`
- **Default metadata and structured data:** `index.html`
- **Per-route title/description/canonical updates:** `src/lib/seo.ts` and `usePageMeta` calls in each page
- **Social preview image:** `public/og-cover.png` (1200 × 630 PNG)

Project screenshots live in `src/assets/Portfolio/` and the workspace photo in `src/assets/`. When adding projects, provide verified descriptions, public links, dimensions, alt text, and a category.

## Current behaviour and limitations

- **Contact:** the contact page is a client-side email composer. Submitting validates fields and opens the visitor's mail app with a prepared `mailto:` draft. Nothing is sent or stored by the website, and no email-address or personal data is embedded in analytics or third-party scripts.
- **Blog:** the route exists and deliberately shows an honest empty state. No placeholder articles or invented content are published.
- **Theme:** light/dark preference is stored under `mm-theme`; first-time visitors follow the system preference and continue to follow system changes until they use the toggle.
- **Content scope:** only verified profile details, project descriptions, and grounded service descriptions are used. No fabricated experience, clients, testimonials, prices, or statistics are included.
- **Accessibility:** skip link, semantic landmarks, one `h1` per page, keyboard-accessible native mobile menu dialog, visible focus styles, reduced-motion handling, and labelled forms. The main pages were checked with axe-core in light and dark themes.
- **SEO:** complete title/description/canonical/Open Graph/Twitter metadata, Person and WebSite JSON-LD, `robots.txt`, and `sitemap.xml` are in place.

## Deferred to later phases

The following are intentionally not implemented in this static milestone:

- CMS/admin interface, authentication, and media management
- Backend contact/inquiry API, email delivery, spam protection, and persistence
- Database/API services and Dockerized local stack
- Blog publishing workflow and article routes
- Static route generation/prerendering for crawlable deep links
- Production deployment automation, analytics, and monitoring

Any future contact backend or CMS should replace the current honest `mailto:` composer and static data files rather than implying functionality that does not exist.

## Contact

- Email: [m_mesgarzade@yahoo.com](mailto:m_mesgarzade@yahoo.com)
- Alternate email: [mohammadmesgarzadeh8@gmail.com](mailto:mohammadmesgarzadeh8@gmail.com)
- GitHub: [github.com/mohammad-mesgarzadeh](https://github.com/mohammad-mesgarzadeh)
- LinkedIn: [linkedin.com/in/mohammad-mesgarzadeh-a5422837a](https://www.linkedin.com/in/mohammad-mesgarzadeh-a5422837a/)
