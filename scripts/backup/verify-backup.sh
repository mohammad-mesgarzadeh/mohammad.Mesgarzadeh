#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
BACKUP_DIR="${BACKUP_DIR:-$HOME/.local/share/mm-portfolio-backups}"
status=0
while IFS= read -r checksum_file; do
  if ! (cd "$(dirname "$checksum_file")" && sha256sum -c "$(basename "$checksum_file")" >/dev/null); then
    echo "CHECKSUM FAILED: $checksum_file" >&2
    status=1
  else
    echo "OK: $checksum_file"
  fi
done < <(find "$BACKUP_DIR/database" "$BACKUP_DIR/media" -type f -name '*.sha256' 2>/dev/null | sort)
exit "$status"
