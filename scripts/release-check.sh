#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"
# Compose requires admin provisioning variables; use inert placeholders only for
# config/interpolation checks when the caller has not provided them.
export ADMIN_EMAIL="${ADMIN_EMAIL:-release-check@example.test}"
export ADMIN_PASSWORD="${ADMIN_PASSWORD:-release-check-placeholder}"

log() { printf '\n[release] %s\n' "$*"; }
fail() { printf '\n[release] FAILED: %s\n' "$*" >&2; exit 1; }

log "Repository state"
echo "Branch: $(git branch --show-current)"
echo "HEAD: $(git rev-parse --short HEAD)"
if [[ -n "$(git status --porcelain)" ]]; then
  echo "Working tree has uncommitted changes (expected during release-candidate preparation)."
fi

log "Frontend static checks"
npm --prefix frontend run lint
npm --prefix frontend run typecheck
npm --prefix frontend run format:check
npm --prefix frontend test

log "Backend checks (Docker)"
if docker compose ps --status running --format '{{.Service}}' | grep -qx backend; then
  docker compose exec -T backend composer validate --no-check-publish
  docker compose exec -T backend composer audit --locked
  docker compose exec -T backend sh -c 'find src bin tests -name "*.php" -print0 | xargs -0 -n1 php -l' >/dev/null
  docker compose exec -T backend php vendor/bin/phpunit --no-coverage
else
  fail "backend container is not running; start the Docker stack first"
fi

log "Docker Compose configuration"
docker compose config -q

log "Public content export"
if docker compose ps --status running --format '{{.Service}}' | grep -qx mysql; then
  docker compose exec -T backend php bin/export-static-content.php
else
  echo "MySQL container not running; reusing existing generated JSON (not a fresh export)."
fi

log "Pages build, prerender, and verification"
npm --prefix frontend run build
npm --prefix frontend run prerender -- --base=/mohammad.Mesgarzadeh/
npm --prefix frontend run verify:static -- --base=/mohammad.Mesgarzadeh/

log "Root build, prerender, and verification"
npm --prefix frontend run build:root
npm --prefix frontend run prerender -- --base=/
npm --prefix frontend run verify:static -- --base=/

log "Dependency audits"
npm --prefix frontend audit --omit=dev
if ! npm --prefix frontend audit >/dev/null 2>&1; then
  echo "NOTE: full npm audit reports the documented development-only transitive advisory; see README dependency audit section."
fi

log "Release validation complete"
