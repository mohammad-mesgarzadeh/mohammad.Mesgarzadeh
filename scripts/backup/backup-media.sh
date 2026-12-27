#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
BACKUP_DIR="${BACKUP_DIR:-$HOME/.local/share/mm-portfolio-backups}"
TIMESTAMP="${TIMESTAMP:-$(date -u +%Y%m%dT%H%M%SZ)}"
OUTPUT_DIR="$BACKUP_DIR/media"
OUTPUT_FILE="$OUTPUT_DIR/media-$TIMESTAMP.tar.gz"

umask 077
mkdir -p "$OUTPUT_DIR"

cd "$ROOT_DIR"
TMP_FILE="${OUTPUT_FILE}.tmp"
cleanup() { rm -f "$TMP_FILE"; }
trap cleanup EXIT

docker compose exec -T backend sh -c 'mkdir -p /var/www/backend/storage/media && tar -czf - -C /var/www/backend/storage/media .' > "$TMP_FILE"
tar -tzf "$TMP_FILE" >/dev/null
mv "$TMP_FILE" "$OUTPUT_FILE"
chmod 600 "$OUTPUT_FILE"
(cd "$OUTPUT_DIR" && sha256sum "$(basename "$OUTPUT_FILE")" > "$(basename "$OUTPUT_FILE").sha256" && chmod 600 "$(basename "$OUTPUT_FILE").sha256")
echo "$OUTPUT_FILE"
