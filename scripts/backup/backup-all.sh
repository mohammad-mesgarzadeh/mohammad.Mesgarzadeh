#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
BACKUP_DIR="${BACKUP_DIR:-$HOME/.local/share/mm-portfolio-backups}"
TIMESTAMP="${TIMESTAMP:-$(date -u +%Y%m%dT%H%M%SZ)}"
export BACKUP_DIR TIMESTAMP
umask 077
mkdir -p "$BACKUP_DIR/manifests"

DB_FILE="$("$ROOT_DIR/scripts/backup/backup-database.sh")"
MEDIA_FILE="$("$ROOT_DIR/scripts/backup/backup-media.sh")"
DB_SHA="$(cd "$BACKUP_DIR/database" && sha256sum "$(basename "$DB_FILE")" | awk '{print $1}')"
MEDIA_SHA="$(cd "$BACKUP_DIR/media" && sha256sum "$(basename "$MEDIA_FILE")" | awk '{print $1}')"
MANIFEST="$BACKUP_DIR/manifests/manifest-$TIMESTAMP.json"
cat > "$MANIFEST" <<EOF
{
  "createdAt": "$TIMESTAMP",
  "database": { "file": "database/$(basename "$DB_FILE")", "sha256": "$DB_SHA" },
  "media": { "file": "media/$(basename "$MEDIA_FILE")", "sha256": "$MEDIA_SHA" },
  "environment": "MySQL 8 + backend media storage; secrets are not included"
}
EOF
chmod 600 "$MANIFEST"

if [[ -n "${BACKUP_RETENTION_DAYS:-}" && "${BACKUP_RETENTION_DAYS}" =~ ^[0-9]+$ && "${BACKUP_RETENTION_DAYS}" -gt 0 ]]; then
  find "$BACKUP_DIR/database" -type f -name 'db-*.sql.gz*' -mtime "+${BACKUP_RETENTION_DAYS}" -delete
  find "$BACKUP_DIR/media" -type f -name 'media-*.tar.gz*' -mtime "+${BACKUP_RETENTION_DAYS}" -delete
  find "$BACKUP_DIR/manifests" -type f -name 'manifest-*.json' -mtime "+${BACKUP_RETENTION_DAYS}" -delete
fi

echo "$MANIFEST"
