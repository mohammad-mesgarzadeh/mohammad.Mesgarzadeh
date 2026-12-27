#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
BACKUP_DIR="${BACKUP_DIR:-$HOME/.local/share/mm-portfolio-backups}"
TIMESTAMP="${TIMESTAMP:-$(date -u +%Y%m%dT%H%M%SZ)}"
OUTPUT_DIR="$BACKUP_DIR/database"
OUTPUT_FILE="$OUTPUT_DIR/db-$TIMESTAMP.sql.gz"

umask 077
mkdir -p "$OUTPUT_DIR"

cd "$ROOT_DIR"
if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is required for the database backup script." >&2
  exit 1
fi

TMP_FILE="${OUTPUT_FILE}.tmp"
cleanup() { rm -f "$TMP_FILE"; }
trap cleanup EXIT

docker compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysqldump --single-transaction --quick --set-gtid-purged=OFF --routines --triggers --events -uroot "$MYSQL_DATABASE"' | gzip -9 > "$TMP_FILE"
gzip -t "$TMP_FILE"
mv "$TMP_FILE" "$OUTPUT_FILE"
chmod 600 "$OUTPUT_FILE"
(cd "$OUTPUT_DIR" && sha256sum "$(basename "$OUTPUT_FILE")" > "$(basename "$OUTPUT_FILE").sha256" && chmod 600 "$(basename "$OUTPUT_FILE").sha256")
echo "$OUTPUT_FILE"
