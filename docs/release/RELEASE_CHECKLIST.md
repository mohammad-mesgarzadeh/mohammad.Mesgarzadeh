# Release Candidate Checklist

Use this checklist before promoting a build outside Capy. Never deploy or push from an automated check without human approval.

## Before release

- [ ] Confirm the intended branch/commit and review the full diff.
- [ ] Confirm there are no unintended untracked files or secrets in the repository.
- [ ] Confirm backup location is outside the repository.
- [ ] Confirm environment variables are configured on the target host (not committed).

## Database verification

- [ ] Target MySQL 8 is reachable and credentials are configured outside the repo.
- [ ] From `backend/`, run `php bin/migrate.php` and confirm idempotency (second run applies 0).
- [ ] Confirm baseline portfolio content exists (or import once from `backend/` with `php bin/import-baseline-content.php`).
- [ ] Verify administrators and contact history are intact.
- [ ] Never run destructive database commands against live data.

## Backup verification

- [ ] Run `BACKUP_DIR=/external/path scripts/backup/backup-all.sh`.
- [ ] Run `BACKUP_DIR=/external/path scripts/backup/verify-backup.sh`.
- [ ] Confirm manifest, SHA-256 files, and restrictive permissions.
- [ ] Confirm environment secrets are backed up separately in a secure secret store, never in the archive.

## Static export

- [ ] Run `docker compose exec -T backend php bin/export-static-content.php` (or the shared-host PHP equivalent from `backend/`).
- [ ] Confirm `frontend/src/data/generated/blog.json`, `frontend/src/data/generated/portfolio.json`, `frontend/src/data/generated/site.json`, `frontend/src/data/generated/media/`, `frontend/public/sitemap.xml`, and `frontend/public/robots.txt` are fresh.
- [ ] Confirm no drafts, archived entries, admin email, password hashes, session data, or filesystem paths are present.

## SEO checks

- [ ] Run `npm --prefix frontend run build` + `npm --prefix frontend run prerender -- --base=/mohammad.Mesgarzadeh/` + `npm --prefix frontend run verify:static -- --base=/mohammad.Mesgarzadeh/` for GitHub Pages.
- [ ] Run the same with `npm --prefix frontend run build:root` and `--base=/` for root/custom domains.
- [ ] Inspect a sample of titles, descriptions, canonical URLs, Open Graph/Twitter tags, and JSON-LD.
- [ ] Confirm sitemap includes all published public routes and excludes admin/drafts; robots matches the indexability setting.

## Security checks

- [ ] Run lint, typecheck, format check, Vitest, PHP lint, Composer validate/audit, PHPUnit, and `scripts/release-check.sh`.
- [ ] Verify security headers from the target web server (not only local PHP).
- [ ] Verify HTTPS, secure session cookies, exact CORS allowlist, CSRF, and admin authentication on the target.
- [ ] Review dependency audit and document any dev-only advisory.

## Hosting configuration

- [ ] Apache `mod_rewrite` and headers enabled, directory listing disabled, document root points to `backend/public`.
- [ ] PHP 8.3+ extensions installed (pdo_mysql, gd with WebP, exif, fileinfo, mbstring, xml/dom).
- [ ] Writable storage exists outside the public web root.
- [ ] Upload limits/post size match application config.
- [ ] Static frontend base path matches hosted URL.

## HTTPS validation

- [ ] Valid certificate installed and HTTP redirects to HTTPS.
- [ ] `SESSION_COOKIE_SECURE=true` in production.
- [ ] CORS origins use exact HTTPS origins.
- [ ] Test login, CSRF, and a media URL over HTTPS.

## Deployment review

- [ ] Human reviewer approves the exact artifact/commit.
- [ ] Database backup completed immediately before deployment.
- [ ] No automatic deployment workflow is enabled.
- [ ] Rollback plan identifies previous artifact and database snapshot.

## Rollback considerations

- [ ] Keep previous static build artifact available.
- [ ] Keep pre-deployment database backup and media archive in the external backup store.
- [ ] Do not reverse schema migrations blindly; restore the backup into a controlled target if needed.
- [ ] Verify media storage matches database records after rollback.

## Post-deployment smoke tests

- [ ] Public homepage, About, Services, Projects, project detail, Blog, article detail (if any), and Contact load over HTTPS.
- [ ] Unknown route renders not-found with noindex.
- [ ] Contact form submits to API mode or opens mailto in static mode.
- [ ] Admin login, dashboard, media upload, article save, profile/settings save, and logout work.
- [ ] Security headers and cache behavior observed.
- [ ] Sitemap and robots are publicly reachable with expected URLs.
