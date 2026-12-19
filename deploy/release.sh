#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export RELEASE=${1:?Commit required}
[[ $RELEASE =~ ^[0-9a-f]{40}$ ]]
test -s "$HOME/.config/thermos/database.env"
docker network inspect n8n_default >/dev/null
compose=(docker compose --project-name thermos)
previous=$("${compose[@]}" ps -q thermos)
if [[ -n $previous ]]; then previous=$(docker inspect -f '{{.Config.Image}}' "$previous"); fi
rollback(){
  if [[ $previous =~ ^thermos:([0-9a-f]{40})$ ]]; then
    RELEASE=${BASH_REMATCH[1]} "${compose[@]}" up -d --wait --wait-timeout 90 thermos
  else
    "${compose[@]}" stop thermos
  fi
}
trap rollback ERR
"${compose[@]}" up -d --wait --wait-timeout 90 thermos
"${compose[@]}" exec -T thermos node -e '
fetch("http://127.0.0.1:3000/api/v1/workspace").then(r=>r.json()).then(w=>{
  if(!w.data?.invoices?.length || !w.data.planning?.length)process.exit(1)
})'
trap - ERR
