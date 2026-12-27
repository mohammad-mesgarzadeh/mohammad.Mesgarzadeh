#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 2 ]]; then
  echo "Usage: $0 <media-archive.tar.gz> <target_directory>" >&2
  exit 1
fi
ARCHIVE="$1"
TARGET_DIR="$2"
if [[ ! -f "$ARCHIVE" ]]; then
  echo "Archive not found: $ARCHIVE" >&2
  exit 1
fi
tar -tzf "$ARCHIVE" >/dev/null
if [[ -d "$TARGET_DIR" && -n "$(ls -A "$TARGET_DIR" 2>/dev/null)" && "${ALLOW_NON_EMPTY_RESTORE:-0}" != "1" ]]; then
  echo "Target directory is not empty: $TARGET_DIR (set ALLOW_NON_EMPTY_RESTORE=1 to merge)." >&2
  exit 1
fi
umask 027
mkdir -p "$TARGET_DIR"
tar -xzf "$ARCHIVE" -C "$TARGET_DIR"
echo "Restored $ARCHIVE into $TARGET_DIR"
