# Deployment Runbook

This runbook describes local/reproducible deployment preparation. It contains no real credentials or production domains. Deployment is a manual, human-approved operation and is not performed by Capy.

## Shared prerequisites

- PHP 8.3+ with extensions: `pdo_mysql`, `gd` (JPEG/PNG/WebP), `exif`, `fileinfo`, `mbstring`, `dom`, `xml`, `xmlwriter`.
- MySQL 8 database and an application database user.
- Composer 2 on the build/host environment.
- Node 22+ and npm for static frontend builds.
- HTTPS with a valid certificate for any production deployment.
- Environment variables configured on the host, never committed to Git.

## A. GitHub Pages static release

1. Start the Docker/MySQL stack and publish content through the CMS.
2. Export public content from the live backend:

   ```bash
   docker compose exec -T backend php bin/export-static-content.php
   ```

3. Build and prerender for the GitHub Pages base path:

   ```bash
   npm --prefix frontend run build
   npm --prefix frontend run prerender -- --base=/mohammad.Mesgarzadeh/
   npm --prefix frontend run verify:static -- --base=/mohammad.Mesgarzadeh/
   ```

4. Review `frontend/dist/` for route-specific HTML, metadata, JSON-LD, sitemap, robots, media assets, and no private content.
5. Publish the reviewed `frontend/dist/` output through the approved GitHub Pages workflow/process. Do not push from an unreviewed automation.
6. Smoke test the deployed base path; note that GitHub Pages cannot execute PHP/MySQL.

## B. Shared hosting with PHP/MySQL

1. Build static frontend: `npm --prefix frontend run build:root`, `npm --prefix frontend run prerender -- --base=/`, and `npm --prefix frontend run verify:static -- --base=/` (or set `VITE_BASE_PATH` to the hosting path and use the matching base in prerender/verify).
2. Upload `frontend/dist/` to the public web root or a subdirectory matching `VITE_BASE_PATH`.
3. Upload the `backend/` application with its document root pointing to `backend/public` (do not expose `src`, `storage`, `vendor`, or `.env`).
4. On the host, from the uploaded `backend/` directory, run:

   ```bash
   composer install --no-dev --optimize-autoloader
   php bin/migrate.php
   php bin/import-baseline-content.php
   ```

5. Configure DB, CORS, session, media, and log environment variables through the host control panel or server env (not in Git). Set `SESSION_COOKIE_SECURE=true` under HTTPS.
6. Ensure `backend/storage` is writable by PHP and public media variants are delivered through `/media/{token}/{variant}`; originals remain private.
7. Verify Apache `mod_rewrite`, directory listing disabled, and `.htaccess`/vhost configuration supports API/media routing.
8. Run post-deployment smoke tests and create/verify a backup.

## C. Separate frontend and API origins

1. Deploy frontend static output to the frontend host and backend to an HTTPS API host/subdomain.
2. Set the frontend build variable `VITE_API_BASE_URL=https://<api-host>` (public value only).
3. Add the exact frontend HTTPS origin to backend `CORS_ALLOWED_ORIGINS`; never use wildcard origins with credentials.
4. Configure cross-site session cookies appropriately for the hosting stack (Secure, HttpOnly, and SameSite settings validated by actual browser testing). Keep CSRF tokens and session cookies consistent.
5. Verify OPTIONS preflight, login, CSRF-protected writes, media loading, and logout from the real frontend origin.
6. Document cookie/CORS behavior in the hosting checklist; test with an actual browser before release.

## Backup and restore (any deployment)

```bash
BACKUP_DIR=/external/path scripts/backup/backup-all.sh
BACKUP_DIR=/external/path scripts/backup/verify-backup.sh
```

For recovery, restore to an explicit target database/media directory first; never restore over live data without a reviewed plan and pre-restore backup. The restore scripts refuse live database overwrite unless `ALLOW_LIVE_RESTORE=1` is explicitly set.

## Rollback

Keep the previous static artifact, database backup, and media archive externally. Roll back the application artifact first; if schema/data changed, restore the verified database/media snapshot into a controlled target and re-verify records before switching traffic.
