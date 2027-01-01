#!/usr/bin/env bash
# Runs the image the way production should: read-only, no capabilities, no extra files.
set -euo pipefail
export MSYS_NO_PATHCONV=1 # Git Bash on Windows rewrites /paths otherwise

cd "$(dirname "$0")/.."

wait_healthy() {
  local cid=$1 health=""
  for _ in $(seq 40); do
    health=$(docker inspect "$cid" --format '{{.State.Health.Status}}')
    [ "$health" = starting ] || break
    sleep 1
  done
  [ "$health" = healthy ] || {
    echo "FAIL: health is $health" >&2
    docker logs "$cid" >&2 || true
    exit 1
  }
}

stop_clean() {
  local cid=$1 code
  docker stop "$cid" >/dev/null
  code=$(docker inspect "$cid" --format '{{.State.ExitCode}}')
  [ "$code" = 0 ] || {
    echo "FAIL: exit code $code" >&2
    docker logs "$cid" >&2 || true
    exit 1
  }
}

make_large_photo() {
  (cd packages/db && node --input-type=module -e '
    import sharp from "sharp"
    const [kind] = process.argv.slice(1)
    const background = { r: 200, g: 90, b: 40, alpha: 0.5 }
    const photo = sharp({ create: { width: 8192, height: 6144, channels: 4, background } })
    const file = kind === "clear-png"
      ? photo.png()
      : photo.flatten().withMetadata({ orientation: 6 }).jpeg()
    process.stdout.write(await file.toBuffer())
  ' "$1")
}

check_photos() {
  local web_image=${1:?usage: tooling/check-image.sh photos <web-image> <dashboard-image> [ops-image]}
  local dash_image=${2:?usage: tooling/check-image.sh photos <web-image> <dashboard-image> [ops-image]}
  local ops_image=${3:-}
  name="photo_check_$$"
  vol="photo_check_$$"
  dash_id="" web_id="" tmp_webp="" tmp_hdr="" pg="" pg_net="" pg_ip=""

  pg=$(docker compose ps -q postgres 2>/dev/null || true)
  if [ -z "$pg" ]; then
    pg=$(docker ps -q --filter "ancestor=postgres:18.7-alpine" | head -n 1)
  fi
  [ -n "$pg" ] || { echo "FAIL: postgres container is not running" >&2; exit 1; }

  pg_net=$(docker inspect "$pg" --format '{{range $k,$v := .NetworkSettings.Networks}}{{$k}}{{"\n"}}{{end}}' | head -n 1)
  pg_ip=$(docker inspect "$pg" --format '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{"\n"}}{{end}}' | head -n 1)
  [ -n "$pg_net" ] && [ -n "$pg_ip" ] || { echo "FAIL: could not inspect postgres network" >&2; exit 1; }

  psql_pg() { docker exec -i "$pg" psql -U postgres -qtA -v ON_ERROR_STOP=1 "$@"; }
  fail_photos() {
    echo "FAIL: $1" >&2
    [ -n "$dash_id" ] && docker logs "$dash_id" >&2 || true
    [ -n "$web_id" ] && docker logs "$web_id" >&2 || true
    exit 1
  }

  cleanup() {
    [ -n "$dash_id" ] && docker rm -f "$dash_id" >/dev/null 2>&1 || true
    [ -n "$web_id" ] && docker rm -f "$web_id" >/dev/null 2>&1 || true
    docker volume rm -f "$vol" >/dev/null 2>&1 || true
    [ -n "$tmp_webp" ] && rm -f "$tmp_webp" || true
    [ -n "$tmp_hdr" ] && rm -f "$tmp_hdr" || true
    psql_pg -c "drop database if exists $name with (force)" -c "drop role if exists $name" >/dev/null 2>&1 || true
  }
  trap cleanup EXIT

  psql_pg -c "create database $name" >/dev/null
  docker volume create "$vol" >/dev/null
  docker run --rm --user 0:0 --entrypoint chown -v "$vol:/data" "$dash_image" 1000:1000 /data

  local admin_url="postgres://postgres:${POSTGRES_PASSWORD:-development-only}@$pg_ip/$name"
  local app_url="postgres://$name:check-only@$pg_ip/$name"
  if [ -n "$ops_image" ]; then
    docker run --rm --read-only --cap-drop ALL --network "$pg_net" \
      -e "DATABASE_ADMIN_URL=$admin_url" \
      -e "DATABASE_URL=$app_url" \
      "$ops_image" >/dev/null
  else
    DATABASE_ADMIN_URL="postgres://postgres:${POSTGRES_PASSWORD:-development-only}@127.0.0.1:5432/$name" \
      DATABASE_URL="postgres://$name:check-only@127.0.0.1:5432/$name" \
      node packages/db/scripts/migrate.ts >/dev/null
  fi

  psql_pg -d "$name" <<'SQL' >/dev/null
insert into "user" (email, name, role, password_hash)
values ('check@example.test', 'Check', 'staff', 'unused');
insert into session (token_hash, user_id, expires_at)
select encode(sha256('check-session-token'::bytea), 'hex'), id, now() + interval '1 hour'
from "user" where email = 'check@example.test';
SQL

  # Memory and /tmp as in deploy/compose.yaml
  dash_id=$(docker run -d --read-only --cap-drop ALL -p 127.0.0.1::3000 \
    --memory 512m --tmpfs /tmp:size=256m,mode=1777 \
    --network "$pg_net" \
    --env-file apps/web/.env.example \
    -e "APP_URL=http://localhost:3000" \
    -e "DATABASE_URL=$app_url" \
    -e "DATA_DIR=/data" \
    -v "$vol:/data" \
    "$dash_image")
  wait_healthy "$dash_id"

  local dash_url="http://$(docker port "$dash_id" 3000/tcp)"
  local sample="prototype/design/img/c-ban-tra-tron.webp"

  local guest_res
  guest_res=$(curl -sS -w "%{http_code}" -X POST \
    -H "Origin: http://localhost:3000" \
    --data-binary "@$sample" \
    "$dash_url/dashboard/api/photos") || fail_photos "guest upload failed"
  [ "${guest_res: -3}" = "401" ] || fail_photos "guest upload answered ${guest_res: -3}: $guest_res"

  local upload_res upload_status upload_body photo_id
  upload_res=$(curl -sS -w "%{http_code}" -X POST \
    -H "Origin: http://localhost:3000" \
    -H "Cookie: session=check-session-token" \
    --data-binary "@$sample" \
    "$dash_url/dashboard/api/photos") || fail_photos "photo upload failed"
  upload_status="${upload_res: -3}"
  upload_body="${upload_res%???}"
  [ "$upload_status" = "201" ] || fail_photos "photo upload answered $upload_status: $upload_body"
  photo_id=$(grep -oE '"id":"[0-9a-f]{32}"' <<<"$upload_body" | sed 's/"id":"//;s/"//' || true)
  [ -n "$photo_id" ] || fail_photos "unexpected upload response: $upload_body"
  grep -q '"width":720' <<<"$upload_body" || fail_photos "wrong width in $upload_body"
  grep -q '"height":720' <<<"$upload_body" || fail_photos "wrong height in $upload_body"
  grep -q '"transparent":true' <<<"$upload_body" || fail_photos "wrong transparency in $upload_body"

  # Decoded, both are over 100 MB, so libvips needs /tmp. The second fails when the first is still there.
  local kind
  for kind in turned-jpeg clear-png; do
    upload_res=$(make_large_photo "$kind" | curl -sS -w "%{http_code}" -X POST \
      -H "Origin: http://localhost:3000" \
      -H "Cookie: session=check-session-token" \
      --data-binary @- \
      "$dash_url/dashboard/api/photos") || fail_photos "upload of $kind failed"
    [ "${upload_res: -3}" = "201" ] || fail_photos "a $kind of 50 MP answered ${upload_res: -3}: $upload_res"
  done

  psql_pg -d "$name" -c "insert into room (slug, name, alt, photo_id, focus_x, focus_y, position)
    values ('phong-thu', 'Phòng thử', 'Bàn tròn', '$photo_id', 50, 50, 0)" >/dev/null

  # Memory and processes as in deploy/compose.yaml
  web_id=$(docker run -d --read-only --cap-drop ALL -p 127.0.0.1::3000 \
    --memory 384m --pids-limit 128 \
    --network "$pg_net" \
    --env-file apps/web/.env.example \
    -e "NODE_OPTIONS=--max-old-space-size=200" \
    -e "DATABASE_URL=$app_url" \
    -e "DATA_DIR=/data" \
    -v "$vol:/data:ro" \
    "$web_image")
  wait_healthy "$web_id"

  local web_url="http://$(docker port "$web_id" 3000/tcp)"
  tmp_webp=$(mktemp)
  tmp_hdr=$(mktemp)
  local curl_webp="$tmp_webp" curl_hdr="$tmp_hdr" curl_null="/dev/null"
  if command -v cygpath >/dev/null 2>&1; then
    curl_webp=$(cygpath -w "$tmp_webp")
    curl_hdr=$(cygpath -w "$tmp_hdr")
    curl_null="NUL"
  fi

  local get_status
  get_status=$(curl -sS -D "$curl_hdr" -o "$curl_webp" -w "%{http_code}" \
    "$web_url/anh/${photo_id}-400.webp") || fail_photos "GET /anh failed"
  [ "$get_status" = "200" ] || fail_photos "GET /anh/${photo_id}-400.webp answered $get_status"
  grep -iq '^content-type: *image/webp' "$tmp_hdr" || fail_photos "wrong content-type: $(cat "$tmp_hdr")"
  grep -iq '^cache-control: *public, max-age=31536000, immutable' "$tmp_hdr" || fail_photos "wrong cache-control: $(cat "$tmp_hdr")"

  local magic
  magic=$(od -An -tx1 -N12 "$tmp_webp" | tr -d ' \n\r')
  case "$magic" in
    52494646????????57454250) ;;
    *) fail_photos "served photo is not webp (magic=$magic)" ;;
  esac

  local head_status
  head_status=$(curl -sS -I -o "$curl_null" -w "%{http_code}" \
    "$web_url/anh/${photo_id}-400.webp") || fail_photos "HEAD /anh failed"
  [ "$head_status" = "200" ] || fail_photos "HEAD /anh answered $head_status"

  local share
  share=$(curl -sSL -o "$curl_webp" -w "%{http_code} %{content_type}" \
    "$web_url/anh/chia-se/theo-phong/phong-thu-00000000.jpg") || fail_photos "GET of a share image failed"
  [ "$share" = "200 image/jpeg" ] || fail_photos "the share image answered $share"
  magic=$(od -An -tx1 -N3 "$tmp_webp" | tr -d ' \n\r')
  [ "$magic" = "ffd8ff" ] || fail_photos "the share image is not a jpeg (magic=$magic)"
  [ "$(wc -c <"$tmp_webp")" -gt 10000 ] || fail_photos "the share image is empty"

  local orig_status trav_status
  orig_status=$(curl -sS -o "$curl_null" -w "%{http_code}" "$web_url/anh/${photo_id}")
  [ "$orig_status" = "404" ] || fail_photos "original path answered $orig_status"
  trav_status=$(curl -sS --path-as-is -o "$curl_null" -w "%{http_code}" "$web_url/anh/..%2foriginals%2f${photo_id}")
  [ "$trav_status" = "404" ] || fail_photos "traversal path answered $trav_status"

  stop_clean "$dash_id"
  stop_clean "$web_id"
  echo "OK: photos ($dash_image -> $web_image)"
}

if [ "${1:-}" = "photos" ]; then
  shift
  check_photos "$@"
  exit 0
fi

image=${1:?usage: tooling/check-image.sh <image> [web|dashboard] | photos <web> <dashboard> [ops]}
app=${2:-web}
case $app in
  web) path=/login expected=200 ;; # needs no database
  dashboard) path=/dashboard/not-a-page expected=404 ;; # needs no sign-in
  *) echo "unknown app: $app" >&2 && exit 2 ;;
esac
fail() {
  echo "FAIL: $1" >&2
  docker logs "$id" >&2 || true
  exit 1
}

id=$(docker run -d --read-only --cap-drop ALL -p 127.0.0.1::3000 \
  --env-file apps/web/.env.example "$image")
trap 'docker rm -f "$id" >/dev/null' EXIT

wait_healthy "$id"

url="http://$(docker port "$id" 3000/tcp)"
page=$(curl -sS -w "%{http_code}" "$url$path") || fail "no page"
[ "${page: -3}" = "$expected" ] || fail "$path answers ${page: -3}, not $expected"
assets=$(grep -oE '(/dashboard)?/assets/[^"]+[.](css|js)' <<<"$page" | sort -u || true)
grep -q '[.]css$' <<<"$assets" || fail "the page links no stylesheet"
for asset in $assets; do
  curl -fsS "$url$asset" | wc -c >/dev/null || fail "the page links a missing file: $asset"
done
# The first answer of a process still has the five seconds of Node.
curl -sSI "$url$path" | grep -qi '^keep-alive: timeout=95' || fail "an idle connection is closed too early"
[ "$(docker exec "$id" id -u)" = 1000 ] || fail "wrong user"

extra=$(docker exec "$id" find / -xdev \( -name '.env*' -o -name '*.tsx' -o -path /repo -o -path /pnpm \) -not -path '/proc/*' 2>/dev/null || true)
[ -z "$extra" ] || fail "extra files: $extra"

stop_clean "$id"
echo "OK: $image"
