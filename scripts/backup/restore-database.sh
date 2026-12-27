#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 2 ]]; then
  echo "Usage: $0 <database-dump.sql.gz> <target_database>" >&2
  exit 1
fi
DUMP_FILE="$1"
TARGET_DB="$2"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

if [[ ! -f "$DUMP_FILE" ]]; then
  echo "Dump file not found: $DUMP_FILE" >&2
  exit 1
fi
if [[ ! "$TARGET_DB" =~ ^[A-Za-z0-9_]+$ ]]; then
  echo "Target database must contain only letters, numbers, and underscores." >&2
  exit 1
fi
gzip -t "$DUMP_FILE"

cd "$ROOT_DIR"
LIVE_DB="$(docker compose exec -T mysql sh -c 'printf "%s" "$MYSQL_DATABASE"' | tr -d "\r\n")"
if [[ "$TARGET_DB" == "$LIVE_DB" && "${ALLOW_LIVE_RESTORE:-0}" != "1" ]]; then
  echo "Refusing to restore into the live database '$LIVE_DB' without ALLOW_LIVE_RESTORE=1." >&2
  exit 1
fi

docker compose exec -T mysql sh -c "MYSQL_PWD=\"\$MYSQL_ROOT_PASSWORD\" mysql -uroot -e 'CREATE DATABASE IF NOT EXISTS ${TARGET_DB} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;'"
gzip -dc "$DUMP_FILE" | docker compose exec -T mysql sh -c "MYSQL_PWD=\"\$MYSQL_ROOT_PASSWORD\" mysql -uroot '${TARGET_DB}'"
echo "Restored $DUMP_FILE into $TARGET_DB"
