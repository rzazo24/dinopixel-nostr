#!/usr/bin/env bash
# Publishes the game: the API as a container, and the site through the Caddy of the relay deployment (nostr-relay-khatru).
#
#   ./scripts/deploy.sh ~/proyectos/nostr-relay-khatru dino.hivescope.xyz
#
# The whole Caddy configuration is validated before the (graceful) reload; if it is wrong, the previous files come back and nothing is reloaded.
set -euo pipefail
cd "$(dirname "$0")/.."
RELAY_REPO="${1:?usage: deploy.sh <path-to-relay-repo> <domain>}"
DOMAIN="${2:?usage: deploy.sh <path-to-relay-repo> <domain>}"
[[ "$DOMAIN" =~ ^[A-Za-z0-9.-]+$ ]] || { echo "invalid domain" >&2; exit 1; }
RELAY_REPO="$(cd "$RELAY_REPO" && pwd)"
[[ -d "$RELAY_REPO/sites" ]] || { echo "$RELAY_REPO/sites does not exist: is that the relay repo?" >&2; exit 1; }
node scripts/build-signer.mjs --check

export DINO_ORIGIN="https://$DOMAIN" DINO_UID="$(id -u)" DINO_GID="$(id -g)"
export DINO_KEY="${DINO_KEY:-$HOME/.config/dinopixel/key}" DINO_DATA="${DINO_DATA:-$HOME/.local/share/dinopixel}"
echo "game key: $(node scripts/keygen.mjs)"
mkdir -p "$DINO_DATA" && chmod 700 "$DINO_DATA"
docker compose -f deploy/compose.yml up -d --build --wait

BACKUP="$(mktemp -d)"; trap 'rm -rf "$BACKUP"' EXIT
SITE="$RELAY_REPO/sites/dino"
[[ -d "$SITE" ]] && cp -a "$SITE" "$BACKUP/dino"
[[ -f "$SITE.caddy" ]] && cp -a "$SITE.caddy" "$BACKUP/dino.caddy"
mkdir -p "$SITE"
rsync -a --delete --delete-excluded index.html style.css sw.js manifest.json og-image.png js icons fonts docs "$SITE/"
sed -e "s#__DOMAIN__#$DOMAIN#" deploy/dino.caddy.template > "$SITE.caddy"
restore() {
  echo "validation failed: restoring the previous files, nothing was reloaded" >&2
  rm -rf "$SITE" "$SITE.caddy"
  [[ -d "$BACKUP/dino" ]] && cp -a "$BACKUP/dino" "$SITE"
  [[ -f "$BACKUP/dino.caddy" ]] && cp -a "$BACKUP/dino.caddy" "$SITE.caddy"
  exit 1
}
cd "$RELAY_REPO"
docker compose exec -T caddy caddy validate --config /etc/caddy/Caddyfile || restore
docker compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile
echo "published: https://$DOMAIN"
