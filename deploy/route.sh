#!/usr/bin/env bash
# Add only the Thermos site on the existing Caddy host.
set -euo pipefail
file="$HOME/n8n/Caddyfile"
route="$(dirname "$0")/Caddyfile"
test -s "$file"
if grep -Fq 'brevane.ybelatar.com' "$file"; then
  grep -Fq 'reverse_proxy thermos:3000' "$file" || { echo "Existing route needs review"; exit 1; }
  exit 0
fi
backup=$(mktemp "$HOME/n8n/Caddyfile.thermos.XXXXXX")
cp "$file" "$backup"
trap 'cat "$backup" > "$file"' ERR
printf '\n' >> "$file"
cat "$route" >> "$file"
docker exec n8n-caddy-1 caddy validate --config /etc/caddy/Caddyfile
docker exec n8n-caddy-1 caddy reload --config /etc/caddy/Caddyfile
trap - ERR
