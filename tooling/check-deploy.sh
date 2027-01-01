#!/usr/bin/env bash
set -euo pipefail
export MSYS_NO_PATHCONV=1

REG_ID=""
R2_PID=""
R2_PORT=""
TMP_ROOT=""
KL_TEST_ROOT=""
BUILD_DIR=""
R2_DIR=""
PROJECT=""
REPO=""

cleanup() {
  local ref cid
  if [ -n "$R2_PID" ]; then
    kill "$R2_PID" 2>/dev/null || true
    wait "$R2_PID" 2>/dev/null || true
  fi
  if [ -n "$KL_TEST_ROOT" ] && [ -x "$KL_TEST_ROOT/current/compose.sh" ] && [ -n "$PROJECT" ] && [ -n "$REPO" ]; then
    KL_ROOT="$KL_TEST_ROOT" KL_IMAGE="$REPO" KL_PROJECT="$PROJECT" \
      "$KL_TEST_ROOT/current/compose.sh" down --volumes --remove-orphans >/dev/null 2>&1 || true
  fi
  if [ -n "$PROJECT" ]; then
    while IFS= read -r cid; do
      [ -n "$cid" ] && docker rm -f "$cid" >/dev/null 2>&1 || true
    done < <(docker ps -aq --filter "label=com.docker.compose.project=$PROJECT" 2>/dev/null || true)
    docker volume rm -f "${PROJECT}_postgres" "${PROJECT}_photos" >/dev/null 2>&1 || true
    docker network rm "${PROJECT}_default" >/dev/null 2>&1 || true
  fi
  if [ -n "$REG_ID" ]; then
    docker rm -fv "$REG_ID" >/dev/null 2>&1 || true
  fi
  if [ -n "$REPO" ]; then
    while IFS= read -r ref; do
      [ -n "$ref" ] && docker image rm "$ref" >/dev/null 2>&1 || true
    done < <(docker image ls --format '{{.Repository}}:{{.Tag}}' "$REPO" 2>/dev/null || true)
  fi
  [ -n "$TMP_ROOT" ] && rm -rf -- "$TMP_ROOT" || true
  [ -n "$BUILD_DIR" ] && rm -rf -- "$BUILD_DIR" || true
  [ -n "$R2_DIR" ] && rm -rf -- "$R2_DIR" || true
}

fail() {
  printf 'FAIL: %s\n' "$1" >&2
  exit 1
}

pass() {
  printf 'PASS: %s\n' "$1"
}

derive_and_push() {
  local base=$1 target=$2 sha=$3 extra=${4:-} dir
  dir="$BUILD_DIR/${sha}-$(printf '%s' "$target" | tr ':/' '__')"
  mkdir -p "$dir"
  {
    printf 'FROM %s\n' "$base"
    printf 'LABEL org.opencontainers.image.revision=%s\n' "$sha"
    if [ -n "$extra" ]; then
      printf '%s\n' "$extra"
    fi
  } >"$dir/Dockerfile"
  docker build -q -t "$target" "$dir" >/dev/null
  docker push -q "$target" >/dev/null
}

promote_production() {
  local sha=$1
  docker tag "$REPO:ops-$sha" "$REPO:production"
  docker push -q "$REPO:production" >/dev/null
}

stack_ids() {
  local compose_sh=$1
  KL_ROOT="$KL_TEST_ROOT" KL_IMAGE="$REPO" KL_PROJECT="$PROJECT" \
    "$compose_sh" ps -aq | LC_ALL=C sort
}

set_env_var() {
  local file=$1 key=$2 value=$3 tmp
  tmp="${file}.tmp.$$"
  awk -v k="$key" -v v="$value" '
    BEGIN { found = 0 }
    index($0, k "=") == 1 { print k "=" v; found = 1; next }
    { print }
    END { if (!found) print k "=" v }
  ' "$file" >"$tmp"
  chmod 600 "$tmp"
  mv -f -- "$tmp" "$file"
}

start_mock_r2() {
  R2_DIR=$(mktemp -d)
  printf '200\n' >"$R2_DIR/status"
  : >"$R2_DIR/requests.log"
  local port_file="$R2_DIR/port"

  python3 - "$R2_DIR" "$port_file" <<'PY' >/dev/null 2>&1 &
import hashlib, json, os, sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

r2_dir, port_file = sys.argv[1], sys.argv[2]

class Handler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

    def do_PUT(self):
        length = int(self.headers.get("Content-Length", "0"))
        body = self.rfile.read(length) if length > 0 else b""
        auth = self.headers.get("Authorization", "")
        content_hash = self.headers.get("x-amz-content-sha256", "")
        actual_hash = hashlib.sha256(body).hexdigest()
        with open(os.path.join(r2_dir, "status"), "r", encoding="utf-8") as fh:
            desired = int(fh.read().strip())
        valid_sigv4 = auth.startswith("AWS4-HMAC-SHA256 ") and "Credential=" in auth and "Signature=" in auth
        hash_ok = content_hash == actual_hash
        status = desired if (valid_sigv4 and hash_ok) else 400
        with open(os.path.join(r2_dir, "requests.log"), "a", encoding="utf-8") as log:
            log.write(json.dumps({
                "path": self.path,
                "status": status,
                "size": len(body),
                "valid_sigv4": valid_sigv4,
                "hash_ok": hash_ok,
            }) + "\n")
        self.send_response(status)
        self.end_headers()
        if status >= 400:
            self.wfile.write(b"simulated r2 failure\n")

server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
with open(port_file, "w", encoding="utf-8") as fh:
    fh.write(str(server.server_address[1]))
server.serve_forever()
PY
  R2_PID=$!

  local i
  for i in $(seq 40); do
    if [ -s "$port_file" ]; then
      R2_PORT=$(<"$port_file")
      return 0
    fi
    sleep 0.1
  done
  fail "mock R2 server did not start"
}

main() {
  local base_web=${1:-web} base_dash=${2:-dashboard} base_ops=${3:-ops}
  local repo_root
  repo_root=$(readlink -f "$(dirname "${BASH_SOURCE[0]}")/..")
  cd "$repo_root"
  trap cleanup EXIT

  for cmd in docker flock openssl curl python3 mktemp readlink; do
    command -v "$cmd" >/dev/null 2>&1 || fail "missing required tool: $cmd"
  done

  TMP_ROOT=$(mktemp -d)
  BUILD_DIR=$(mktemp -d)
  PROJECT="klcheck$$"
  local fake_home="$TMP_ROOT/home"
  mkdir -p "$fake_home"

  # 1. Verify ops contains deploy/ (executable scripts) and web/dashboard do not.
  docker run --rm --entrypoint sh "$base_ops" -c '
    test -f /app/deploy/compose.yaml &&
    test -f /app/deploy/khanh-linh-deploy.service &&
    test -f /app/deploy/khanh-linh-deploy.timer &&
    test -f /app/deploy/khanh-linh-backup.service &&
    test -f /app/deploy/khanh-linh-backup.timer &&
    test -x /app/deploy/compose.sh &&
    test -x /app/deploy/deploy.sh &&
    test -x /app/deploy/backup.sh &&
    test -x /app/deploy/restore.sh &&
    test -x /app/deploy/install.sh &&
    test -f /app/deploy/lib.sh
  ' || fail "ops image missing deploy/ files or executable bits"
  for app_img in "$base_web" "$base_dash"; do
    found=$(docker run --rm --entrypoint sh "$app_img" -c 'find /app / -maxdepth 3 -name deploy 2>/dev/null || true')
    [ -z "$found" ] || fail "$app_img must not contain deploy/: $found"
  done
  pass "ops image holds executable deploy/; web and dashboard omit it"

  # Start local registry on a free loopback port.
  REG_ID=$(docker run -d --name "kl-check-reg-$$" -p 127.0.0.1:0:5000 registry:3.1.5)
  local reg_port
  reg_port=$(docker port "$REG_ID" 5000/tcp | head -n 1 | awk -F: '{print $NF}')
  [ -n "$reg_port" ] || fail "could not read registry port"
  REPO="127.0.0.1:${reg_port}/kl-test"
  curl -fsS -o /dev/null --retry 30 --retry-delay 1 --retry-all-errors "http://127.0.0.1:$reg_port/v2/" ||
    fail "the registry did not start"

  local sha1="1111111111111111"
  local sha2="2222222222222222"
  local sha3="3333333333333333"
  local sha4="4444444444444444"
  local sha5="5555555555555555"
  local sha6="6666666666666666"
  local sha7="7777777777777777"
  local sha8="8888888888888888"

  derive_and_push "$base_web" "$REPO:web-$sha1" "$sha1"
  derive_and_push "$base_dash" "$REPO:dashboard-$sha1" "$sha1"
  derive_and_push "$base_ops" "$REPO:ops-$sha1" "$sha1"
  promote_production "$sha1"

  # 2. install.sh permissions, no quotes, no secrets printed, idempotency.
  local kl_root="$TMP_ROOT/root"
  local install_out install_out2 env_before env_after root_mode env_mode
  install_out=$(HOME="$fake_home" XDG_CONFIG_HOME="$fake_home/.config" KL_ROOT="$kl_root" KL_SKIP_SYSTEMD=1 \
    bash "$repo_root/deploy/install.sh" "https://shop.example.test")
  root_mode=$(stat -c '%a' "$kl_root")
  env_mode=$(stat -c '%a' "$kl_root/.env")
  [ "$root_mode" = "700" ] || fail "expected root mode 700, got $root_mode"
  [ "$env_mode" = "600" ] || fail "expected .env mode 600, got $env_mode"
  ! grep -qE '^[A-Z0-9_]+=(["'\'']).*\1$' "$kl_root/.env" || fail ".env contains quoted values"
  local pg_secret
  pg_secret=$(awk -F= '/^POSTGRES_PASSWORD=/{print $2}' "$kl_root/.env")
  [ -n "$pg_secret" ] || fail "missing generated POSTGRES_PASSWORD"
  [[ "$install_out" != *"$pg_secret"* ]] || fail "install.sh printed POSTGRES_PASSWORD"
  for unit in khanh-linh-deploy.service khanh-linh-deploy.timer khanh-linh-backup.service khanh-linh-backup.timer; do
    [ -f "$fake_home/.config/systemd/user/$unit" ] || fail "missing unit $unit"
  done
  env_before=$(cat "$kl_root/.env")
  install_out2=$(HOME="$fake_home" XDG_CONFIG_HOME="$fake_home/.config" KL_ROOT="$kl_root" KL_SKIP_SYSTEMD=1 \
    bash "$repo_root/deploy/install.sh")
  env_after=$(cat "$kl_root/.env")
  [ "$env_before" = "$env_after" ] || fail "second install.sh modified .env"
  [[ "$install_out2" != *"$pg_secret"* ]] || fail "second install.sh printed POSTGRES_PASSWORD"
  pass "install.sh creates 700/600 .env without quotes or leaked secrets and is idempotent"

  # Set custom repo/project in .env so compose.sh works with env vars unset.
  set_env_var "$kl_root/.env" KL_IMAGE "$REPO"
  set_env_var "$kl_root/.env" KL_PROJECT "$PROJECT"
  KL_TEST_ROOT="$kl_root"

  # 3. First release (before current exists).
  KL_ROOT="$kl_root" KL_IMAGE="$REPO" KL_PROJECT="$PROJECT" KL_WAIT_TIMEOUT=45 \
    bash "$repo_root/deploy/deploy.sh"
  [ "$(basename "$(readlink -f "$kl_root/current")")" = "$sha1" ] || fail "current not pointing to sha1"
  local svcs
  svcs=$(KL_ROOT="$kl_root" "$kl_root/current/compose.sh" ps --services --status running)
  ! grep -qx 'cloudflared' <<<"$svcs" || fail "cloudflared must not run when TUNNEL_TOKEN is empty"
  local dash_cid web_cid
  dash_cid=$(KL_ROOT="$kl_root" "$kl_root/current/compose.sh" ps -q dashboard)
  web_cid=$(KL_ROOT="$kl_root" "$kl_root/current/compose.sh" ps -q web)
  [ "$(docker exec "$dash_cid" stat -c '%u:%g' /data)" = "1000:1000" ] || fail "dashboard /data not owned by 1000:1000"
  docker exec "$dash_cid" sh -c 'touch /data/.rw-check && rm /data/.rw-check' || fail "dashboard /data not writable"
  [ "$(docker exec "$web_cid" stat -c '%u:%g' /data)" = "1000:1000" ] || fail "web /data not owned by 1000:1000"
  if docker exec "$web_cid" sh -c 'touch /data/.ro-check' 2>/dev/null; then
    fail "web /data must be read-only"
  fi
  local initial_dumps
  initial_dumps=$(find "$kl_root/backups" -name '*.dump' | wc -l)
  [ "$initial_dumps" -eq 0 ] || fail "empty database should skip pre-deploy backup"
  pass "first release deploys before current exists with rw/ro UID 1000 volume and no cloudflared"

  # 3b. Web never gets the photo key of the dashboard.
  local web_key_out web_key_rc=0
  web_key_out=$(R2_ACCESS_KEY_ID=rw-id R2_SECRET_ACCESS_KEY=rw-secret \
    KL_ROOT="$kl_root" "$kl_root/current/compose.sh" config 2>&1) || web_key_rc=$?
  [ "$web_key_rc" -ne 0 ] || fail "compose.sh must stop when only the dashboard has an R2 key"
  [[ "$web_key_out" == *R2_WEB_* ]] || fail "compose.sh does not name the missing R2_WEB_ variable"
  web_key_out=$(R2_ACCESS_KEY_ID=rw-id R2_SECRET_ACCESS_KEY=rw-secret \
    R2_WEB_ACCESS_KEY_ID=ro-id R2_WEB_SECRET_ACCESS_KEY=ro-secret \
    KL_ROOT="$kl_root" "$kl_root/current/compose.sh" config web)
  [[ "$web_key_out" == *ro-id* && "$web_key_out" == *ro-secret* ]] || fail "web did not get its own R2 key"
  pass "web gets its own R2 key, and compose.sh stops without it"

  # 4. compose.sh from /tmp through symlink current with KL_ROOT unset.
  (
    cd /tmp
    env -u KL_ROOT -u KL_IMAGE -u KL_SHA -u KL_PROJECT "$kl_root/current/compose.sh" ps >/dev/null
    env -u KL_ROOT -u KL_IMAGE -u KL_SHA -u KL_PROJECT "$kl_root/current/compose.sh" logs --tail 5 web >/dev/null
    env -u KL_ROOT -u KL_IMAGE -u KL_SHA -u KL_PROJECT "$kl_root/current/compose.sh" \
      run --rm ops node scripts/create-owner.ts owner@example.test | grep '^Mật khẩu: .' >/dev/null
  ) || fail "compose.sh through symlink from /tmp failed"
  pass "compose.sh works from /tmp through current symlink with KL_ROOT unset"

  # 5. Same release again changes nothing.
  local ids_before ids_after
  ids_before=$(stack_ids "$kl_root/current/compose.sh")
  KL_ROOT="$kl_root" KL_IMAGE="$REPO" KL_PROJECT="$PROJECT" KL_WAIT_TIMEOUT=45 \
    bash "$kl_root/current/deploy.sh"
  ids_after=$(stack_ids "$kl_root/current/compose.sh")
  [ "$ids_before" = "$ids_after" ] || fail "re-running same release changed containers"
  [ "$(find "$kl_root/backups" -name '*.dump' | wc -l)" -eq 0 ] || fail "same release created a backup"
  pass "same release again is a no-op with identical container IDs"

  # 6 and 7. Next release (sha2): first under a held lock, then it rotates containers and writes a pre-deploy backup.
  derive_and_push "$base_web" "$REPO:web-$sha2" "$sha2"
  derive_and_push "$base_dash" "$REPO:dashboard-$sha2" "$sha2"
  derive_and_push "$base_ops" "$REPO:ops-$sha2" "$sha2"
  promote_production "$sha2"

  # 6. With a new release waiting, a held lock keeps the timer quiet and stops a deploy or restore by hand.
  local lock_out
  exec 8>"$kl_root/state/deploy.lock"
  flock -n 8 || fail "could not take the deploy lock"
  lock_out=$(KL_ROOT="$kl_root" KL_IMAGE="$REPO" KL_PROJECT="$PROJECT" bash "$kl_root/current/deploy.sh" 2>&1) ||
    fail "locked timer run should exit 0: $lock_out"
  [ -z "$lock_out" ] || fail "locked timer run should be quiet, got: $lock_out"
  ! KL_ROOT="$kl_root" KL_IMAGE="$REPO" KL_PROJECT="$PROJECT" bash "$kl_root/current/deploy.sh" "$sha2" >/dev/null 2>&1 ||
    fail "locked deploy by hand should fail"
  lock_out=$(KL_ROOT="$kl_root" bash "$kl_root/current/restore.sh" "$kl_root/.env" 2>&1) && fail "locked restore should fail"
  grep -q 'a deploy is running' <<<"$lock_out" || fail "locked restore failed for another reason: $lock_out"
  [ "$(stack_ids "$kl_root/current/compose.sh")" = "$ids_before" ] || fail "a locked run changed the containers"
  exec 8>&-
  pass "a held lock stops the timer quietly, and a deploy or restore by hand with an error"

  KL_ROOT="$kl_root" KL_IMAGE="$REPO" KL_PROJECT="$PROJECT" KL_WAIT_TIMEOUT=45 \
    bash "$kl_root/current/deploy.sh"
  [ "$(basename "$(readlink -f "$kl_root/current")")" = "$sha2" ] || fail "current not pointing to sha2"
  local ids_sha2
  ids_sha2=$(stack_ids "$kl_root/current/compose.sh")
  [ "$ids_sha2" != "$ids_before" ] || fail "sha2 should have recreated containers"
  [ "$(find "$kl_root/backups" -name 'khanh-linh-deploy-*.dump' | wc -l)" -eq 1 ] || fail "sha2 did not create deploy backup"
  pass "next release deploys, updates container IDs, and backs up database"

  # 8. Broken web (sha3) rolls back to sha2, logs unhealthy output, adds to skip, and is not retried.
  derive_and_push "$base_web" "$REPO:web-$sha3" "$sha3" 'CMD ["sh", "-c", "echo simulated web crash >&2; exit 1"]'
  derive_and_push "$base_dash" "$REPO:dashboard-$sha3" "$sha3"
  derive_and_push "$base_ops" "$REPO:ops-$sha3" "$sha3"
  promote_production "$sha3"
  local broken_out="" broken_rc=0
  broken_out=$(KL_ROOT="$kl_root" KL_IMAGE="$REPO" KL_PROJECT="$PROJECT" KL_WAIT_TIMEOUT=30 \
    bash "$kl_root/current/deploy.sh" 2>&1) || broken_rc=$?
  [ "$broken_rc" -ne 0 ] || fail "broken web release must exit non-zero"
  grep -q 'simulated web crash' <<<"$broken_out" || fail "broken web log missing from output: $broken_out"
  [ "$(basename "$(readlink -f "$kl_root/current")")" = "$sha2" ] || fail "current should stay on sha2 after rollback"
  grep -Fxq "$sha3" "$kl_root/state/skip" || fail "sha3 missing from state/skip"
  local ids_after_rb
  ids_after_rb=$(stack_ids "$kl_root/current/compose.sh")
  KL_ROOT="$kl_root" KL_IMAGE="$REPO" KL_PROJECT="$PROJECT" KL_WAIT_TIMEOUT=30 \
    bash "$kl_root/current/deploy.sh"
  [ "$(stack_ids "$kl_root/current/compose.sh")" = "$ids_after_rb" ] || fail "skipped sha3 was retried"
  pass "broken web rolls back to sha2, prints logs, and is skipped on retry"

  # 9. Release after broken one (sha4) still deploys and cleans up old sha1 images.
  derive_and_push "$base_web" "$REPO:web-$sha4" "$sha4"
  derive_and_push "$base_dash" "$REPO:dashboard-$sha4" "$sha4"
  derive_and_push "$base_ops" "$REPO:ops-$sha4" "$sha4"
  promote_production "$sha4"
  KL_ROOT="$kl_root" KL_IMAGE="$REPO" KL_PROJECT="$PROJECT" KL_WAIT_TIMEOUT=45 \
    bash "$kl_root/current/deploy.sh"
  [ "$(basename "$(readlink -f "$kl_root/current")")" = "$sha4" ] || fail "current not pointing to sha4"
  local ids_sha4
  ids_sha4=$(stack_ids "$kl_root/current/compose.sh")
  ! docker image inspect "$REPO:web-$sha1" >/dev/null 2>&1 || fail "old image web-$sha1 should have been removed"
  docker image inspect "$REPO:web-$sha2" >/dev/null 2>&1 || fail "previous image web-$sha2 must be kept"
  docker image inspect "$REPO:web-$sha4" >/dev/null 2>&1 || fail "current image web-$sha4 must be kept"
  pass "release after broken one deploys and cleans up old sha1 images"

  # A registry that is down for the other images fails before the backup, and the release is tried again later.
  derive_and_push "$base_web" "$REPO:web-$sha7" "$sha7"
  derive_and_push "$base_dash" "$REPO:dashboard-$sha7" "$sha7"
  derive_and_push "$base_ops" "$REPO:ops-$sha7" "$sha7" 'USER root
RUN sed -i "s#image: cloudflare/cloudflared:.*#image: 127.0.0.1:1/missing:1#" /app/deploy/compose.yaml'
  promote_production "$sha7"
  local dumps_before_pull pull_out="" pull_rc=0
  dumps_before_pull=$(find "$kl_root/backups" -name '*.dump' | wc -l)
  pull_out=$(KL_ROOT="$kl_root" KL_IMAGE="$REPO" KL_PROJECT="$PROJECT" KL_WAIT_TIMEOUT=45 \
    bash "$kl_root/current/deploy.sh" 2>&1) || pull_rc=$?
  [ "$pull_rc" -ne 0 ] || fail "a missing image must fail the release"
  grep -q 'failed to pull the images of postgres and cloudflared' <<<"$pull_out" || fail "release failed for another reason: $pull_out"
  ! grep -Fxq "$sha7" "$kl_root/state/skip" || fail "a registry that is down marked sha7 as bad"
  [ "$(find "$kl_root/backups" -name '*.dump' | wc -l)" -eq "$dumps_before_pull" ] || fail "the images were pulled after the backup"
  [ "$(stack_ids "$kl_root/current/compose.sh")" = "$ids_sha4" ] || fail "a missing image changed the containers"
  pass "a registry that is down stops a release before the backup and does not mark it as bad"

  # 10. Failed migration (sha5) leaves running container IDs untouched and skips sha5.
  derive_and_push "$base_web" "$REPO:web-$sha5" "$sha5"
  derive_and_push "$base_dash" "$REPO:dashboard-$sha5" "$sha5"
  derive_and_push "$base_ops" "$REPO:ops-$sha5" "$sha5" 'CMD ["sh", "-c", "echo simulated migration failure >&2; exit 42"]'
  promote_production "$sha5"
  local mig_rc=0
  KL_ROOT="$kl_root" KL_IMAGE="$REPO" KL_PROJECT="$PROJECT" KL_WAIT_TIMEOUT=45 \
    bash "$kl_root/current/deploy.sh" >/dev/null 2>&1 || mig_rc=$?
  [ "$mig_rc" -ne 0 ] || fail "failed migration must exit non-zero"
  [ "$(stack_ids "$kl_root/current/compose.sh")" = "$ids_sha4" ] || fail "failed migration changed running containers"
  grep -Fxq "$sha5" "$kl_root/state/skip" || fail "sha5 missing from state/skip"
  pass "failed migration leaves running containers unchanged and skips sha5"

  # 11. Manual rollback to sha2 skips migrate, puts current production into skip, holds against timer.
  promote_production "$sha4"
  local rb_out
  rb_out=$(KL_ROOT="$kl_root" KL_IMAGE="$REPO" KL_PROJECT="$PROJECT" KL_WAIT_TIMEOUT=45 \
    bash "$kl_root/current/deploy.sh" "$sha2" 2>&1)
  ! grep -q 'database is up to date' <<<"$rb_out" || fail "manual rollback should skip migrate for deployed sha2"
  [ "$(basename "$(readlink -f "$kl_root/current")")" = "$sha2" ] || fail "manual rollback did not switch current to sha2"
  grep -Fxq "$sha4" "$kl_root/state/skip" || fail "manual rollback did not skip sha4"
  local ids_manual
  ids_manual=$(stack_ids "$kl_root/current/compose.sh")
  KL_ROOT="$kl_root" KL_IMAGE="$REPO" KL_PROJECT="$PROJECT" KL_WAIT_TIMEOUT=45 \
    bash "$kl_root/current/deploy.sh"
  [ "$(basename "$(readlink -f "$kl_root/current")")" = "$sha2" ] || fail "timer overrode manual rollback"
  [ "$(stack_ids "$kl_root/current/compose.sh")" = "$ids_manual" ] || fail "timer recreated containers after manual rollback"
  pass "manual rollback skips migrate and holds against timer run"

  # 12. restore.sh: a bad file and a failed migration change nothing; a good copy replaces all, also a newer table.
  local hold_session="const{Client}=require('pg');const c=new Client({connectionString:process.env.DATABASE_ADMIN_URL});c.connect().then(()=>c.query('select pg_sleep(120)'))"
  local dump_path src_counts bad_dump="$TMP_ROOT/bad.dump" old_dbs
  db_sql() {
    KL_ROOT="$kl_root" "$kl_root/current/compose.sh" exec -T postgres \
      psql -U postgres -d "$1" -qtA -v ON_ERROR_STOP=1 -c "$2" </dev/null
  }
  count_rows() {
    db_sql khanh_linh "SELECT table_name || '=' || (xpath('/row/cnt/text()', query_to_xml(format('SELECT count(*) AS cnt FROM %I.%I', table_schema, table_name), false, true, '')))[1]::text FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name"
  }
  databases() {
    db_sql postgres "SELECT datname FROM pg_database WHERE datname LIKE 'khanh_linh%' ORDER BY 1"
  }
  dump_path=$(KL_ROOT="$kl_root" bash "$kl_root/current/backup.sh" daily)
  [ -f "$dump_path" ] || fail "backup.sh daily did not output an existing file"
  src_counts=$(count_rows)
  grep -q '^user=1$' <<<"$src_counts" || fail "expected owner row in the database"
  # As after a later migration: this table would make "pg_restore --clean" fail.
  db_sql khanh_linh 'CREATE TABLE later AS SELECT id AS user_id FROM "user"; ALTER TABLE later ADD FOREIGN KEY (user_id) REFERENCES "user" (id)'

  echo "not a dump" >"$bad_dump"
  ! KL_ROOT="$kl_root" KL_WAIT_TIMEOUT=45 "$kl_root/current/restore.sh" "$bad_dump" >/dev/null 2>&1 || fail "restore.sh accepted a bad file"
  [ "$(stack_ids "$kl_root/current/compose.sh")" = "$ids_manual" ] || fail "a bad file changed the containers"
  [ "$(databases)" = khanh_linh ] || fail "a bad file left a database: $(databases)"

  # KL_SHA picks the ops image of sha5, whose migration fails, after the swap.
  local swap_out="" swap_rc=0
  swap_out=$(KL_SHA="$sha5" KL_ROOT="$kl_root" KL_WAIT_TIMEOUT=45 "$kl_root/current/restore.sh" "$dump_path" 2>&1) || swap_rc=$?
  [ "$swap_rc" -eq 42 ] || fail "restore.sh with a failing migration should exit 42, got $swap_rc: $swap_out"
  [ "$(databases)" = khanh_linh ] || fail "failed restore left a database: $(databases)"
  grep -qx 'later=1' <<<"$(count_rows)" || fail "failed restore did not put the old database back"

  # An interrupt during a long migration, like Ctrl-C: the container of ops lives on and holds a session.
  derive_and_push "$base_web" "$REPO:web-$sha8" "$sha8"
  derive_and_push "$base_dash" "$REPO:dashboard-$sha8" "$sha8"
  derive_and_push "$base_ops" "$REPO:ops-$sha8" "$sha8" "CMD [\"node\", \"-e\", \"$hold_session\"]"
  local stop_pid stop_rc=0 held=""
  KL_SHA="$sha8" KL_ROOT="$kl_root" KL_WAIT_TIMEOUT=45 setsid "$kl_root/current/restore.sh" "$dump_path" >"$TMP_ROOT/stop.log" 2>&1 &
  stop_pid=$!
  for _ in $(seq 60); do
    held=$(db_sql postgres "SELECT count(*) FROM pg_stat_activity WHERE datname = 'khanh_linh' AND query LIKE '%pg_sleep(120)%'")
    [ "$held" != 1 ] || break
    sleep 1
  done
  [ "$held" = 1 ] || fail "the long migration did not start: $(cat "$TMP_ROOT/stop.log")"
  kill -TERM -- "-$stop_pid"
  wait "$stop_pid" || stop_rc=$?
  [ "$stop_rc" -ne 0 ] || fail "an interrupted restore must exit non-zero"
  [ "$(databases)" = khanh_linh ] || fail "interrupted restore left a database: $(databases) $(cat "$TMP_ROOT/stop.log")"
  grep -qx 'later=1' <<<"$(count_rows)" || fail "interrupted restore did not put the old database back"
  [ "$(KL_ROOT="$kl_root" "$kl_root/current/compose.sh" ps --services --status running | sort | tr '\n' ' ')" = "dashboard postgres web " ] ||
    fail "interrupted restore left the site stopped"

  KL_ROOT="$kl_root" KL_WAIT_TIMEOUT=45 "$kl_root/current/restore.sh" "$dump_path" >/dev/null || fail "restore.sh failed"
  [ "$(count_rows)" = "$src_counts" ] || fail "restored row counts differ"
  old_dbs=$(databases | grep -c '^khanh_linh_before_' || true)
  [ "$old_dbs" -eq 1 ] || fail "restore.sh should keep the old database"
  db_sql khanh_linh 'SET ROLE khanh_linh_app; SELECT count(*) FROM "user"' >/dev/null || fail "the app cannot read the restored database"
  docker exec "$(KL_ROOT="$kl_root" "$kl_root/current/compose.sh" ps -q web)" \
    wget -qO /dev/null http://127.0.0.1:3000/api/health || fail "web is not healthy after the restore"
  pass "restore.sh changes nothing on a bad file, a failed migration or an interrupt, and a good copy replaces the database and keeps the old one"

  # 13. .part files are never counted or deleted by rotation; failing dump leaves no finished or .part file.
  local sentinel_part="$kl_root/backups/khanh-linh-daily-20200101T000000Z-0000001.dump.part"
  touch "$sentinel_part"
  local i fake_files=()
  for i in $(seq -w 1 14); do
    local fake="$kl_root/backups/khanh-linh-daily-202601${i}T000000Z-0000001.dump"
    touch "$fake"
    fake_files+=("$fake")
  done
  KL_ROOT="$kl_root" bash "$kl_root/current/backup.sh" daily >/dev/null
  [ -f "$sentinel_part" ] || fail ".part file must not be touched by rotation"
  [ ! -e "${fake_files[0]}" ] || fail "oldest daily dump should have been rotated out"
  rm -f -- "$sentinel_part" "${fake_files[@]}"

  local before_dumps fail_dump_rc=0
  before_dumps=$(find "$kl_root/backups" -name '*.dump' | wc -l)
  KL_ROOT="$kl_root" "$kl_root/current/compose.sh" stop postgres >/dev/null
  KL_ROOT="$kl_root" bash "$kl_root/current/backup.sh" daily >/dev/null 2>&1 || fail_dump_rc=$?
  KL_ROOT="$kl_root" "$kl_root/current/compose.sh" up -d --wait --wait-timeout 45 postgres >/dev/null
  [ "$fail_dump_rc" -ne 0 ] || fail "failing dump must exit non-zero"
  [ "$(find "$kl_root/backups" -name '*.dump' | wc -l)" -eq "$before_dumps" ] || fail "failing dump left a finished dump"
  [ "$(find "$kl_root/backups" -name '*.part' | wc -l)" -eq 0 ] || fail "failing dump left a .part file"
  pass ".part files are ignored by rotation and failing dump leaves no dump or .part file"

  # 14. R2 backup upload: partial config, failed upload, pre-deploy warn-only, and successful upload.
  local r2_secret="super-secret-r2-token-value-check" r2_access="test-r2-access-key"
  start_mock_r2

  set_env_var "$kl_root/.env" BACKUP_R2_ACCOUNT_ID "test-acct"
  set_env_var "$kl_root/.env" BACKUP_R2_BUCKET "test-bucket"
  local partial_rc=0
  KL_ROOT="$kl_root" bash "$kl_root/current/backup.sh" daily >/dev/null 2>&1 || partial_rc=$?
  [ "$partial_rc" -ne 0 ] || fail "partial BACKUP_R2_* config must exit non-zero"

  set_env_var "$kl_root/.env" BACKUP_R2_ACCESS_KEY_ID "$r2_access"
  set_env_var "$kl_root/.env" BACKUP_R2_SECRET_ACCESS_KEY "$r2_secret"
  set_env_var "$kl_root/.env" BACKUP_R2_ENDPOINT "http://127.0.0.1:${R2_PORT}"

  printf '500\n' >"$R2_DIR/status"
  local fail_up_out="" fail_up_rc=0 dumps_before_up
  dumps_before_up=$(find "$kl_root/backups" -name 'khanh-linh-daily-*.dump' | wc -l)
  fail_up_out=$(KL_ROOT="$kl_root" bash "$kl_root/current/backup.sh" daily 2>&1) || fail_up_rc=$?
  [ "$fail_up_rc" -eq 75 ] || fail "failed upload should exit 75, got $fail_up_rc: $fail_up_out"
  [[ "$fail_up_out" != *"$r2_secret"* ]] || fail "failed upload leaked secret"
  [ "$(find "$kl_root/backups" -name 'khanh-linh-daily-*.dump' | wc -l)" -gt "$dumps_before_up" ] || fail "failed upload did not keep local dump"

  derive_and_push "$base_web" "$REPO:web-$sha6" "$sha6"
  derive_and_push "$base_dash" "$REPO:dashboard-$sha6" "$sha6"
  derive_and_push "$base_ops" "$REPO:ops-$sha6" "$sha6"
  promote_production "$sha6"
  local warn_out
  warn_out=$(KL_ROOT="$kl_root" KL_IMAGE="$REPO" KL_PROJECT="$PROJECT" KL_WAIT_TIMEOUT=45 \
    bash "$kl_root/current/deploy.sh" 2>&1)
  grep -q 'pre-deploy backup upload failed' <<<"$warn_out" || fail "missing warn on pre-deploy upload failure: $warn_out"
  [[ "$warn_out" != *"$r2_secret"* ]] || fail "deploy output leaked R2 secret"
  [ "$(basename "$(readlink -f "$kl_root/current")")" = "$sha6" ] || fail "deploy should proceed when only upload fails"

  printf '200\n' >"$R2_DIR/status"
  local ok_up_out
  ok_up_out=$(KL_ROOT="$kl_root" bash "$kl_root/current/backup.sh" daily 2>&1)
  [[ "$ok_up_out" != *"$r2_secret"* ]] || fail "upload output leaked R2 secret"
  python3 - "$R2_DIR/requests.log" <<'PY' || fail "mock R2 did not receive a valid signed 200 PUT"
import json, sys
rows = [json.loads(line) for line in open(sys.argv[1], encoding="utf-8") if line.strip()]
ok = [r for r in rows if r["status"] == 200 and r["valid_sigv4"] and r["hash_ok"] and r["size"] > 0]
assert ok, f"no valid 200 PUT in {rows}"
PY
  pass "R2 backup rejects partial config, keeps local copy on failed upload, warns before deploy, and succeeds with SigV4 without leaking secrets"
}

main "$@"
