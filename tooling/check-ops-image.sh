#!/usr/bin/env bash
# Runs the ops image twice on an empty database, the way a release should: read-only, no capabilities.
set -euo pipefail

image=${1:?usage: tooling/check-ops-image.sh <image>}
name=ops_check_$$
postgres() { docker compose exec -T postgres psql -U postgres -qtA -v ON_ERROR_STOP=1 "$@"; }

cd "$(dirname "$0")/.."
postgres -c "create database $name"
trap 'postgres -c "drop database $name with (force)" -c "drop role $name"' EXIT

for _ in 1 2; do
  docker run --rm --read-only --cap-drop ALL --network "container:$(docker compose ps -q postgres)" \
    -e DATABASE_ADMIN_URL="postgres://postgres:${POSTGRES_PASSWORD:-development-only}@127.0.0.1/$name" \
    -e DATABASE_URL="postgres://$name:check-only@127.0.0.1/$name" \
    "$image"
done
[ "$(postgres -d "$name" -c "select count(*) from product")" = 0 ] || exit 1
