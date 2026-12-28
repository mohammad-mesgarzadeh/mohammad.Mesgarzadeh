# Mohammad Mesgarzadeh — Portfolio

Personal website of **Mohammad Mesgarzadeh**, Frontend Developer. The repository contains the static portfolio from **Phase 0 and Phase 1** plus the modular contact backend and dual-mode inquiry workflow from **Phase 2**.

Live site: [mohammad-mesgarzadeh.github.io/mohammad.Mesgarzadeh](https://mohammad-mesgarzadeh.github.io/mohammad.Mesgarzadeh/)

The GitHub Pages deployment remains a static Vite build and uses the safe `mailto:` contact workflow. The PHP/MySQL API and Docker stack run separately and are not required for the static site.

## Stack

- React 18 + TypeScript (strict)
- React Router 7 (`BrowserRouter`)
- Vite 6 + Tailwind CSS 4
- Motion (subtle reveals with reduced-motion support)
- Lucide icons
- Self-hosted variable fonts: Fraunces, Manrope, JetBrains Mono
- PHP 8.3+ with PDO and PSR-4 Composer autoloading
- MySQL 8 (InnoDB, `utf8mb4`) with SQL migrations
- Apache with `mod_rewrite`
- Docker Compose: frontend, backend, MySQL, phpMyAdmin
- ESLint 9 (flat config) + Prettier + Vitest/Testing Library
- PHPUnit 11

`npm` is the authoritative frontend package manager (`frontend/package-lock.json`). Composer is the backend package manager (`backend/composer.lock`). The obsolete `pnpm-workspace.yaml` is preserved at `legacy/package-manager/pnpm-workspace.yaml` and is not an active workspace file. Do not add a second frontend lockfile.

## Monorepo structure

```text
mohammad.Mesgarzadeh/
├── frontend/                 React/Vite application (independent npm package)
│   ├── src/                  app, components, data, features, lib, styles, types
│   ├── public/               static public assets, generated media, robots/sitemap
│   ├── tests/                frontend Vitest tests and setup
│   ├── scripts/              prerender + static output verification
│   ├── legacy-assets/        preserved legacy assets/theme (unused by active app)
│   ├── Dockerfile            frontend development container
│   ├── index.html
│   ├── package.json / package-lock.json
│   ├── vite.config.ts / tsconfig.json / vitest.config.ts
│   ├── eslint.config.js / postcss.config.mjs
│   └── .prettierrc / .prettierignore / .dockerignore
├── backend/                  independent PHP 8.3/MySQL REST API and CMS
│   ├── src/                  Controllers, Core, Middleware, Repositories, Services, Support, Validators
│   ├── public/               Apache document root / API front controller
│   ├── bin/                  migrations, baseline import, static export
│   ├── database/             migrations and baseline seed
│   ├── storage/              private logs/media storage
│   ├── tests/                PHPUnit tests
│   ├── composer.json / composer.lock
│   ├── Dockerfile / .dockerignore / phpunit.xml
│   └── .env.example
├── scripts/
│   ├── backup/               backup, verify, restore database/media
│   └── release-check.sh      local release-candidate gate
├── docs/
│   ├── deployment/DEPLOYMENT_RUNBOOK.md
│   ├── release/RELEASE_CHECKLIST.md
│   └── guidelines/Guidelines.md
├── .github/workflows/ci.yml
├── docker-compose.yml
├── .env.example / .gitignore / .dockerignore
├── README.md / LICENSE / ATTRIBUTIONS.md
└── legacy/package-manager/pnpm-workspace.yaml
```

Frontend and backend are independent applications connected at runtime through the REST API (plus the PHP media delivery route). The static exporter is the only build-time bridge: it reads MySQL content and writes generated JSON/media into `frontend/src/data/generated` and `frontend/public`, which the frontend then builds/prerenders without PHP at runtime.

## Getting started (frontend)

```bash
npm --prefix frontend ci
npm --prefix frontend run dev
```

PowerShell:

```powershell
npm --prefix frontend ci
npm --prefix frontend run dev
```

Open the URL printed by Vite. In development the site is served from `/`.

```bash
npm --prefix frontend run build     # GitHub Pages build, base: /mohammad.Mesgarzadeh/
npm --prefix frontend run preview   # preview the GitHub Pages build
npm --prefix frontend run build:root # root-domain / custom-domain build, base: /
```

### Scripts

| Script                 | Purpose                                                |
| ---------------------- | ------------------------------------------------------ |
| `npm --prefix frontend run dev`          | Start Vite development server                          |
| `npm --prefix frontend run build`        | Production build for `/mohammad.Mesgarzadeh/`          |
| `npm --prefix frontend run build:root`   | Production build for `/` (local root or custom domain) |
| `npm --prefix frontend run preview`      | Preview the built GitHub Pages output locally          |
| `npm --prefix frontend run typecheck`    | Run `tsc --noEmit`                                     |
| `npm --prefix frontend run lint`         | Run ESLint across the project                          |
| `npm --prefix frontend run format`       | Format with Prettier                                   |
| `npm --prefix frontend run format:check` | Verify formatting without writing files                |
| `npm --prefix frontend test`             | Run the frontend Vitest suite once                     |
| `npm --prefix frontend run test:watch`   | Run Vitest in watch mode                               |

## Contact modes

The contact form supports two modes selected at frontend build/dev time. Common validation, payload formatting, and `mailto:` composition live in `frontend/src/features/contact/contactValidation.ts`; all HTTP calls live in the typed client `frontend/src/lib/contactApi.ts`.

| Mode     | Selected when                                          | Behaviour                                                                                                                                                                  |
| -------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mailto` | Default when `VITE_CONTACT_MODE` is unset or not `api` | Validates fields and opens the visitor's email app with a prepared draft. No network request, no storage, and no backend dependency. Uses the same honest disclosure copy. |
| `api`    | `VITE_CONTACT_MODE=api`                                | Sends a JSON `POST` to `${VITE_API_BASE_URL}/api/contact` (or `/api/contact` when the base URL is empty). Shows success only after a confirmed successful API response.    |

Frontend contact environment variables:

| Variable              | Default  | Notes                                                                          |
| --------------------- | -------- | ------------------------------------------------------------------------------ |
| `VITE_CONTACT_MODE`   | `mailto` | Set to `api` to enable backend submission.                                     |
| `VITE_API_BASE_URL`   | empty    | API origin, for example `http://localhost:18080`; trailing slashes are removed. |
| `VITE_API_TIMEOUT_MS` | `10000`  | Client timeout, clamped between `1000` and `60000` ms.                         |

These are public build-time values. **Never put secrets, database credentials, or backend-only settings in `VITE_` variables.** `frontend/vite.config.ts` loads only `VITE_`-prefixed values, and Docker Compose passes database credentials only to the backend and MySQL services, never to the frontend.

API-mode behaviour:

- Performs client validation before sending.
- Disables the submit button and guards against duplicate submissions while a request is pending.
- Shows an accessible loading state, success status, and error alert.
- Keeps all entered values on validation, network, rate-limit, or server failure.
- Maps backend field errors back to the form and focuses the first invalid field.
- Never shows success for network errors, timeouts, malformed responses, or non-2xx responses.
- Sends a hidden `website` honeypot field. The backend discards submissions with a non-empty honeypot.

For local API development without Docker:

```bash
# terminal 1: backend on Apache/PHP at http://localhost:18080 with CORS_ALLOWED_ORIGINS
# including http://localhost:4000 (see backend/.env.example)

# terminal 2: frontend in API mode
VITE_CONTACT_MODE=api VITE_API_BASE_URL=http://localhost:18080 npm --prefix frontend run dev
```

Restart the Vite dev server after changing contact environment variables. Restart is also required if you place `VITE_` variables in a local `.env` file.

For a static GitHub Pages build, leave `VITE_CONTACT_MODE` unset so the site stays in `mailto` mode. An API-backed build can be produced with leading `VITE_` environment variables at build time, for example `VITE_CONTACT_MODE=api VITE_API_BASE_URL=https://api.example.com npm --prefix frontend run build:root`, but GitHub Pages itself cannot execute PHP or MySQL.

## Docker development stack

Requirements: Docker Engine with Docker Compose v2.

```bash
cp .env.example .env
docker compose up --build
```

Local URLs:

| Service      | URL / port                         | Notes                                                               |
| ------------ | ---------------------------------- | ------------------------------------------------------------------- |
| Frontend     | <http://localhost:4000>            | Vite dev server with HMR, explicitly injected with API contact mode |
| Backend API  | <http://localhost:18080>            | PHP 8.3 + Apache; document root is `backend/public`                 |
| Health check | <http://localhost:18080/api/health> | Confirms the API and database connection are healthy                |
| phpMyAdmin   | <http://localhost:18081>            | Connects to the internal `mysql` service                            |
| MySQL        | internal `mysql:3306`              | Not published to the host; credentials come from `.env`             |

What happens on startup:

- `mysql` initializes or reuses the persistent `mysql_data` volume and waits for its health check.
- `backend` runs `php bin/migrate.php` and then starts Apache. Migrations are non-destructive and idempotent.
- `frontend` runs `npm ci` during its frontend-context image build and starts Vite with `VITE_CONTACT_MODE=api` and `VITE_API_BASE_URL=http://localhost:${BACKEND_HOST_PORT:-18080}` (derived from `BACKEND_HOST_PORT`).
- Source folders are bind-mounted for live editing. Host `node_modules` and `backend/vendor` are not mounted or overwritten.
- Generated dependency folders and logs remain outside Git.

> **Data loss warning:** `docker compose down -v` (or `docker volume rm` on the project volumes) removes the `mysql_data` volume and permanently deletes all stored contact inquiries. Use `docker compose down` to stop services without removing persisted data.

Useful commands:

```bash
docker compose logs -f backend mysql
docker compose exec backend php bin/migrate.php
docker compose exec backend php vendor/bin/phpunit
docker compose exec frontend npm test
docker compose down
```

Root `.env` values used by Compose:

| Variable                                                 | Purpose                                                     |
| -------------------------------------------------------- | ----------------------------------------------------------- |
| `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`         | Application database name and credentials                   |
| `MYSQL_ROOT_PASSWORD`                                    | MySQL root password for the container                       |
| `CORS_ALLOWED_ORIGINS`                                   | Comma-separated browser origins allowed by the backend API  |
| `MAX_REQUEST_BYTES`                                      | Maximum accepted request body size in bytes (default 65536) |
| `RATE_LIMIT_MAX_ATTEMPTS`, `RATE_LIMIT_WINDOW_SECONDS`   | Contact rate-limit settings                                 |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`            | Placeholders for `bin/seed-admin.php` only; never frontend  |
| `ADMIN_LOGIN_MAX_ATTEMPTS`, `ADMIN_LOGIN_WINDOW_SECONDS` | Admin login rate-limit settings                             |
| `SESSION_IDLE_TIMEOUT`, `SESSION_ABSOLUTE_LIFETIME`      | Admin session timeout settings                              |
| `FRONTEND_HOST_PORT`                                     | Host port for the Vite dev server (default 4000); the backend CORS origins follow it |
| `BACKEND_HOST_PORT`                                      | Host port for the backend API (default 18080); change if reserved/occupied on the host. The frontend derives its browser-visible API URL from it |
| `PHPMYADMIN_HOST_PORT`                                   | Host port for phpMyAdmin (default 18081)                 |

The credentials in `.env.example` are local-development placeholders only. Change them before any shared or public deployment. The root `.env` is for Compose and is gitignored; the backend reads `backend/.env` only when running outside Docker.

## Backend architecture

The backend is a small modular PHP 8.3+ API without a large framework. It uses PDO MySQL, Composer PSR-4 autoloading, a front controller, and centralized exception handling.

```text
backend/
  public/
    index.php              Front controller / bootstrap
    .htaccess              Apache rewrite to index.php, directory listing off
  config/
    contact.php            Allowed service IDs (kept in sync with frontend/src/data/services.ts)
  src/
    Core/                  Config, Database, Request, Response, Router, Application, SessionManager, exceptions
    Controllers/           Contact, health, auth, admin, blog, media, and portfolio controllers
    Middleware/            CorsMiddleware, RateLimitMiddleware, AdminAuthMiddleware, CsrfMiddleware
    Services/              Contact, rate limiting, auth, CMS content, media, and static export services
    Repositories/          Prepared PDO repositories for content, admin, media, and contact data
    Validators/            Request, content, profile, settings, and editor validators
    Support/               Env, ApiResponse, Logger, exporter path guard
  database/
    migrations/            Ordered SQL migration files
    seed/                  Baseline portfolio content manifest
  bin/
    migrate.php            Applies pending migrations and records them
    seed-admin.php         Idempotent first-administrator provisioning CLI
    import-baseline-content.php  One-time baseline content import CLI
    export-static-content.php    Static blog/portfolio/site/media/sitemap/robots exporter
    healthcheck.php        CLI health probe used by Docker
  tests/                   PHPUnit unit and integration tests
  storage/                 Runtime logs and private media storage (ignored except .gitkeep)
```

Request flow for `POST /api/contact`:

1. Apache rewrites the request to `backend/public/index.php`; the front controller hides PHP errors and loads Composer.
2. `Application` assigns a request ID, enforces the body-size limit, and validates the optional `Origin` against CORS settings.
3. The router matches the method and path and returns JSON errors for unknown routes or wrong methods.
4. Rate limiting consumes an attempt in the database-backed bucket for the client IP and `contact` scope.
5. The controller requires `application/json`, decodes a JSON object, and passes it to `ContactService`.
6. `ContactValidator` normalizes and validates fields; the honeypot is discarded before persistence.
7. `ContactRepository` inserts a prepared statement into `contact_messages`.
8. Responses use `ApiResponse` with a consistent envelope and `X-Request-Id` header; `ExceptionHandler` converts exceptions to safe JSON without stack traces or database details.

Backend environment variables (`backend/.env`, see `backend/.env.example`; Docker injects them directly):

| Variable                     | Default                | Purpose                                                                            |
| ---------------------------- | ---------------------- | ---------------------------------------------------------------------------------- |
| `CORS_ALLOWED_ORIGINS`       | empty                  | Comma-separated explicit browser origins; requests without `Origin` are unaffected |
| `DB_HOST`                    | `127.0.0.1`            | MySQL host                                                                         |
| `DB_PORT`                    | `3306`                 | MySQL port                                                                         |
| `DB_DATABASE`                | empty                  | Database name (`DB_NAME` is also accepted as a fallback)                           |
| `DB_USERNAME`                | empty                  | Database user (`DB_USER` is also accepted as a fallback)                           |
| `DB_PASSWORD`                | empty                  | Database password                                                                  |
| `DB_CHARSET`                 | `utf8mb4`              | Connection charset                                                                 |
| `MAX_REQUEST_BYTES`          | `65536`                | Maximum request body bytes; larger requests return JSON `413`                      |
| `RATE_LIMIT_MAX_ATTEMPTS`    | `5`                    | Attempts allowed per client IP and window                                          |
| `RATE_LIMIT_WINDOW_SECONDS`  | `3600`                 | Fixed rate-limit window in seconds                                                 |
| `ADMIN_LOGIN_MAX_ATTEMPTS`   | `5`                    | Login attempts per client IP and per normalized admin account before `429`         |
| `ADMIN_LOGIN_WINDOW_SECONDS` | `900`                  | Login rate-limit window in seconds                                                 |
| `SESSION_NAME`               | `mm_admin_session`     | Admin session cookie name                                                          |
| `SESSION_IDLE_TIMEOUT`       | `1800`                 | Admin session inactivity timeout in seconds                                        |
| `SESSION_ABSOLUTE_LIFETIME`  | `28800`                | Maximum admin session lifetime in seconds                                          |
| `SESSION_COOKIE_SECURE`      | auto (HTTPS)           | Force `Secure` cookies when HTTPS is terminated before PHP                         |
| `SESSION_COOKIE_PATH`        | `/`                    | Session cookie path                                                                |
| `LOG_PATH`                   | `storage/logs/app.log` | Relative paths resolve from `backend/`; falls back to PHP error log                |

## API reference

Base URL in Docker: `http://localhost:18080`. All API responses are JSON with `Content-Type: application/json; charset=utf-8`, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and an `X-Request-Id` header.

Success envelope:

```json
{
  "success": true,
  "data": {},
  "meta": { "requestId": "..." }
}
```

Error envelope:

```json
{
  "success": false,
  "error": {
    "code": "validation_failed",
    "message": "Please correct the highlighted fields.",
    "fields": { "email": "Please enter a valid email address." }
  },
  "meta": { "requestId": "..." }
}
```

`fields` is included for validation failures.

### `POST /api/contact`

Requires `Content-Type: application/json` and a JSON object body. Allowed fields are strictly limited to the ones below; unknown fields are rejected.

| Field     | Required | Rules                                                                               |
| --------- | -------- | ----------------------------------------------------------------------------------- |
| `name`    | Yes      | Text, trimmed/normalized, 2–120 characters                                          |
| `email`   | Yes      | Text, trimmed, valid email format, up to 254 characters                             |
| `subject` | Yes      | Text, trimmed/normalized, 3–200 characters                                          |
| `service` | Yes      | One of `website-development`, `web-applications-dashboards`, `ecommerce-interfaces` |
| `budget`  | No       | Text, trimmed/normalized, up to 120 characters; empty becomes `NULL`                |
| `message` | Yes      | Text, trimmed, line endings normalized, 10–5000 characters                          |
| `website` | No       | Honeypot string; sent as an empty string by the frontend                            |

Single-line fields collapse control characters and repeated whitespace. Messages normalize line endings and remove unsafe control characters while preserving newlines. Invalid JSON, non-object JSON, or an incorrect content type returns `400`. A non-empty `website` honeypot returns `201` without inserting a record.

Successful stored submission — `201 Created`:

```json
{
  "success": true,
  "data": {
    "status": "received",
    "message": "Thanks — your inquiry has been received.",
    "inquiry": { "id": 1, "status": "new" }
  },
  "meta": { "requestId": "..." }
}
```

Honeypot submission — `201 Created` with no `inquiry` object and no database row.

Status codes:

| Status | Code(s)                                                   | Meaning                                                        |
| ------ | --------------------------------------------------------- | -------------------------------------------------------------- |
| `201`  | —                                                         | Accepted; stored inquiries include `data.inquiry`              |
| `400`  | `invalid_content_type`, `invalid_json`, `invalid_payload` | Malformed request or wrong JSON content type                   |
| `403`  | `origin_not_allowed`                                      | `Origin` is not in the configured CORS allowlist               |
| `404`  | `not_found`                                               | Unknown route                                                  |
| `405`  | `method_not_allowed`                                      | Wrong HTTP method; response includes `Allow`                   |
| `413`  | `payload_too_large`                                       | Request body exceeds `MAX_REQUEST_BYTES`                       |
| `422`  | `validation_failed`                                       | Field errors in `error.fields`; `_form` denotes unknown fields |
| `429`  | `rate_limited`                                            | Rate limit exceeded; response includes `Retry-After`           |
| `500`  | `server_error`                                            | Unexpected server/database failure; no internals exposed       |

### `GET /api/health`

Checks the API and a live database connection. Returns `200` with `{ "status": "ok", "database": "ok", "time": "..." }` in `data`. If the database is unavailable it returns `503` with `service_unavailable` and no internal details.

### Public blog endpoints

| Method | Path                | Purpose                                                                             |
| ------ | ------------------- | ----------------------------------------------------------------------------------- |
| `GET`  | `/api/posts`        | Published articles with `?page=1&perPage=9&q=&category=&tag=&featured=&sort=latest` |
| `GET`  | `/api/posts/{slug}` | Published article detail plus `related` articles sharing its category or tags       |
| `GET`  | `/api/categories`   | Public categories with published `postCount`                                        |
| `GET`  | `/api/tags`         | Public tags with published `postCount`                                              |

Only `status = published` articles are ever returned publicly. Drafts and archived articles return `404 not_found`, including when requested by slug. Public payloads omit admin-only fields such as database IDs and status; search matches title, excerpt, and article content. `sort` accepts `latest`, `oldest`, or `updated`; `perPage` is capped at 50. Invalid filters return `422 validation_failed`.

### Admin authentication and management endpoints

All `/api/admin/*` endpoints require a valid PHP admin session and return `401 unauthenticated` otherwise. State-changing authenticated requests (`POST`, `PUT`, `PATCH`, `DELETE`) and logout require a valid `X-CSRF-Token` header.

| Method                      | Path                                                               | Purpose                                                                          |
| --------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| `GET`                       | `/api/auth/csrf`                                                   | Create or return the CSRF token bound to the current session                     |
| `POST`                      | `/api/auth/login`                                                  | Log in with `{ email, password }`; rotates the session and CSRF token            |
| `POST`                      | `/api/auth/logout`                                                 | Destroy the admin session (CSRF required)                                        |
| `GET`                       | `/api/auth/me`                                                     | Return the signed-in administrator (`401` when unauthenticated)                  |
| `GET`                       | `/api/admin/dashboard`                                             | Real MySQL inquiry totals, status distribution, and latest 5 messages            |
| `GET`                       | `/api/admin/messages`                                              | Paginated inbox: `?page=1&perPage=20&status=&q=` (max `perPage=50`)              |
| `GET`                       | `/api/admin/messages/{id}`                                         | Full inquiry detail (`404` when the ID is missing)                               |
| `PATCH`                     | `/api/admin/messages/{id}/status`                                  | Set `status` to `new`, `read`, or `archived` (no permanent deletion)             |
| `GET`                       | `/api/admin/dashboard`                                             | Also includes real article counts, latest published date, and recent updates     |
| `GET`                       | `/api/admin/posts`                                                 | Paginated article list: `?page=1&perPage=20&q=&status=&categoryId=&tagId=&sort=` |
| `POST`                      | `/api/admin/posts`                                                 | Create an article (CSRF required); accepts `draft` or `published` status         |
| `GET`                       | `/api/admin/posts/{id}`                                            | Full article including structured Tiptap JSON content                            |
| `PUT`                       | `/api/admin/posts/{id}`                                            | Update article fields, category, tags, and content (CSRF required)               |
| `PATCH`                     | `/api/admin/posts/{id}/status`                                     | Change status between `draft`, `published`, and `archived`                       |
| `GET`                       | `/api/admin/posts/{id}/preview`                                    | Authenticated preview data for unpublished articles                              |
| `GET`                       | `/api/admin/categories`                                            | List categories with post counts (`?q=`)                                         |
| `POST`                      | `/api/admin/categories`                                            | Create a category (CSRF required)                                                |
| `PUT`                       | `/api/admin/categories/{id}`                                       | Update a category (CSRF required)                                                |
| `DELETE`                    | `/api/admin/categories/{id}`                                       | Delete a category only when no articles use it (otherwise `409`)                 |
| `GET`                       | `/api/admin/tags`                                                  | List tags with post counts (`?q=`)                                               |
| `POST`                      | `/api/admin/tags`                                                  | Create a tag (CSRF required)                                                     |
| `PUT`                       | `/api/admin/tags/{id}`                                             | Update a tag (CSRF required)                                                     |
| `DELETE`                    | `/api/admin/tags/{id}`                                             | Delete a tag and detach it from articles without deleting the articles           |
| `GET`                       | `/api/admin/media`                                                 | Paginated media library listing, search, MIME filter, and sorting                |
| `GET`                       | `/api/admin/media/{id}`                                            | Media metadata, public variants, and article usage references                    |
| `POST`                      | `/api/admin/media`                                                 | Multipart image upload (CSRF required; JPEG/PNG/WebP)                            |
| `PATCH`                     | `/api/admin/media/{id}`                                            | Update media alt text and caption                                                |
| `DELETE`                    | `/api/admin/media/{id}`                                            | Delete unused media (returns `409` when referenced by an article)                |
| `GET`                       | `/media/{token}/{variant}`                                         | Public optimized WebP variant delivery                                           |
| `GET`                       | `/api/projects`                                                    | Published portfolio projects + project categories                                |
| `GET`                       | `/api/projects/{slug}`                                             | Published project detail + next project                                          |
| `GET`                       | `/api/services`                                                    | Active services                                                                  |
| `GET`                       | `/api/skills`, `/api/skill-categories`                             | Active skills grouped by category and public skill categories                    |
| `GET`                       | `/api/experiences`                                                 | Published experience entries                                                     |
| `GET/POST/PUT/PATCH/DELETE` | `/api/admin/projects`, `/api/admin/projects/{id}`, `/status`       | Authenticated project CRUD and status changes                                    |
| `GET/POST/PUT/DELETE`       | `/api/admin/project-categories`                                    | Project category CRUD with in-use protection                                     |
| `GET/POST/PUT/PATCH`        | `/api/admin/services`, `/api/admin/services/{id}`, `/status`       | Service CRUD, stable IDs, contact-usage warning                                  |
| `GET/POST/PUT/DELETE`       | `/api/admin/skills`, `/api/admin/skills/{id}`                      | Skill CRUD                                                                       |
| `GET/POST/PUT/DELETE`       | `/api/admin/skill-categories`                                      | Skill category CRUD with deletion protection                                     |
| `GET/POST/PUT/PATCH/DELETE` | `/api/admin/experiences`, `/api/admin/experiences/{id}`, `/status` | Experience CRUD with date validation                                             |
| `GET`                       | `/api/profile/public`                                              | Public allowlisted profile data (no admin fields)                                |
| `GET`                       | `/api/settings/public`                                             | Public identity, footer, social links, and SEO defaults                          |
| `GET/PUT`                   | `/api/admin/profile`                                               | Authenticated profile management (CSRF on PUT)                                   |
| `GET/PUT`                   | `/api/admin/settings`                                              | Website identity, public contact, footer, social links                           |
| `GET/PUT`                   | `/api/admin/settings/seo`                                          | Global SEO defaults                                                              |
| `GET`                       | `/api/admin/account`                                               | Signed-in administrator + current session limits                                 |
| `POST`                      | `/api/admin/account/password`                                      | Change password (current password + confirmation + CSRF)                         |
| `POST`                      | `/api/admin/account/sessions/revoke`                               | Invalidate all other sessions via auth version bump                              |

The login endpoint returns `200` with `data.admin` (never `password_hash`) and a fresh `csrfToken`. Failed logins always return the same generic `401 invalid_credentials` message whether the email or password is wrong or the account is inactive. More than `ADMIN_LOGIN_MAX_ATTEMPTS` attempts from the same IP or for the same normalized email return `429 rate_limited` with `Retry-After`. Login, logout, and message status endpoints return `403 csrf_invalid` when the CSRF token is missing or invalid.

### CORS

Requests with an `Origin` header must match an entry in `CORS_ALLOWED_ORIGINS` (exact scheme, host, and port) or the API's own host. `OPTIONS` preflight responses use `204`, allow `GET, POST, PUT, PATCH, DELETE, OPTIONS` and `Content-Type, Accept, X-CSRF-Token` headers, and add `Access-Control-Allow-Credentials: true` only for allowed exact origins. Requests without `Origin` (server-to-server or same-origin from some clients) are processed normally. Wildcard origins are never used with credentials.

## Database

Migrations live in `backend/database/migrations/` and are applied in filename order. `bin/migrate.php` creates `schema_migrations` if needed, skips already-recorded files, and runs each SQL file once. Migrations use `CREATE TABLE IF NOT EXISTS` and never drop or recreate existing tables or data. Migration `004_create_blog_tables.sql` adds `categories`, `tags`, `posts`, and `post_tags` as InnoDB/utf8mb4 tables with slug uniqueness and foreign keys. Migration `005_create_media_table.sql` adds the `media` metadata table with unique frontend/public/storage tokens, MIME and timestamp indexes, and JSON variant metadata; binaries remain outside MySQL. Migration `006_create_portfolio_tables.sql` adds `project_categories`, `projects`, `services`, `skill_categories`, `skills`, `experiences`, and `content_imports` (InnoDB/utf8mb4, unique slugs/IDs, foreign keys). Migration `007_profile_settings_account.sql` adds `site_profile`, `site_settings`, and `administrators.auth_version` for profile/settings management and session versioning. Articles are never permanently deleted; archiving retains them, deleting a category in use is refused with `409`, and deleting a tag only detaches it from articles.

Run migrations locally from `backend/`:

```bash
composer install
php bin/migrate.php
```

In Docker, migrations run automatically before Apache starts. Re-running the command is safe.

Schema created by the migrations:

**`contact_messages`**

| Column       | Type                             | Notes                        |
| ------------ | -------------------------------- | ---------------------------- |
| `id`         | `BIGINT UNSIGNED AUTO_INCREMENT` | Primary key                  |
| `name`       | `VARCHAR(120) NOT NULL`          | Normalized sender name       |
| `email`      | `VARCHAR(254) NOT NULL`          | Sender email                 |
| `subject`    | `VARCHAR(200) NOT NULL`          | Inquiry subject              |
| `service`    | `VARCHAR(64) NOT NULL`           | Frontend service ID          |
| `budget`     | `VARCHAR(120) NULL`              | Optional budget notes        |
| `message`    | `TEXT NOT NULL`                  | Normalized message body      |
| `status`     | `ENUM('new','read','archived')`  | Defaults to `new`            |
| `created_at` | `DATETIME NOT NULL`              | UTC timestamp written by PHP |
| `updated_at` | `DATETIME NOT NULL`              | UTC timestamp written by PHP |

Indexes: `(status, created_at)`, `(created_at)`, and `(email)`. Table uses InnoDB and `utf8mb4_unicode_ci`. No seed or fake production messages are included.

**`rate_limit_buckets`**

| Column              | Type                     | Notes                               |
| ------------------- | ------------------------ | ----------------------------------- |
| `rate_key`          | `CHAR(64)` ASCII primary | SHA-256 hash of client IP and scope |
| `window_started_at` | `INT UNSIGNED`           | Unix timestamp for the fixed window |
| `attempts`          | `SMALLINT UNSIGNED`      | Consumed attempts in the window     |

Index on `window_started_at`; expired buckets are cleaned up during rate-limit checks.

**`administrators`**

| Column                | Type                             | Notes                                    |
| --------------------- | -------------------------------- | ---------------------------------------- |
| `id`                  | `BIGINT UNSIGNED AUTO_INCREMENT` | Primary key                              |
| `name`                | `VARCHAR(120) NOT NULL`          | Display name                             |
| `email`               | `VARCHAR(254) NOT NULL`          | Stored lowercase; unique index           |
| `password_hash`       | `VARCHAR(255) NOT NULL`          | `password_hash()` output; never returned |
| `role`                | `VARCHAR(32) NOT NULL`           | Single `admin` role in this phase        |
| `is_active`           | `TINYINT(1) NOT NULL`            | Inactive accounts cannot sign in         |
| `last_login_at`       | `DATETIME NULL`                  | Updated on successful login              |
| `password_changed_at` | `DATETIME NULL`                  | Set on provisioning or rehash            |
| `created_at`          | `DATETIME NOT NULL`              | UTC timestamp                            |
| `updated_at`          | `DATETIME NOT NULL`              | UTC timestamp                            |

Unique email index and an `is_active` index. Table uses InnoDB and `utf8mb4_unicode_ci`. No default or demo administrator is seeded by migrations.

**`schema_migrations`**

Tracks applied migration filenames and UTC application timestamps.

## Testing and quality checks

Frontend:

```bash
npm --prefix frontend test
npm --prefix frontend run lint
npm --prefix frontend run typecheck
npm --prefix frontend run format:check
npm --prefix frontend run build
npm --prefix frontend run build:root
```

The Vitest + jsdom/Testing Library suite covers default `mailto` mode, mailto draft honesty, form validation, API payloads, confirmed success/error states, server field errors, preserved values, and duplicate-submit prevention, plus admin API-client behavior, login and error states, protected routing, session expiry, logout, dashboard loading/empty/error states, message list search/filter/pagination, message detail actions, and static-mode unavailability. Vitest runs files sequentially so the jsdom suite stays deterministic on slower machines.

Backend:

```bash
cd backend
composer validate --strict
php vendor/bin/phpunit
```

PHPUnit uses an in-memory SQLite database for unit/integration tests of the API application, validation, repository, health endpoint, CORS, request limits, honeypot handling, rate limiting, safe error responses, admin login/logout/session expiry/CSRF/login rate limiting, dashboard counts, message listing/search/filtering/pagination/status updates, and authorization checks. Tests require the `pdo_sqlite` PHP extension; production requires `pdo_mysql`, PDO, `mbstring`, and `json` but not `pdo_sqlite`. The Docker backend image includes both so the suite can run inside the container. The MySQL-specific migrations and full MySQL runtime must be verified against the Docker/MySQL 8 stack rather than the SQLite test harness; see [Runtime verification (Phase 3)](#runtime-verification-phase-3) for what was and was not executed locally.

## Runtime verification (Phase 3)

Phase 3 reviewed the Phase 0–2 repository and added targeted hardening plus runtime documentation. Verification used PHP `8.3.32` (with `json`, `mbstring`, `PDO`, `pdo_mysql`, and `pdo_sqlite`), Node `v26.14.0`, npm `11.21.3`, Docker CLI `29.10.2`, and Docker Compose `v5.8.1`.

### Executed locally

| Check                       | Method                                                                           | Result                                                                                                                                                                       |
| --------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PHP syntax                  | `php -l` on all 36 backend PHP files                                             | Passed                                                                                                                                                                       |
| Backend test suite          | `php vendor/bin/phpunit` with SQLite                                             | 31 tests, 158 assertions passed                                                                                                                                              |
| Composer                    | `composer validate --strict`, `composer audit --locked`, optimized autoload dump | Passed; no advisories                                                                                                                                                        |
| Frontend static checks      | `npm --prefix frontend run lint`, `npm --prefix frontend run typecheck`, `npm --prefix frontend run format:check`                      | Passed                                                                                                                                                                       |
| Frontend unit tests         | `npm --prefix frontend test`                                                                       | 21 tests passed                                                                                                                                                              |
| Frontend builds             | `npm --prefix frontend run build` (Pages base) and `npm --prefix frontend run build:root` (root base)                | Passed; expected base paths, no default `localhost:18080` URL, `frontend/public/404.html` copied intact                                                                                |
| Frontend browser regression | Chromium against the Pages build preview                                         | Routes, project details/filters, blog empty state, contact mailto validation, mobile menu, light/dark themes, responsive overflow, keyboard skip link, and axe checks passed |
| HTTP API smoke tests        | PHP built-in server with SQLite (not Apache/MySQL)                               | 565 checks passed: health, contact persistence, validation/400/403/404/405/413/422/429/500/503 responses, CORS, honeypot, rate-limit `Retry-After`, and log redaction        |
| Compose configuration       | `docker compose --env-file .env.example config --quiet`                          | Valid; services, ports, healthchecks, mounts, and environment separation inspected statically                                                                                |

The HTTP smoke suite used an in-process test server and SQLite schema. It verifies application behavior but does **not** validate MySQL 8, InnoDB, Apache, `mod_rewrite`, container networking, or Docker healthchecks.

### Phase 3.2 runtime verification (Docker + actual MySQL 8)

Phase 3.2 ran the stack on the local Docker daemon with actual MySQL `8.0.46` (InnoDB, `utf8mb4_unicode_ci`), Apache, and phpMyAdmin. It also fixed a MySQL healthcheck defect: the original healthcheck used a Unix-socket `mysqladmin ping`, which could report healthy during MySQL's temporary initialization phase before TCP `3306` was accepting connections. The healthcheck now uses a TCP ping against `127.0.0.1:3306` with a 60-second start period and 90 retries so first-time initialization cannot produce a false-positive healthy status.

MySQL was recreated (service-only, without removing named volumes) so the new healthcheck took effect. Before/after comparisons matched: `12` pre-existing `contact_messages` rows with the same content fingerprint, `5` rate-limit buckets, and `2` `schema_migrations` rows.

| Layer / Test                                 | Method                                                                                                           | Result                                                                                                                                                       |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| SQLite backend unit/integration              | `php vendor/bin/phpunit` in the backend container                                                                | `31` tests, `158` assertions passed                                                                                                                          |
| Actual MySQL 8 + API integration             | Dedicated script against the Docker API and MySQL 8                                                              | `946` checks, `0` failures (health, validation, CORS, persistence, rate limiting, lock contention, migration idempotency, DB-unavailable error handling)     |
| Actual MySQL 8 schema                        | Dedicated schema probe against the running container                                                             | `73` checks, `0` failures (InnoDB, `utf8mb4_unicode_ci`, columns/indexes, Unicode/Persian storage, timestamps, migration re-run)                             |
| Migration idempotency after MySQL recreation | `docker compose exec backend php bin/migrate.php` run twice                                                      | Both runs applied `0` migrations (`already applied`); no duplicate rows and no data loss                                                                     |
| Docker containers                            | `docker compose ps` / health checks                                                                              | `backend` healthy, `mysql` healthy, `frontend` running, `phpmyadmin` running; no MySQL startup errors                                                        |
| Apache container                             | Apache `.htaccess`, `mod_rewrite`, directory/private-path isolation, phpMyAdmin                                  | `72` checks, `0` failures                                                                                                                                    |
| Concurrent rate limiting (actual MySQL 8)    | `20` parallel `POST /api/contact` requests from a fresh client IP against configured `5/3600s`                   | `5` accepted (`201`), `15` rate-limited (`429`), `0` other responses; `Retry-After` `3595`–`3599`; bucket `attempts=5`; `5` new rows persisted; no DB errors |
| Frontend unit tests                          | Vitest + jsdom                                                                                                   | `21` tests passed (`3` files)                                                                                                                                |
| Frontend static checks                       | ESLint, TypeScript, Prettier                                                                                     | Passed                                                                                                                                                       |
| Frontend builds                              | GitHub Pages and root production builds                                                                          | Passed                                                                                                                                                       |
| Docker browser QA                            | Playwright Chromium against the Docker frontend                                                                  | `0` failures, `0` console errors; static browser QA also `0` failures                                                                                        |
| Contact form browser tests                   | Playwright against the frontend with real API submission, validation, server-failure, and duplicate-submit cases | Passed                                                                                                                                                       |
| HMR WebSocket                                | HMR client script check                                                                                          | `4` checks, `0` failures                                                                                                                                     |

**Note:** SQLite (PHPUnit) and actual MySQL 8 results are separate verifications. SQLite tests do not substitute for MySQL migrations, InnoDB locking, or prepared-statement behavior, all of which were verified against the running MySQL 8 container.

Reproduce these checks on a Docker-enabled machine:

```bash
# Do not overwrite an existing .env with real credentials.
[ -e .env ] || cp .env.example .env
docker compose up -d --build
docker compose ps
docker compose logs --tail=100 mysql backend frontend
curl -i http://localhost:18080/api/health
```

Run the migration command a second time to confirm idempotence, then inspect the actual MySQL schema:

```bash
docker compose exec backend php bin/migrate.php
docker compose exec backend php bin/migrate.php
docker compose exec mysql sh -c 'mysql -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE" -e "SELECT @@version, @@character_set_server, @@collation_server; SHOW TABLES; SHOW CREATE TABLE contact_messages\G SHOW INDEX FROM rate_limit_buckets; SELECT * FROM schema_migrations;"'
```

API smoke-test examples against the Docker backend:

```bash
curl -i http://localhost:18080/api/health

curl -i -X POST http://localhost:18080/api/contact \
  -H 'Content-Type: application/json' \
  -H 'Origin: http://localhost:4000' \
  --data '{"name":"Runtime Check","email":"runtime-check@example.test","subject":"Phase 3 runtime check","service":"website-development","budget":"","message":"This is a Phase 3 runtime verification inquiry."}'

# Malformed request should return safe JSON, not a stack trace:
curl -i -X POST http://localhost:18080/api/contact \
  -H 'Content-Type: application/json' \
  --data '{"name":'
```

Verify persistence and rate-limit state in MySQL:

```bash
docker compose exec mysql sh -c 'mysql -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE" -e "SELECT id, name, email, service, status, created_at FROM contact_messages ORDER BY id DESC LIMIT 5; SELECT rate_key, window_started_at, attempts FROM rate_limit_buckets;"'
```

- **Environment:** root `.env` is for Compose and is gitignored; keep placeholders in `.env.example`. Database credentials stay on the `backend` and `mysql` services and are never passed to the frontend. `VITE_*` values are public build-time settings only.
- **Startup failures:** check `docker compose ps` and `docker compose logs mysql backend`; the backend waits for the MySQL healthcheck, then runs migrations before starting Apache.
- **Port conflicts:** free `4000`, `18080`, or `18081` (or adjust `FRONTEND_HOST_PORT`, `BACKEND_HOST_PORT`, and `PHPMYADMIN_HOST_PORT`). See [Troubleshooting](#troubleshooting) for common errors.
- **Safe cleanup:** use `docker compose down` to stop containers. Do **not** use `docker compose down -v` unless intentionally deleting the `mysql_data` and `backend_storage` volumes.
- **Shared hosting:** the backend has no Docker, Redis, Node, or external mail-service requirement. See [Shared hosting deployment notes](#shared-hosting-deployment-notes) for document-root, PHP extension, Composer, and reverse-proxy considerations.

## Blog CMS (Phase 5)

### Content sources and modes

The public blog reads content from one of two sources selected at build/dev time by `frontend/src/features/blog/contentSource.ts`:

| Mode     | Selected when                                                                                | Behaviour                                                                                                                                               |
| -------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `api`    | `VITE_BLOG_MODE=api`, or `VITE_API_BASE_URL` is set, or `VITE_CONTACT_MODE=api` (Docker dev) | Calls the PHP/MySQL endpoints `GET /api/posts`, `/api/posts/{slug}`, `/api/categories`, `/api/tags`.                                                    |
| `static` | Default for static/GitHub Pages builds                                                       | Imports `frontend/src/data/generated/blog.json`; performs search, filtering, sorting, pagination, and related-article matching in the browser. No PHP API calls. |

The static JSON file is generated from MySQL by an exporter that includes only published public fields and omits admin, contact, session, and internal columns. The repository ships an empty export so a static build always succeeds and displays an honest empty state until the first article is published.

### Static export workflow (GitHub Pages / static hosting)

```bash
# With the Docker stack running and at least one published article in MySQL:
docker compose exec -T backend php bin/export-static-content.php

# The backend service mounts ./frontend/src/data/generated at /var/www/frontend/src/data/generated,
# so the export is written directly to frontend/src/data/generated/blog.json on the host.
# Custom destinations (--output, --portfolio-output, --site-output, --media-dir, --public-dir)
# must resolve inside the frontend root (FRONTEND_ROOT; /var/www/frontend in Docker).

npm --prefix frontend run build        # builds for /mohammad.Mesgarzadeh/
# or npm --prefix frontend run build:root  for a root/custom-domain deployment
```

The exporter now also copies optimized media variants referenced by published articles into `frontend/src/data/generated/media/{token}/{variant}.webp` and rewrites those URLs to relative `media/...` paths in the exported JSON. The Vite build copies that generated media folder into `frontend/dist/media`, so both the `/mohammad.Mesgarzadeh/` and `/` base paths resolve images through `import.meta.env.BASE_URL`. Only published articles and their referenced media variants are exported; private originals, unused uploads, drafts, archived articles, preview URLs, contact messages, and administrators are never included. The exporter writes both directories atomically.

### Public blog experience

- `/blog` lists published articles with search, category and tag filters, sorting, empty/error/loading states, and pagination.
- `/blog/:slug` renders article detail with reading time, cover image, structured rich content, table of contents, share links, related articles, and `404`-style unavailable state. Draft/archived slugs return the unavailable state and set `noindex`.
- Article pages update title, description, canonical URL, Open Graph/Twitter metadata, and inject `BlogPosting` JSON-LD.
- Structured Tiptap JSON is rendered to React elements directly (no `dangerouslySetInnerHTML`); unsafe link marks are rejected server-side and ignored client-side.

### Admin article management

Routes under the existing authenticated admin area:

| Route                      | Purpose                                                                                                 |
| -------------------------- | ------------------------------------------------------------------------------------------------------- |
| `/admin/posts`             | Article list with server-side search, status/category/tag filters, sorting, pagination, and row actions |
| `/admin/posts/create`      | Create form with Tiptap editor, slug generation, metadata, category/tags, draft/publish actions         |
| `/admin/posts/:id/edit`    | Edit form with unsaved-changes warning, status transitions, preview link                                |
| `/admin/posts/:id/preview` | Authenticated preview (noindex) of any status before publishing                                         |
| `/admin/categories`        | Category management (create, edit, delete with in-use protection)                                       |
| `/admin/tags`              | Tag management (create, edit, delete detached from articles)                                            |

The reusable `ArticleEditor` component is built with Tiptap (StarterKit, Underline, Link, Image, Placeholder, Table, CodeBlockLowlight with lowlight) and provides a keyboard-accessible toolbar for headings, inline formatting, lists, quotes, code blocks, links (URL panel), images (URL + alt), tables, horizontal rules, undo/redo, plus word/character/reading-time feedback. Server-side validation still re-checks every submitted Tiptap document against an allowlist of nodes and marks, URL schemes, limits, and nesting.

### Blog environment variables

| Variable                 | Default                                              | Notes                                                              |
| ------------------------ | ---------------------------------------------------- | ------------------------------------------------------------------ |
| `VITE_BLOG_MODE`         | derived                                              | Explicitly `static` or `api`; otherwise derived from API settings. |
| `VITE_API_BASE_URL`      | empty                                                | API origin for dynamic mode, for example `http://localhost:18080`.  |
| `BLOG_EXPORT_PATH`       | `<frontend root>/src/data/generated/blog.json` | Relative values resolve inside `FRONTEND_ROOT`; overridable with `--output` (must stay inside the frontend root). |
| `MAX_POST_REQUEST_BYTES` | `262144`                                             | Larger request limit for `/api/admin/posts` JSON documents only.   |

`MAX_REQUEST_BYTES` still applies to all other endpoints. `MAX_POST_REQUEST_BYTES` must be greater than or equal to it.

## Phase 7.1 — Dynamic Service and Contact Integration

The contact form now uses the CMS service list as its single source of truth in both runtime modes:

- **Dynamic API mode:** the frontend loads active services from `GET /api/services` through the shared portfolio provider. The contact backend validates submitted service IDs against active rows in the MySQL `services` table; arbitrary IDs and inactive/deactivated services return `422` with a `service` field error.
- **Static mode:** the frontend reads active services from exported `portfolio.json`; mailto mode uses the same service labels and remains fully client-side.
- Existing service IDs are immutable and historical `contact_messages` records are preserved even after a service is deactivated. Services are deactivated, never hard-deleted.
- If the service list is loading, unavailable, or has no active services, the contact form shows a clear loading/error/unavailable state and does not allow an invalid submission.
- Contact rate limiting and anti-spam behavior are unchanged.

## Phase 8 — Profile, Website Settings, SEO & Account Management

### Public profile and settings model

- `site_profile` stores a single current profile: full name, professional title, short/detailed biography, location, optional Media Library avatar reference (with legacy relative asset fallback), public contact email, and resume URL.
- `site_settings` stores JSON values under explicit keys: `identity` (website name/description, logo/favicon media references, footer description/links, copyright, public contact email), `seo` (default title/description, OG image, OG site name, Twitter card, canonical origin, indexability), and `social_links`.
- `administrators.auth_version` tracks session validity.
- No public endpoint or static export includes administrator email, password hashes, session data, CSRF tokens, private settings, or internal filesystem paths. Administrator login credentials are independent from public contact email.

### Admin pages

- `/admin/profile` — profile form, avatar selection through the existing MediaPicker, social links editor, resume URL, validation feedback, and live profile preview.
- `/admin/settings` — website identity, logo/favicon selection, footer description/links/copyright, public contact email, and social links. Only typed, allowlisted fields are accepted; raw HTML/CSS/JS is rejected.
- `/admin/settings/seo` — default title/description with length counters, OG image picker/preview, Twitter card, canonical origin, search result preview, and an explicit confirmation step before switching the public site to noindex.
- `/admin/account` — current password/new password/confirmation with visibility toggles, password requirements, session limits, revoke-other-sessions confirmation, and sign-out action.

### Public content and SEO behavior

The existing public layout is wrapped by the shared site/portfolio content provider:

- Dynamic mode loads `GET /api/profile/public` and `GET /api/settings/public`.
- Static mode reads exported `frontend/src/data/generated/site.json` without calling PHP.
- Header branding/logo, footer description/links/social icons/copyright, hero/about content and avatar, contact details, and social links all consume the same managed values.
- `usePageMeta` applies global SEO defaults from settings (title, description, OG image/site name, Twitter card, canonical origin, indexability) while preserving per-page overrides, article/project-specific metadata, admin noindex, and not-found noindex. Metadata is upserted without duplicate tags.
- Favicon is updated from managed settings when loaded.

### Account security and session revocation

- Password changes require the authenticated administrator, CSRF, current-password verification with `password_verify()`, a new password of 12–128 characters, confirmation matching, and rejection of the same password. Passwords are hashed with `PASSWORD_DEFAULT`, never logged, and never returned.
- Password changes and explicit session revocation increment `administrators.auth_version`, rotate the current PHP session ID and CSRF token, and update the current session version so it stays active. Every other session carrying the old version is rejected on the next protected request (including `/api/auth/me`).
- Logout still destroys the current session; no JWT or additional role system was introduced.

### Static site export, sitemap, and robots

The existing exporter now also writes `frontend/src/data/generated/site.json` atomically alongside `blog.json` and `portfolio.json` using the shared media pass. It contains only the safe public profile, identity, SEO defaults, and social links, with referenced media URLs rewritten to relative static paths.

The exporter also regenerates `frontend/public/sitemap.xml` and `frontend/public/robots.txt`:

- Sitemap includes fixed public routes, published projects, and published blog articles; it excludes admin, drafts, archived content, and private endpoints, and adds no invented `lastmod` dates.
- Robots follows the `indexable` SEO setting: enabled produces `Allow: /` with the canonical sitemap URL; disabled produces `Disallow: /`. The admin UI requires explicit confirmation before saving noindex.
- Both exports preserve the configured canonical origin/base path and are tested for `/mohammad.Mesgarzadeh/` and `/` static builds.

## Portfolio Content CMS (Phase 7)

### Modules and database model

Phase 7 moves public projects, services, skills, and experience into MySQL while preserving the original TypeScript content as the baseline source:

- **Projects:** `projects` with unique slug, short/long descriptions, category, feature list, technology list, GitHub URL, live URL, cover image reference, alt text/dimensions, accent, featured flag, draft/published/archived status, display order, SEO metadata, and `is_imported`.
- **Project categories:** `project_categories` with stable IDs (`applications`, `websites`, `tools`), labels, short labels, and display order. Categories in use cannot be deleted.
- **Services:** `services` with stable service IDs (`website-development`, `web-applications-dashboards`, `ecommerce-interfaces`), number, title, summary, optional detailed description, controlled icon identifier, deliverables, related project slugs, display order, and active status. Services are never deleted; they are deactivated. Historical contact inquiry references are counted and warned about before deactivation.
- **Skills:** `skill_categories` + `skills` with unique slug, category, optional icon/logo asset, featured flag, active flag, and display order. Categories containing skills cannot be deleted.
- **Experience:** `experiences` with role title, organization, employment type, location, description, start/end dates, current-position flag, technologies, display order, and draft/published/archived status. Date ranges are validated server-side; current roles cannot include an end date.
- **Import tracking:** `content_imports` records the one-time `portfolio-baseline-v1` import so repeated CLI runs skip and never overwrite administrator edits.

### Initial baseline import

The existing content from `frontend/src/data/projects.ts`, `services.ts`, and `skills.ts` was extracted into the versioned manifest `backend/database/seed/portfolio-baseline.json`. Existing project/skill images were copied to `frontend/public/portfolio/` and `frontend/public/skills/` so their visual content is preserved. The manifest contains 3 project categories, 8 projects, 3 services, 3 skill categories, 12 skills, and **0 experiences** (no employment history was fabricated).

Import command:

```bash
docker compose exec -T backend php bin/import-baseline-content.php
```

The importer runs in a transaction, inserts only missing baseline rows, sets `is_imported=1`, records completion in `content_imports`, and reports created/skipped counts. A second run returns `status: skipped` and never modifies administrator-edited data. This is a one-time initialization, not a synchronization operation.

### Admin management

- `/admin/projects`, `/admin/projects/create`, `/admin/projects/:id/edit` — searchable/filterable project list, cover selection through the shared MediaPicker, features/technologies, links, SEO fields, featured/display order, and draft/published/archived actions.
- `/admin/services`, `/admin/services/create`, `/admin/services/:id/edit` — stable service IDs (locked after creation), controlled icon selector, deliverables/related projects, active toggle with contact-message warning.
- `/admin/skills`, `/admin/skills/create`, `/admin/skills/:id/edit`, `/admin/skill-categories` — skill CRUD with category assignment and skill-category CRUD with in-use deletion protection.
- `/admin/experience`, `/admin/experience/create`, `/admin/experience/:id/edit` — real experience records with date validation, current-position toggle, featured ordering, visibility/status, and safe delete confirmation.
- Admin navigation now includes Projects, Services, Skills, and Experience alongside existing Blog/Media modules.
- Dashboard API and UI now show real portfolio counts and latest content updates (projects total/published/draft/archived, active services, total skills, experience counts) with honest empty states.

### Public dynamic/static integration

The public layout is wrapped in `PortfolioContentProvider`:

- **Dynamic API mode:** fetches `/api/projects`, `/api/services`, `/api/skills`, `/api/skill-categories`, and `/api/experiences`. Only published/active/visible records are returned.
- **Static GitHub Pages mode:** reads exported `frontend/src/data/generated/portfolio.json` with the same normalized shape. No PHP requests are made.
- Homepage featured projects, projects list/detail, services page/preview, skills section, and the About experience timeline all consume this provider. Unknown project slugs continue to render the existing NotFound page. With zero published experiences, the About page displays an honest empty state.

### Static portfolio export

The existing `StaticContentExporter` and `bin/export-static-content.php` were extended to write both `frontend/src/data/generated/blog.json` and `frontend/src/data/generated/portfolio.json` using a single atomic media export pass:

```bash
docker compose exec -T backend php bin/export-static-content.php
npm --prefix frontend run build        # or npm --prefix frontend run build:root
```

The portfolio export includes only published projects, active services, active skills, and published experiences, plus schema version, generated timestamp, project/skill categories, and required media metadata. Drafts, archived entries, inactive services/skills, admin data, contact messages, and private fields are excluded. Referenced project/skill media URLs are rewritten to relative static paths and only their public variants are copied. Baseline project/skill assets are served from Vite `frontend/public/` for both `/mohammad.Mesgarzadeh/` and `/` base paths.

### Media Library integration

Project covers use the existing Phase 6 MediaPicker and safe media paths. Media usage detection now includes project cover URLs and skill icon references in addition to blog covers and Tiptap image nodes; deleting an asset used by a project/skill returns HTTP `409` with usage details. Existing blog media behavior remains intact.

## Media Library (Phase 6)

### Architecture and storage

The Media Library is an authenticated image library backed by MySQL 8 and an external, non-public storage directory:

- `backend/database/migrations/005_create_media_table.sql` creates the `media` table (InnoDB, utf8mb4, unique `public_token` and `storage_key`, indexed MIME/filename/timestamp columns, JSON `variants_json`).
- Binary files are stored under `backend/storage/media/{public_token}/` with random 32-character hex tokens: `original.webp` (private original re-encode), `thumb.webp` (max 320 px), `medium.webp` (max 640 px), `large.webp` (max 1200 px). The original upload filename is never used as a storage path.
- `backend/storage` is outside the Apache document root (`backend/public`), so files cannot be executed directly. Public delivery only serves the allowlisted `thumb`, `medium`, and `large` variants through `GET /media/{token}/{variant}`.
- `MediaStorage` writes files atomically (temporary file + rename), uses restrictive permissions, validates tokens against a strict hex pattern, and cleans up directories when database transactions fail.
- Only metadata is stored in MySQL; image binaries are never stored in the database.
- `post-media` references are derived without changing existing article data: usage detection inspects `posts.cover_image_url` and Tiptap image nodes (`src` / `mediaToken`) across all post statuses.

### Upload security and image processing

`POST /api/admin/media` accepts multipart form-data with one or more image files (field `files[]` or `file`). It requires an administrator session and valid CSRF token. No public upload endpoint exists.

Supported formats: **JPEG, PNG, WebP** only. SVG, PHP, HTML, executables, and arbitrary documents are rejected.

Validation is performed server-side using PHP file-info MIME detection, extension-to-MIME consistency, `getimagesize` decoding checks, image dimension and pixel caps, memory estimates, PHP upload error codes, and GD decode checks. Client-provided MIME types are never trusted. Limits are configurable through environment variables:

| Limit                | Environment variable    | Default                                  |
| -------------------- | ----------------------- | ---------------------------------------- |
| Per-file size        | `MEDIA_MAX_FILE_BYTES`  | 5 MB                                     |
| Maximum width        | `MEDIA_MAX_WIDTH`       | 8000 px                                  |
| Maximum height       | `MEDIA_MAX_HEIGHT`      | 8000 px                                  |
| Maximum total pixels | `MEDIA_MAX_PIXELS`      | 40 megapixels                            |
| Maximum batch size   | `MEDIA_MAX_BATCH_FILES` | 10 files                                 |
| Batch request limit  | `MEDIA_MAX_BATCH_BYTES` | 50 MB                                    |
| WebP quality         | `MEDIA_WEBP_QUALITY`    | 82                                       |
| Storage root         | `MEDIA_STORAGE_PATH`    | `storage/media` (relative to `backend/`) |

`ImageProcessor` uses native GD with WebP support (`--with-jpeg --with-webp`), applies JPEG EXIF orientation where the EXIF extension is available, strips metadata by re-encoding, preserves PNG/WebP transparency, keeps aspect ratio, never upscales smaller images, and rejects processing with an explicit error when WebP/GD support is missing or memory estimates exceed PHP's memory limit.

### Media API endpoints

| Method   | Path                       | Purpose                                                                          |
| -------- | -------------------------- | -------------------------------------------------------------------------------- |
| `GET`    | `/api/admin/media`         | Paginated list: `?page=1&perPage=24&search=&mimeType=&sort=` (max `perPage=100`) |
| `GET`    | `/api/admin/media/{id}`    | Media metadata, variants, and usage references                                   |
| `POST`   | `/api/admin/media`         | Multipart upload (authenticated, CSRF required)                                  |
| `PATCH`  | `/api/admin/media/{id}`    | Update `altText`/`alt_text` and `caption` (CSRF required)                        |
| `DELETE` | `/api/admin/media/{id}`    | Delete unused media; returns `409 media_in_use` when referenced                  |
| `GET`    | `/media/{token}/{variant}` | Public optimized WebP variant delivery (`thumb`, `medium`, `large`)              |

Deletion protection checks every post (published and unpublished). A referenced image returns HTTP `409` with an error field explaining which articles use it; the image record, files, and article content are left untouched. Deleting an unused image removes its metadata row and storage directory. Existing external image URLs and existing article JSON remain valid.

### Admin Media Library and picker

- `/admin/media` provides a responsive image grid, search, MIME filter, sorting, pagination, multi-file uploads via file picker or drag-and-drop, per-file progress feedback, metadata actions, copy-public-URL, and honest loading/empty/error states.
- `/admin/media/:id` shows the large preview, dimensions, file size, format, dates, editable alt text and caption, usage warnings, and safe deletion confirmation. Deletion is disabled while `usage` is non-empty.
- The reusable `MediaPicker` dialog supports searching, filtering, pagination, previewing, selecting existing images, and uploading a new image directly from the picker. It is shared by the Tiptap editor and the article featured-image selector.
- Tiptap keeps existing image URL insertion and adds a **Choose from Media Library** action. Inserted image nodes store a root-relative `/media/{token}/large` URL plus stable `mediaId`/`mediaToken`, alt text, and optional width/height attributes. `EditorContentValidator` accepts these validated attributes and continues to reject unsafe URLs, arbitrary HTML, and invalid node types.
- The article form's featured image selector uses the same picker, previews the chosen image, supports changing or clearing it, and preserves external cover URL compatibility.

### Static GitHub Pages media

The existing `StaticContentExporter` was extended rather than duplicated. On export, it rewrites referenced media URLs in cover images and Tiptap image nodes, emits a `media` metadata array in `blog.json`, and copies only the referenced public variants into the generated media directory. The Vite build copies that folder into `frontend/dist/media`; both `/mohammad.Mesgarzadeh/` and `/` base paths were verified with the built static output. No PHP API is called in static mode, and no private originals or unreferenced files are exported.

### Docker/PHP requirements

The backend image installs `gd` (with PNG/JPEG/WebP), `exif`, `fileinfo`, and the existing PDO extensions, enables Apache rewrite/headers, and sets PHP upload limits suitable for media uploads (`upload_max_filesize=6M`, `post_max_size=55M`, `memory_limit=256M`). Rebuild the backend image after changing PHP extensions or Dockerfile configuration:

```bash
docker compose build backend
docker compose up -d backend
docker compose exec -T backend php bin/migrate.php
```

On shared hosting, PHP 8.3+ with GD WebP support, fileinfo, EXIF, PDO MySQL, writable `backend/storage/media`, and non-public storage outside the web root are required. No cloud storage/CDN is introduced.

## Administration (Phase 4)

The admin area is a real PHP-session-protected interface for reviewing contact inquiries. It lives under `/admin` and is intentionally separate from the public site layout (no public header or footer).

### Architecture

- **Backend:** `SessionManager`, `AdminRepository`, `AdminAuthService`, `AdminAuthMiddleware`, `CsrfMiddleware`, `AuthController`, `AdminDashboardController`, `AdminMessageController`, and `MessageQueryValidator`. The existing `Router` supports path parameters and `PATCH`.
- **Frontend:** feature modules under `frontend/src/features/admin/`:
  - `api/` — single typed fetch client with `credentials: 'include'`, in-memory CSRF handling, and consistent error mapping.
  - `auth/` — auth context/provider, protected route guard, login page, and auth service.
  - `dashboard/` — dashboard hook, stat cards, status distribution, recent inquiries.
  - `messages/` — list and detail pages, hooks, table/mobile list, status badge, pagination.
  - `layout/` — responsive sidebar, top bar with breadcrumbs/account menu, custom accessible mobile drawer, admin not-found page.
  - `ui/` and `utils/` — shared admin states, heading, status badge, and formatting helpers.
- No new state-management or data-fetching dependency was added; the admin UI uses React context and focused hooks.

### Authentication flow and sessions

1. The frontend calls `GET /api/auth/csrf` (credentials included) and keeps the token in memory — never in `localStorage`.
2. `POST /api/auth/login` sends the token in `X-CSRF-Token` and the credentials as JSON.
3. On success the server verifies the bcrypt hash with `password_verify()`, rehashes with `password_needs_rehash()` when needed, updates `last_login_at`, regenerates the session ID, records the admin ID and timestamps, and rotates the CSRF token.
4. Every admin request validates the session in MySQL, applies the inactivity timeout (`SESSION_IDLE_TIMEOUT`, rolling) and absolute lifetime (`SESSION_ABSOLUTE_LIFETIME`), and clears auth state when expired or if the account is deactivated.
5. The session cookie is `HttpOnly`, `SameSite=Lax`, path `/`, no `Domain`, and `Secure` automatically over HTTPS (or when `SESSION_COOKIE_SECURE=true`).
6. The frontend treats any `401` on an authenticated call as session expiry, clears client state, and returns to login with an explanation. Protected API routes enforce authentication independently of the frontend router.

### Provisioning the first administrator

Administrators are created only from the trusted CLI; there is no public registration endpoint.

```bash
# Docker: variables are passed only to this one-off exec, never to frontend builds
docker compose exec -e ADMIN_NAME="Portfolio Admin" \
  -e ADMIN_EMAIL="you@example.com" \
  -e ADMIN_PASSWORD="a-long-unique-passphrase" \
  backend php bin/seed-admin.php

# Outside Docker (reads ADMIN_* from backend/.env or the shell)
cd backend && php bin/seed-admin.php
```

- Requires a valid email, a name of 2–120 characters, and a password of at least 12 characters.
- If the email already exists, the command reports that and exits without changing anything — it never silently resets a password.
- Passwords are hashed with `password_hash()`; the command never prints or logs credentials.
- Run `php bin/migrate.php` first so the `administrators` table exists.

### Local access URLs

| Area        | URL                                         |
| ----------- | ------------------------------------------- |
| Admin login | `http://localhost:4000/admin/login`         |
| Dashboard   | `http://localhost:4000/admin/dashboard`     |
| Messages    | `http://localhost:4000/admin/messages`      |
| Message     | `http://localhost:4000/admin/messages/{id}` |
| API         | `http://localhost:18080`                     |
| phpMyAdmin  | `http://localhost:18081`                     |

`/admin` redirects to `/admin/dashboard`. Unauthenticated or expired sessions are redirected to `/admin/login`; authenticated users visiting login are sent to the dashboard; unknown admin routes show an admin not-found state.

### Dashboard and inquiry management

- The dashboard reads real MySQL aggregates only: total, new, read, and archived counts, a status distribution, the latest inquiry timestamp, and the five most recent inquiries. Empty databases show honest zeros and empty states — no analytics, visitor counts, revenue, or activity logs are invented.
- The inbox supports search (name, email, subject, message), status filters, pagination (default 20, maximum 50, stable `created_at DESC, id DESC` ordering), explicit page-size choices, refresh, loading skeletons, empty states, and error states with retry.
- Message details show all submitted fields plus a `mailto:` reply link (no automatic email is sent). Actions are "Mark as read" and "Archive" (with confirmation); nothing is permanently deleted in this phase.
- Message content is rendered as React text nodes only — never raw HTML.
- Authenticated API responses remain `Cache-Control: no-store`; admin pages set `noindex`.

### Static GitHub Pages compatibility

On GitHub Pages the API is not available, so the admin UI does not pretend to work. When neither `VITE_API_BASE_URL` nor `VITE_CONTACT_MODE=api` is configured for the build, admin routes show an explicit "Administration is unavailable in this static deployment" panel, make no auth requests, and never display sample data. No administrator credentials or secrets are ever placed in `VITE_*` variables.

### Phase 4 verification (executed)

| Check                                 | Method                                                                                      | Result                                                                 |
| ------------------------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Backend PHPUnit (SQLite)              | `php vendor/bin/phpunit` in the backend container                                           | 56 tests, 311 assertions passed                                        |
| Real MySQL 8 + HTTP admin integration | Dedicated script against the Docker API, PHP sessions, cookies, CSRF, and MySQL             | 65 checks, 0 failures                                                  |
| Migration idempotency (MySQL 8)       | `php bin/migrate.php` twice after adding `003_create_administrators.sql`                    | First run applied 1; second applied 0; existing tables/data untouched  |
| Admin provisioning CLI (MySQL 8)      | `bin/seed-admin.php` twice with env variables, then validation with missing env             | Created once; second run made no changes; missing env exits non-zero   |
| Frontend unit tests                   | `npm --prefix frontend test` (Vitest, 7 files)                                                                | 52 tests passed                                                        |
| Frontend static checks                | `npm --prefix frontend run lint`, `npm --prefix frontend run typecheck`, `npm --prefix frontend run format:check`                                 | Passed                                                                 |
| Frontend builds                       | `npm --prefix frontend run build` and `npm --prefix frontend run build:root`                                                    | Passed                                                                 |
| Browser QA (Chromium)                 | Login, dashboard, messages, search, filters, detail, mobile layout, dark theme, public site | Passed with zero failed checks and zero unexpected console/page errors |

### Administration troubleshooting

- **Sign-in returns `429 rate_limited`:** wait for `Retry-After` (default window 900 seconds) or adjust `ADMIN_LOGIN_MAX_ATTEMPTS` / `ADMIN_LOGIN_WINDOW_SECONDS`. The limiter tracks both the client IP and the normalized account email; `X-Forwarded-For` is not trusted.
- **`403 csrf_invalid`:** refresh the page; the client refetches `/api/auth/csrf` and retries once. Ensure the browser accepts the `mm_admin_session` cookie and the exact origin is in `CORS_ALLOWED_ORIGINS`.
- **Cannot sign in with the right password:** confirm `bin/seed-admin.php` was run with the intended email and that `is_active = 1`. The CLI intentionally does not reset existing passwords.
- **Admin page says the backend is unavailable:** the frontend build has no API configured. Set `VITE_API_BASE_URL` (and `VITE_CONTACT_MODE=api`) for local/shared hosting; GitHub Pages intentionally stays in unavailable mode.
- **Session ends quickly or immediately:** check `SESSION_IDLE_TIMEOUT`, `SESSION_ABSOLUTE_LIFETIME`, and, behind HTTPS, confirm `SESSION_COOKIE_SECURE=true` is set only when HTTPS is actually served.

## Security

- All SQL uses PDO prepared statements with emulated prepares disabled on MySQL.
- Input is validated against strict allowed fields, allowed service IDs, UTF-8, and length limits; request bodies are size-limited.
- Rate limiting is database-backed (shared-hosting friendly, no Redis), stores only a SHA-256 hash of the client IP and scope, and returns `429` with `Retry-After`. It uses `REMOTE_ADDR` and intentionally does not trust `X-Forwarded-For`.
- The hidden honeypot field quietly discards bot submissions without storing them.
- CORS is restricted to configured origins plus the API host; preflight methods and headers are limited.
- Errors never expose stack traces, SQL, PDO messages, or credentials. Unexpected exceptions are logged server-side, and normal logs contain only request/inquiry IDs, not submitted message content.
- `.env` files, backend logs, `vendor/`, `node_modules/`, and build output are gitignored; only placeholder examples are committed.
- No external email or SMTP provider is integrated; inquiries are stored in MySQL and replies are manual.

## Shared hosting deployment notes

The static frontend can stay on GitHub Pages in `mailto` mode with no backend. To host the API on shared PHP/MySQL hosting:

1. Upload the backend outside a public static folder and install production Composer dependencies (`composer install --no-dev --optimize-autoloader`).
2. Point the domain or subdomain document root to `backend/public` so only the front controller and `.htaccess` are web-accessible. The rest of `backend/`, including `.env`, logs, and migrations, must not be web-accessible.
3. Ensure PHP 8.3+ with `pdo_mysql`, `mbstring`, and `json` is enabled, `mod_rewrite`/`AllowOverride` is available (or translate `.htaccess` to server config), and `backend/storage/logs` is writable by PHP.
4. Create a MySQL 8 database and least-privilege application user, then copy `backend/.env.example` to `backend/.env` and set `DB_*`, `CORS_ALLOWED_ORIGINS`, and log/rate-limit settings. Do not commit `.env`.
5. Run `php bin/migrate.php` from the backend directory over SSH/CLI, or run the equivalent SQL migrations once through the hosting database tool. Update the frontend build with `VITE_CONTACT_MODE=api` and `VITE_API_BASE_URL=https://api.your-domain.example`.
6. Configure HTTPS, confirm `GET /api/health` returns `200`, and submit a test inquiry. Provision the first administrator with `php bin/seed-admin.php` (or set `ADMIN_*` in `backend/.env`) and manage inquiries at your frontend's `/admin` route.

Because rate limiting is per `REMOTE_ADDR`, deployments behind a reverse proxy may see the proxy's address for all visitors unless the proxy/hosting layer is configured appropriately. If the host disallows `.htaccess` options, move the rewrite rules into the virtual-host configuration.

## Base path and GitHub Pages

`frontend/vite.config.ts` resolves the base path from the Vite mode:

- `dev` / `root` → `/`
- default production build (`npm --prefix frontend run build`, mode `pages`) → `/mohammad.Mesgarzadeh/`
- `VITE_BASE_PATH` overrides either default at build time (see `.env.example`)

Because this is a client-side SPA on GitHub Pages without per-route HTML files, `frontend/public/404.html` catches direct deep-link requests and redirects them to the site entry with the original path, query, and hash preserved. A small inline script in `index.html` restores the URL before React starts. When the base path changes, keep the base constant in `frontend/public/404.html` in sync with `frontend/vite.config.ts`.

This fallback works for people and preserves shareable URLs, but deep links still receive GitHub Pages' 404 HTTP status until static per-route HTML or prerendering is added in a later phase. Search engines should therefore be treated as primarily indexing the home page for now. `frontend/public/sitemap.xml`, canonical links in `index.html` / `frontend/src/lib/seo.ts`, and `frontend/public/404.html` all use `https://mohammad-mesgarzadeh.github.io/mohammad.Mesgarzadeh`; update them together if a custom domain is adopted.

`frontend/public/.nojekyll` is included so GitHub Pages serves the built assets as-is.

## Structure

```text
frontend/src/
  app/                 App shell, routes, providers, scroll restoration
  components/
    layout/            Header, mobile dialog menu, theme toggle, footer
    projects/          Project cards and visual frame
    ui/                Shared presentation primitives
  data/                Editable site, profile, project, service, skill data and generated static JSON
  features/            Page sections grouped by route (home, projects, about, blog, admin/blog, ...)
  lib/                 API client, cn helper, theme context, SEO metadata hook
  styles/              Design tokens, base styles, fonts, Tailwind entry
  types/               Content model types
frontend/public/       Static metadata, favicon, OG cover, sitemap, robots, media, 404 fallback
frontend/scripts/      Prerender and static output verification scripts
frontend/tests/        Frontend Vitest tests and shared test setup
frontend/legacy-assets/ Preserved legacy assets/theme (unused by the active app)
frontend/Dockerfile    Frontend development container
backend/               PHP REST API, migrations, tests, Dockerfile
scripts/               Backup/restore scripts and release-check.sh
docs/                  Deployment runbook, release checklist, guidelines
docker-compose.yml     Frontend, backend, MySQL, phpMyAdmin development stack
```

Legacy files from the earlier Figma export/shadcn scaffold remain under `frontend/src/app/components/ui`, `frontend/src/app/components/figma`, and `frontend/legacy-assets/` for reference. The current app does not import them; they are left untouched and excluded from lint/format where noted in the config files.

## Editing content

- **Site details, navigation, links:** `frontend/src/data/site.ts`
- **Bio, principles, workspace image:** `frontend/src/data/profile.ts`
- **Projects, categories, accent colours, screenshots:** `frontend/src/data/projects.ts`
- **Services and process steps:** `frontend/src/data/services.ts` (service IDs are also listed in `backend/config/contact.php`)
- **Skills and logos:** `frontend/src/data/skills.ts`
- **Default metadata and structured data:** `index.html`
- **Per-route title/description/canonical updates:** `frontend/src/lib/seo.ts` and `usePageMeta` calls in each page
- **Social preview image:** `frontend/public/og-cover.png` (1200 × 630 PNG)
- **Contact form rules/copy:** `frontend/src/features/contact/contactValidation.ts`, `frontend/src/features/contact/ContactPage.tsx`, `frontend/src/lib/contactApi.ts`
- **Contact API rules:** `backend/config/contact.php`, `backend/src/Validators/ContactValidator.php`
- **Blog articles, categories, tags:** managed in the admin area (`/admin/posts`, `/admin/categories`, `/admin/tags`); re-export `frontend/src/data/generated/blog.json` before a static build
- **Blog editor and validation limits:** `frontend/src/features/admin/blog/components/ArticleEditor.tsx`, `backend/src/Validators/PostValidator.php`, `backend/src/Validators/EditorContentValidator.php`
- **Media library images/metadata:** managed at `/admin/media`; runtime files live in `backend/storage/media/` and generated static copies in `frontend/src/data/generated/media/`

Project screenshots live in `frontend/src/assets/Portfolio/` and the workspace photo in `frontend/src/assets/`. When adding projects, provide verified descriptions, public links, dimensions, alt text, and a category. When adding a service ID, update both `frontend/src/data/services.ts` and the backend allowlist in `backend/config/contact.php`.

## Production Readiness (Phase 9)

### Static release pipeline and prerendering

The GitHub Pages build now supports genuine route-specific HTML prerendering without adding a framework:

```bash
# 1. With Docker/MySQL running: export current published public content
docker compose exec -T backend php bin/export-static-content.php

# 2. Production pages build + prerender + verification
npm --prefix frontend run build:static
# equivalently:
# npm --prefix frontend run build && npm --prefix frontend run prerender -- --base=/mohammad.Mesgarzadeh/ && npm --prefix frontend run verify:static -- --base=/mohammad.Mesgarzadeh/

# 3. Root/custom-domain build + prerender + verification
npm --prefix frontend run build:static:root
```

- `frontend/scripts/prerender.mjs` serves production `frontend/dist/` locally, renders each public route in headless Chromium, and writes route-specific HTML under `frontend/dist/{route}/index.html` (including published `/projects/{slug}` and `/blog/{slug}` routes).
- It reads exported `portfolio.json` and `blog.json` to select published routes only; drafts, archived content, admin routes, and private data are never prerendered.
- `CHROME_PATH` can point to a Chrome/Chromium binary; the script also checks common names and Playwright's cache. CI uses Google Chrome on the runner.
- `frontend/scripts/verify-static-output.mjs` validates prerendered HTML, unique titles/descriptions/canonicals, indexable robots, H1/content, JSON-LD parsing, referenced assets, sitemap inclusion, robots, and absence of localhost/private values.
- Existing BrowserRouter routing, `frontend/public/404.html`, and base-path handling stay intact. Database-backed export remains an explicit separate step before Vite builds.

### SEO and structured data

Route inventory: `/`, `/about`, `/services`, `/projects`, published `/projects/{slug}`, `/blog`, published `/blog/{slug}`, and `/contact` are prerendered and indexable unless the global SEO setting disables indexing. Admin routes are always noindex and never in the sitemap; missing/unpublished article or project routes render the existing not-found UI with noindex.

- `usePageMeta` applies managed global SEO defaults while preserving per-page title/description overrides, canonical origin/base handling, Open Graph, and Twitter metadata.
- Structured data is serialized safely (closing script sequences escaped) and includes Person/WebSite (homepage), ProfilePage (About), CreativeWork + BreadcrumbList (projects), and BlogPosting + BreadcrumbList (articles), using only verified data.
- Sitemap generation includes fixed public routes, published projects, and published blog posts; admin/API/draft/archived routes are excluded and no invented lastmod dates are added. Robots follows the configured indexability setting; the admin SEO screen requires explicit confirmation before saving noindex.

### Security audit and dependency review

- Backend Apache/PHP emits security headers: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and CSP `default-src 'none'; frame-ancestors 'none'`. Static shared hosting headers are provided in `frontend/public/.htaccess`; GitHub Pages controls its own response headers.
- Authentication/session/CSRF/auth-version/rate-limit/upload/reference-protection controls from Phases 4–8 were audited and preserved. No unsafe HTML rendering, arbitrary CSS/JS settings, SVG uploads, or path traversal were introduced.
- `npm audit --omit=dev`: 0 production vulnerabilities. Full `npm audit` reports one high-severity advisory cluster in transitive dev build tooling `tar@7.5.24` (```tailwindcss/vite -> @tailwindcss/oxide`). No patched 7.x release exists; it is build-only, not shipped to browsers, and `npm audit fix` did not resolve it within the compatible range, so no forced major upgrade was applied.
- `composer audit --locked`: no advisories.

### Performance and accessibility notes

- Admin routes are lazy-loaded with `React.lazy`/Suspense so Tiptap and CMS code are not in the public initial bundle. Production output currently emits roughly a 657 kB main entry (about 200 kB gzip) and a separate roughly 823 kB admin chunk (about 228 kB gzip) loaded only under `/admin`.
- Existing WebP project/media variants, self-hosted fonts, image dimensions/aspect ratios, lazy loading, reduced-motion support, skip links, semantic landmarks, and accessible dialogs/forms remain in place.
- Automated axe-core/Lighthouse tooling was not available in the existing dependency set, so a full automated accessibility score was not produced. Headless browser QA verified route rendering, metadata, base paths, and absence of private data; a manual/automated axe pass should be completed on a real browser before a high-stakes release.

### Docker, Apache, and shared hosting

A clean backend image was rebuilt from the repository Dockerfile and verified with PHP 8.3, Apache, PDO MySQL, GD/WebP, EXIF, fileinfo, Composer dependencies, production PHP settings (`display_errors=0`, upload limits, memory limit), and a recreated container retaining the existing MySQL data volume.

Production Apache configuration: document root is `backend/public`; source/storage originals stay outside the web root; directory listing is disabled; Apache handles rewrite/headers; backend PHP settings disable error display and expose no PHP version. Shared hosting static headers/caching/404 fallback are in `frontend/public/.htaccess`.

**Option A — same origin:** serve Vite `frontend/dist/` at the public root and host the PHP API in an API subdirectory/subdomain with its document root at `backend/public`. Configure exact CORS origins, HTTPS, `VITE_API_BASE_URL`, and `SESSION_COOKIE_SECURE=true`.

**Option B — separate frontend and API origins:** serve frontend and API on separate HTTPS hosts. Add the exact frontend origin to `CORS_ALLOWED_ORIGINS`, configure cross-site cookie behavior (SameSite=None + Secure if needed), keep CSRF/session flows intact, and point `VITE_API_BASE_URL` at the API origin. Verify cookies on the actual hosting platform.

Shared hosting requirements: Composer install (`composer install --no-dev --optimize-autoloader`), MySQL 8 database, `php bin/migrate.php` and baseline import, writable `backend/storage` outside the public web root, environment variables configured outside the repository, and PHP 8.3 with GD WebP/EXIF/fileinfo/PDO MySQL. GitHub Pages cannot run PHP/MySQL.

### Backup and restore

Backup scripts live in `scripts/` and use an external `BACKUP_DIR` (default `~/.local/share/mm-portfolio-backups`), never the Git repository:

```bash
BACKUP_DIR=/path/outside/repo scripts/backup/backup-all.sh
BACKUP_DIR=/path/outside/repo scripts/backup/verify-backup.sh
scripts/backup/restore-database.sh <db-dump.sql.gz> <target_db>
scripts/backup/restore-media.sh <media-archive.tar.gz> <target_dir>
```

- Database dumps use `mysqldump --single-transaction --quick --set-gtid-purged=OFF`, gzip compression, SHA-256 sidecars, and manifest files. Media archives contain only `backend/storage/media`; no `.env` or secrets are included.
- Live database restore is refused unless `ALLOW_LIVE_RESTORE=1` is explicitly set. Restoration was verified against a temporary database and temporary media directory with matching table counts and media content checks; only temporary targets were removed.
- Optional cleanup happens only when `BACKUP_RETENTION_DAYS` is explicitly set.

### CI and release checklist

`.github/workflows/ci.yml` runs frontend lint/typecheck/format/tests/builds/prerender/static verification/production audit; backend PHP lint, Composer validate/audit, PHPUnit; MySQL 8 service migrations run twice, baseline import idempotency, and static export CLI; and `docker compose config`. No workflow deploys.

Before release: run all regression checks; export fresh public data; verify JSON/media/sitemap/robots; run `build:static` or `build:static:root` and `verify:static`; inspect metadata/JSON-LD and private-data absence; create and verify an external backup; confirm Docker health (and clean rebuild when infrastructure changes). Deployment remains a human-approved external step.

## Release Candidate Validation (Phase 10)

### Accessibility audit

Automated axe-core audits were run against the production static build in headless Chromium using WCAG 2.2 AA tags across public routes, project detail, not-found, light/dark themes, mobile viewports, admin login, dashboard, messages, posts/editor, media, projects, services, skills, experience, profile, settings, SEO, and account pages. The initial audit found serious issues (label/visible-name mismatches, admin contrast, and one Tiptap ARIA attribute); these were fixed. The re-run reported **0 WCAG A/AA violations** on all audited pages. Console 401s on the pre-auth login page are expected unauthenticated /api/auth/me checks. This is an automated check, not formal WCAG certification.

### Performance measurements

- Route-level lazy loading now splits public pages as well as the admin/Tiptap bundle.
- Current pages build: main entry approximately **420 kB raw / 133 kB gzip** (down from ~657 kB / 200 kB), admin chunk ~823 kB raw / 228 kB gzip loaded only under /admin, blog detail/shared highlighting chunk ~166 kB, CSS ~146 kB.
- Lighthouse against the static production build:
  - Homepage mobile: performance 59, accessibility 100, best-practices 100, SEO 100; FCP 0.9s, LCP 3.4s, CLS 0.007.
  - Homepage desktop: performance 79, accessibility 100, best-practices 100, SEO 100; FCP 0.4s, LCP 0.7s, CLS 0, TBT 460ms.
  - Project detail mobile: performance 51, accessibility 100, best-practices 100, SEO 100; FCP 1.2s, LCP 2.9s, CLS 0.695, TBT 910ms.
- Mobile performance/CLS targets are not fully met on heavier pages; further animation/layout-shift optimization remains a recommended next step.

### Dependency and security validation

- Investigated tar7.5.24 via npm ls tar: it remains a dependency of tailwindcss/vite -> tailwindcss/oxide with no patched compatible 7.x version; it is build-only and not present in browser bundles. Production npm audit --omit=dev remains **0 vulnerabilities**; Composer audit reports **0 advisories**.
- Added a local HTTPS reverse-proxy staging simulation (self-signed certificate outside the repo) and verified health, login, session persistence, logout, CSRF rotation, and same-origin proxy behavior. This is local simulation, not browser-trusted public HTTPS.
- Security regression checks against Docker verified unauthenticated admin rejection, CSRF missing/invalid rejection, CORS allow/deny and preflight behavior, session ID rotation on login, no-store admin responses, SQL-injection probe handling, invalid service rejection, media traversal rejection, SVG upload rejection, export privacy, and single non-duplicated security headers (32/32 checks).
- Production security headers: X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, and CSP default-src 'none'; frame-ancestors 'none'.

### Backup, CI, and release engineering

- Isolated backup/restore drill rerun: database and media backups passed checksums; restore to a temporary DB matched counts (8 projects, 3 services, 12 skills, 0 experiences, 22 contact messages, 1 administrator, 7 migrations); media file hash verified; live-database restore was refused without explicit opt-in; temporary targets were removed.
- CI workflow remains non-deploying and least-privilege (contents: read); it runs frontend checks/builds/prerender/static verification, backend lint/Composer/PHPUnit, MySQL 8 service migration/import/export, and Docker Compose validation.
- scripts/release-check.sh is the safe local release-candidate gate. See docs/release/RELEASE_CHECKLIST.md and docs/deployment/DEPLOYMENT_RUNBOOK.md for release, hosting, rollback, and smoke-test procedures.

## Current behaviour and limitations

- **Contact:** dual mode. Default `mailto` validates and opens a prepared email draft with no server dependency. API mode stores validated inquiries in MySQL through `POST /api/contact` and reports success only after the API confirms it. There is no email notification, SMTP delivery, or automatic reply.
- **Administration:** a PHP-session-protected admin area at `/admin` provides real dashboard counts and inquiry management (search, filters, pagination, detail, mark read, archive). It requires the PHP API and MySQL; static GitHub Pages builds show an honest unavailable state.
- **GitHub Pages:** static hosting uses `mailto` mode; PHP/MySQL are not available there.
- **Contact service integration:** active CMS services drive public contact options and server-side validation; deactivated services are rejected while historical inquiries remain readable.
- **Profile & settings:** profile, website identity, footer/social/contact info, and global SEO defaults are database-managed with dynamic API and static `site.json` support; administrator password change and session revocation are implemented with session versioning.
- **Portfolio CMS:** projects, services, skills, skill categories, and experience are database-managed with dynamic API/static export support, baseline import, dashboard metrics, and MediaPicker project covers.
- **Media Library:** authenticated image upload and management (JPEG/PNG/WebP), optimized WebP variants, metadata, search/pagination, reusable picker, Tiptap/featured image integration, and safe deletion protection. Public media is served only through the controlled variant route; static exports copy only published referenced variants.
- **Blog:** complete blog CMS behind the admin area (articles, categories, tags, Tiptap editing, draft/published/archived workflow). The public blog reads from the PHP API in Docker/API mode or from the exported static JSON in GitHub Pages/static mode. Only published articles are public; previews are authenticated and noindex. No placeholder articles or invented content are published.
- **Theme:** light/dark preference is stored under `mm-theme`; first-time visitors follow the system preference and continue to follow system changes until they use the toggle.
- **Content scope:** only verified profile details, project descriptions, and grounded service descriptions are used. No fabricated experience, clients, testimonials, prices, or statistics are included.
- **Accessibility:** skip link, semantic landmarks, one `h1` per page, keyboard-accessible native mobile menu dialog, visible focus styles, reduced-motion handling, and labelled forms. The main pages were checked with axe-core in light and dark themes.
- **SEO:** complete title/description/canonical/Open Graph/Twitter metadata, Person and WebSite JSON-LD, `robots.txt`, and `sitemap.xml` are in place.

## Troubleshooting

- **API returns `403 origin_not_allowed`:** add the exact frontend origin (scheme, host, port) to `CORS_ALLOWED_ORIGINS`, then restart/recreate the backend container. Do not include a trailing slash.
- **API mode frontend still shows the mailto composer:** `VITE_CONTACT_MODE=api` was not present when Vite started or built. Restart the dev server or rebuild. In Docker, verify `docker compose config` and that the frontend service environment was applied.
- **Request fails with network errors/timeouts:** confirm the backend is reachable at the browser-visible API URL (`http://localhost:${BACKEND_HOST_PORT:-18080}`, passed to the frontend as `VITE_API_BASE_URL`). `localhost` inside another container is not the host backend; use the host-visible URL for browser requests.
- **`GET /api/health` returns `503`:** the database connection failed. Check `docker compose logs mysql backend`, verify DB variables in `.env` match the MySQL service, and confirm migrations ran. Locally, check `backend/.env` and that MySQL is running.
- **`500 server_error`:** inspect `backend/storage/logs/app.log` (or `docker compose logs backend`); responses intentionally omit internals.
- **`429 rate_limited`:** wait for the seconds in `Retry-After`, or adjust `RATE_LIMIT_WINDOW_SECONDS`/`RATE_LIMIT_MAX_ATTEMPTS`; clearing local rate-limit state requires removing the table rows or recreating the development volume.
- **Port already in use:** stop conflicting services on `4000`, `18080`, or `18081`, or adjust `FRONTEND_HOST_PORT`, `BACKEND_HOST_PORT`, and `PHPMYADMIN_HOST_PORT` in `.env`.
- **Windows `An attempt was made to access a socket in a way forbidden by its access permissions`:** an empty `netstat -ano | findstr :PORT` does not prove a port is free. Hyper-V/WinNAT reserves blocks of the Windows TCP dynamic port range (run `netsh interface ipv4 show excludedportrange protocol=tcp` from an elevated prompt), and those blocks can include `8080-8090`. The defaults avoid that band. Pick any port that is outside every excluded range and outside the dynamic range (`netsh interface ipv4 show dynamicport tcp`, currently 1024-15000), verify it binds before using it, and update `.env`.
- **Docker password/login issues in phpMyAdmin:** use the `MYSQL_USER`/`MYSQL_PASSWORD` (or root) from `.env`; server is `mysql`.
- **Lost database data after cleanup:** `docker compose down -v` removed the MySQL volume. Data is not recoverable without a database backup.
- **Admin login or CSRF issues:** see [Administration troubleshooting](#administration-troubleshooting). Never expose `ADMIN_*` values through `VITE_*` variables or commit `.env`.
- **Static blog shows "No published articles yet":** the static build uses `frontend/src/data/generated/blog.json`. Publish articles, run `docker compose exec -T backend php bin/export-static-content.php`, then rebuild. In Docker dev mode `VITE_BLOG_MODE`/`VITE_CONTACT_MODE=api` keeps the blog dynamic.
- **Blog changes not visible after publish in static mode:** static mode never calls the API, so re-run the exporter and rebuild/redeploy. In dynamic mode, ensure the backend is reachable at `VITE_API_BASE_URL`.
- **`413 payload_too_large` when saving long articles:** increase `MAX_POST_REQUEST_BYTES` (and make sure it is at least `MAX_REQUEST_BYTES`); content JSON is validated against server limits.
- **`409 category_in_use` deleting a category:** reassign its articles to another category or none before deleting; archiving articles does not remove their category.
- **Upload rejected or `413 payload_too_large`:** verify `MEDIA_MAX_FILE_BYTES`, `MEDIA_MAX_BATCH_BYTES`, PHP `upload_max_filesize`/`post_max_size`, and that the image is JPEG/PNG/WebP within the configured dimensions/pixel limits.
- **WebP/GD processing unavailable:** rebuild the backend image so PHP GD is compiled with `--with-webp` and EXIF support; check `docker compose exec -T backend php -r 'var_dump(function_exists("imagewebp"));'`.
- **Media image does not load in admin preview:** ensure `VITE_API_BASE_URL` points at the backend origin and that `GET /media/{token}/variant` is reachable; media URLs are stored root-relative and resolved against the API base in dynamic mode.
- **Portfolio content missing after migration:** run `docker compose exec -T backend php bin/import-baseline-content.php`; a second run should report `skipped` by design. If images are missing, confirm `frontend/public/portfolio` and `frontend/public/skills` are present and rebuild.
- **Static portfolio content stale:** run `docker compose exec -T backend php bin/export-static-content.php` before `npm --prefix frontend run build`/`npm --prefix frontend run build:root`.
- **Service cannot be deleted or its ID changed:** this is intentional; service identifiers are stable because contact inquiries reference them. Deactivate the service instead.
- **Static blog images missing after build:** run the exporter before `npm --prefix frontend run build`; verify `frontend/src/data/generated/media` exists and `frontend/dist/media` contains the referenced token folders, and rebuild for the selected base path.
- **Formatting check fails on generated files:** ensure `node_modules`, `dist`, `backend/vendor`, logs, and `backend/composer.lock` remain ignored as configured in `.prettierignore`.

## Deferred to later phases

The following are intentionally not implemented in this milestone:

- Additional administrators, roles, self-service password reset, and account recovery
- Video, audio, PDF, and SVG media management, cloud storage/CDN providers, and external file managers
- Multi-role admin permissions, scheduled publishing, email notifications, analytics, and payments for the blog
- Multi-role permissions, additional administrators UI, and self-service password reset
- Email delivery/SMTP notifications, analytics, monitoring, and deployment automation
- Permanent message deletion and export
- Static route generation/prerendering for crawlable deep links
- Reverse-proxy-aware client IP handling and multi-instance Redis-backed rate limiting

## Contact

- Email: [m_mesgarzade@yahoo.com](mailto:m_mesgarzade@yahoo.com)
- Alternate email: [mohammadmesgarzadeh8@gmail.com](mailto:mohammadmesgarzadeh8@gmail.com)
- GitHub: [github.com/mohammad-mesgarzadeh](https://github.com/mohammad-mesgarzadeh)
- LinkedIn: [linkedin.com/in/mohammad-mesgarzadeh-a5422837a](https://www.linkedin.com/in/mohammad-mesgarzadeh-a5422837a/)

## Phase 11 — Bilingual architecture (English & Persian)

The application is bilingual. **English is the default and canonical language**; Persian is a complete secondary language with RTL support.

### Locale model and routes

- Supported locales: `en` (default) and `fa`. The allowlist is enforced on both the frontend and the PHP API.
- English routes keep the existing URLs (`/`, `/about`, `/services`, `/projects`, `/blog`, `/contact`).
- Persian routes use an explicit `/fa/` prefix (`/fa/`, `/fa/about`, `/fa/projects`, `/fa/blog/...`). Both work under the GitHub Pages base path `/mohammad.Mesgarzadeh/` and the root base path `/`.
- English is decided exclusively by the URL. Browser language, OS locale, IP and stored preferences never redirect or auto-select Persian. A first-time visitor always receives English, LTR and Light Mode.
- The explicit language choice is stored in `localStorage` under `mm-locale`; the admin language preference is stored separately under `mm-admin-locale`. The theme preference (`mm-theme`) is independent of both.

### Frontend i18n architecture

- `i18next` + `react-i18next` with per-feature namespaces under `frontend/src/i18n/locales/{en,fa}/` (`common`, `navigation`, `home`, `about`, `projects`, `services`, `experience`, `blog`, `contact`, `notFound`, `validation`, `errors`, `admin`).
- `frontend/src/i18n/LocaleProvider.tsx` derives the public locale from the URL, keeps the admin locale independent, synchronizes `<html lang>` and `dir` immediately on change, and exposes locale-aware `to()` path helpers plus date/number formatters.
- `frontend/src/i18n/LanguageSwitcher.tsx` is used in the public header, mobile menu and admin header. Switching preserves the logical page and query string, resolves equivalent localized project/blog slugs when known, and falls back to the localized list page when no translation exists.
- Persian slugs are documented data, not guesses: static exports carry `sourceSlug` so equivalent routes can be resolved without loops.
- Shared date/number utilities live in `frontend/src/i18n/format.ts`. Persian uses `fa-IR-u-ca-persian` for display and Persian numerals via `Intl`. Database/API timestamps remain canonical ISO/SQL values.

### Persian RTL, typography and theme

- `frontend/src/styles/rtl.css` applies logical layout rules, mirrors directional icons (`.flip-rtl`) and keeps code/URL/email/technical content LTR with isolated direction.
- Persian uses self-hosted **Vazirmatn** from `@fontsource-variable/vazirmatn` (no runtime CDN dependency). The existing Fraunces / Manrope / JetBrains Mono faces remain for English, while Persian display/body text uses Vazirmatn and code still uses JetBrains Mono.
- Theme behavior is unchanged: first visit is Light, dark mode is opt-in, and language selection never changes the theme.

### CMS content translations

- English remains the source of truth in the existing tables; existing records and IDs are untouched.
- Persian translations are stored in the typed `content_translations` table (migration `008_add_translations.sql`): `entity_type` allowlist, `entity_id`, `locale` (`en`/`fa`), `status` (`draft`/`published`), optional localized `slug`, and validated `fields_json`. Uniqueness is enforced on `(entity_type, entity_id, locale)` and `(entity_type, locale, slug)`.
- Application-level validation confirms entity existence, allowlisted fields, localized slug format/uniqueness against both base and translated slugs, and keeps drafts private.
- Migration `009_seed_persian_translations.sql` adds faithful Persian translations for the verified baseline profile, settings, services, project categories, skill categories and projects. No professional facts, prices, testimonials or dates are invented; technical names and URLs stay unchanged. No blog articles exist in the baseline.
- The admin CMS keeps its existing English forms and adds a reusable translation panel (`frontend/src/features/admin/translations/TranslationPanel.tsx`) for blog posts, projects, services, profile and website/SEO settings. Each panel has English/Persian tabs, translation status (missing/draft/published), localized slug field, independent validation, draft/publish controls and an unsaved-changes warning. Post content preserves Tiptap JSON and reuses the existing editor.
- Unpublished translations are never returned by public APIs and never prerendered.

### API locale handling

- Public API endpoints accept an explicit `X-Locale` header or `locale` query parameter. Missing or unsupported values fall back to English. Responses include `Content-Language` and `Vary: Origin, X-Locale`.
- Backend messages are localized centrally through `App\Support\Translator`; error codes (`error.code`) and field identifiers stay stable and language-independent. Unknown messages fall back to English. Authentication, CSRF and rate limits are unchanged.
- Admin translation endpoints: `GET /api/admin/translations/{type}/{id}` and `PUT /api/admin/translations/{type}/{id}` (session + CSRF protected).
- Public payloads include `language` and `translationAvailable`. If a Persian translation is missing, English content is returned and marked as English; no false Persian canonical/hreflang is emitted.

### Static export, prerendering and SEO

- `StaticContentExporter` now also writes `blog.fa.json`, `portfolio.fa.json` and `site.fa.json` alongside the English `*.json` files. The existing English schema remains backward compatible.
- The sitemap includes `xhtml:link` alternates only for published Persian pages (and x-default for English).
- `frontend/scripts/prerender.mjs` prerenders `/fa/`, `/fa/about`, `/fa/services`, `/fa/projects`, `/fa/blog`, `/fa/contact` and Persian project detail routes only when a published Persian translation exists. Both `/mohammad.Mesgarzadeh/` and `/` bases are verified. The 404 fallback preserves `/fa/`.
- Page meta managed by `frontend/src/lib/seo.ts` emits `<html lang>`/`dir`, localized canonical URLs, `hreflang` en/fa/x-default only when an alternate exists, Open Graph locale, Twitter metadata and JSON-LD `inLanguage` where applicable.

### Local verification

```bash
cd frontend
npm ci
npm run lint
npm run typecheck
npm test
npm run build
CHROME_PATH="<chrome path>" npm run prerender -- --base=/mohammad.Mesgarzadeh/
npm run verify:static -- --base=/mohammad.Mesgarzadeh/
```

Backend (with the Docker stack running):

```bash
docker compose exec -T backend php bin/migrate.php
docker compose exec -T backend ./vendor/bin/phpunit
docker compose exec -T backend php bin/export-static-content.php
curl -H "X-Locale: fa" http://localhost:18080/api/services
```

### Translation coverage notes

- All public page interface strings are localized, with Persian content served from the compiled dictionaries and localized CMS exports.
- The admin shell (header, sidebar, language switcher, login, dashboard, status labels and shared states) is fully localized. Some older admin form field labels in secondary modules may still fall back to English; the shared translation panel and API errors fully support Persian.
- UI translation and content translation are distinct: CMS records only have Persian text when a published translation exists. Do not assume every future record has a Persian translation.
