#!/usr/bin/env bash
# Daily copy of what cannot be made again: the game's key and its database (one consistent copy, safe while the game is running).
# Leaves dinopixel-<date>.tar.gz (mode 600) in BACKUP_DIR and drops those older than RETENTION_DAYS. It holds the key IN THE CLEAR.
#
# To restore: put `key` in ~/.config/dinopixel/ and `dinopixel.sqlite` in ~/.local/share/dinopixel/ (without -wal and -shm), then scripts/deploy.sh.
set -euo pipefail
umask 077
KEY="${DINO_KEY:-$HOME/.config/dinopixel/key}"
DATA="${DINO_DATA:-$HOME/.local/share/dinopixel}"
BACKUP_DIR="${BACKUP_DIR:-$HOME/backups/nostr-relay-khatru}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT
[ -s "$DATA/dinopixel.sqlite" ] || { echo "there is no database in $DATA" >&2; exit 1; }
sqlite3 "$DATA/dinopixel.sqlite" ".timeout 5000" ".backup '$STAGE/dinopixel.sqlite'"
[ "$(sqlite3 "$STAGE/dinopixel.sqlite" 'PRAGMA quick_check')" = ok ] || { echo "the copy of the database is damaged" >&2; exit 1; }
cp "$KEY" "$STAGE/key"

mkdir -p "$BACKUP_DIR"
OUT="$BACKUP_DIR/dinopixel-$(date -u +%Y%m%dT%H%M%SZ).tar.gz"
tar -C "$STAGE" -czf "$OUT.part" key dinopixel.sqlite
gzip -t "$OUT.part"
mv "$OUT.part" "$OUT"
echo "[$(date -u +%FT%TZ)] dinopixel saved: $OUT ($(du -h "$OUT" | cut -f1), $(sqlite3 "$STAGE/dinopixel.sqlite" 'SELECT count(*) FROM players') players)"
find "$BACKUP_DIR" -maxdepth 1 -name 'dinopixel-*.tar.gz' -mtime "+${RETENTION_DAYS}" -print -delete
