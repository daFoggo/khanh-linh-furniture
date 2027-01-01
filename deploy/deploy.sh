#!/usr/bin/env bash
set -euo pipefail

DEPLOY_TMP_CID=""
DEPLOY_TMP_DIR=""
DEPLOY_SHA=""
DEPLOY_STEP=""
DEPLOY_RESULT=""

cleanup_unpack() {
  if [ -n "$DEPLOY_TMP_CID" ]; then
    docker rm -f "$DEPLOY_TMP_CID" >/dev/null 2>&1 || true
    DEPLOY_TMP_CID=""
  fi
  if [ -n "$DEPLOY_TMP_DIR" ]; then
    rm -rf -- "$DEPLOY_TMP_DIR"
    DEPLOY_TMP_DIR=""
  fi
}

# shellcheck source=deploy/lib.sh
source "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/lib.sh"

# The step that a failure ends in is its reason, also for a command that nobody expected to fail.
finish() {
  local rc=$?
  cleanup_unpack
  if [ "$rc" -ne 0 ] && [ -n "$DEPLOY_STEP" ]; then
    write_state deploy-result "sha=$DEPLOY_SHA" "result=${DEPLOY_RESULT:-failed}" "reason=$DEPLOY_STEP"
  elif [ "$rc" -eq 0 ] && [ -n "$DEPLOY_RESULT" ]; then
    write_state deploy-result "sha=$DEPLOY_SHA" "result=$DEPLOY_RESULT" "reason="
  fi
}

# Before the release is known there is nothing to tell: the timer comes again.
interrupted() {
  DEPLOY_STEP=${DEPLOY_SHA:+interrupted}
  exit "$1"
}

has_line() {
  local file=$1 target=$2
  [ -f "$file" ] && grep -Fxq -- "$target" "$file"
}

add_line() {
  local file=$1 value=$2
  if ! has_line "$file" "$value"; then
    printf '%s\n' "$value" >>"$file"
  fi
}

remove_line() {
  local file=$1 value=$2 tmp
  [ -f "$file" ] || return 0
  tmp="${file}.tmp.$$"
  grep -Fxv -- "$value" "$file" >"$tmp" || true
  mv -f -- "$tmp" "$file"
}

read_revision() {
  local ref=$1
  docker image inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$ref" 2>/dev/null || true
}

main() {
  umask 077
  trap finish EXIT
  trap 'interrupted 143' TERM
  trap 'interrupted 130' INT
  trap 'interrupted 129' HUP

  if [ "$#" -gt 1 ]; then
    echo "usage: deploy.sh [sha]" >&2
    exit 1
  fi

  local is_manual=0 requested_sha=""
  if [ "$#" -eq 1 ]; then
    is_manual=1
    requested_sha=$1
    if ! [[ "$requested_sha" =~ ^[0-9a-f]{7,40}$ ]]; then
      printf 'error: invalid commit sha: %s\n' "$requested_sha" >&2
      exit 1
    fi
  fi

  local root=${KL_ROOT:-$HOME/khanh-linh}
  mkdir -p "$root/releases" "$root/backups" "$root/state"
  root=$(readlink -f "$root")

  local env_file="$root/.env"
  if [ ! -f "$env_file" ]; then
    printf 'error: missing env file %s\n' "$env_file" >&2
    exit 1
  fi

  local image project wait_timeout=${KL_WAIT_TIMEOUT:-90}
  image=${KL_IMAGE:-$(env_or "$env_file" KL_IMAGE ghcr.io/dafoggo/khanh-linh-furniture)}
  project=${KL_PROJECT:-$(env_or "$env_file" KL_PROJECT khanh-linh)}

  STATE_DIR="$root/state"
  local skip_file="$root/state/skip"
  local deployed_file="$root/state/deployed"
  local previous_file="$root/state/previous"

  exec 9>"$root/state/deploy.lock"
  # Not -n: the monitor holds it for an instant to see whether it is free.
  if ! flock -w 1 9; then
    if [ "$is_manual" -eq 1 ]; then
      echo "error: another deploy is already running" >&2
      exit 1
    fi
    exit 0
  fi

  local prev_sha=""
  if [ -L "$root/current" ] && [ -d "$root/current" ]; then
    prev_sha=$(basename "$(readlink -f "$root/current")")
  fi

  DEPLOY_STEP=pull
  local target_sha="" prod_sha=""
  if [ "$is_manual" -eq 0 ]; then
    if ! docker pull -q "$image:production" >/dev/null; then
      printf 'error: failed to pull %s:production\n' "$image" >&2
      exit 1
    fi
    target_sha=$(read_revision "$image:production")
    if ! [[ "$target_sha" =~ ^[0-9a-f]{7,40}$ ]]; then
      printf 'error: missing or invalid revision label on %s:production\n' "$image" >&2
      exit 1
    fi
    if [ "$target_sha" = "$prev_sha" ]; then
      exit 0
    fi
    if has_line "$skip_file" "$target_sha"; then
      printf 'release %s failed here or was left by hand; "deploy.sh %s" tries it again\n' "$target_sha" "$target_sha"
      exit 0
    fi
  else
    target_sha=$requested_sha
    docker pull "$image:production" >/dev/null 2>&1 || true
    prod_sha=$(read_revision "$image:production")
    if ! [[ "$prod_sha" =~ ^[0-9a-f]{7,40}$ ]]; then
      prod_sha=$prev_sha
    fi
  fi

  DEPLOY_SHA=$target_sha
  local kind ref
  for kind in web dashboard ops; do
    ref="$image:${kind}-${target_sha}"
    if ! docker pull -q "$ref"; then
      if [ "$is_manual" -eq 1 ] && docker image inspect "$ref" >/dev/null 2>&1; then
        printf 'warn: using cached local image %s\n' "$ref" >&2
      else
        printf 'error: failed to pull %s\n' "$ref" >&2
        exit 1
      fi
    fi
  done

  DEPLOY_STEP=unpack
  local rel_dir="$root/releases/$target_sha"
  DEPLOY_TMP_DIR="$root/releases/.tmp-${target_sha}-$$"
  rm -rf -- "$DEPLOY_TMP_DIR"
  DEPLOY_TMP_CID=$(docker create "$image:ops-${target_sha}")
  docker cp "$DEPLOY_TMP_CID:/app/deploy" "$DEPLOY_TMP_DIR"
  docker rm -f "$DEPLOY_TMP_CID" >/dev/null
  DEPLOY_TMP_CID=""

  if [ -d "$rel_dir" ]; then
    local old_dir="$root/releases/.old-${target_sha}-$$"
    mv -- "$rel_dir" "$old_dir"
    mv -- "$DEPLOY_TMP_DIR" "$rel_dir"
    DEPLOY_TMP_DIR=""
    rm -rf -- "$old_dir"
  else
    mv -- "$DEPLOY_TMP_DIR" "$rel_dir"
    DEPLOY_TMP_DIR=""
  fi

  run_compose() {
    local dir=$1
    shift
    KL_ROOT="$root" KL_IMAGE="$image" KL_PROJECT="$project" "$dir/compose.sh" "$@"
  }

  DEPLOY_STEP=pull
  # Before the backup: a registry that is down must not stop a service or mark this release as bad.
  if ! run_compose "$rel_dir" pull -q --policy missing postgres cloudflared; then
    echo "error: failed to pull the images of postgres and cloudflared" >&2
    exit 1
  fi

  DEPLOY_STEP=database
  local pg_id
  pg_id=$(run_compose "$rel_dir" ps -q --status running postgres)
  if [ -z "$pg_id" ]; then
    run_compose "$rel_dir" up -d --wait --wait-timeout "$wait_timeout" postgres
  fi

  local table_count
  table_count=$(run_compose "$rel_dir" exec -T postgres psql -U postgres -d khanh_linh -qtA \
    -c "SELECT count(*) FROM pg_tables WHERE schemaname NOT IN ('pg_catalog', 'information_schema')")
  if ! [[ "$table_count" =~ ^[0-9]+$ ]]; then
    echo "error: could not read table count from postgres" >&2
    exit 1
  fi

  if [ "$table_count" -gt 0 ]; then
    DEPLOY_STEP=backup
    local backup_rc=0
    KL_ROOT="$root" KL_IMAGE="$image" KL_PROJECT="$project" "$rel_dir/backup.sh" deploy || backup_rc=$?
    if [ "$backup_rc" -eq 75 ]; then
      echo "warn: pre-deploy backup upload failed; continuing with local dump" >&2
    elif [ "$backup_rc" -ne 0 ]; then
      printf 'error: pre-deploy backup failed (exit %s); aborting deploy\n' "$backup_rc" >&2
      exit "$backup_rc"
    fi
  fi

  if [ "$is_manual" -eq 0 ] || ! has_line "$deployed_file" "$target_sha"; then
    DEPLOY_STEP=migration
    if ! run_compose "$rel_dir" run --rm --no-deps ops; then
      add_line "$skip_file" "$target_sha"
      printf 'error: migration failed for %s; running release left unchanged\n' "$target_sha" >&2
      exit 1
    fi
  fi

  DEPLOY_STEP=health
  if ! run_compose "$rel_dir" up -d --wait --wait-timeout "$wait_timeout"; then
    local svc cid status
    for svc in postgres dashboard web cloudflared; do
      cid=$(run_compose "$rel_dir" ps -aq "$svc" 2>/dev/null || true)
      [ -n "$cid" ] || continue
      status=$(docker inspect --format '{{.State.Status}}/{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$cid" 2>/dev/null || echo unknown)
      if [ "$status" != "running/healthy" ] && [ "$status" != "running/none" ]; then
        printf '=== logs for %s (%s) ===\n' "$svc" "$status" >&2
        docker logs --tail 50 "$cid" >&2 || true
      fi
    done

    add_line "$skip_file" "$target_sha"
    if [ -n "$prev_sha" ] && [ "$prev_sha" != "$target_sha" ] && [ -x "$root/releases/$prev_sha/compose.sh" ]; then
      printf 'error: release %s failed health check; restoring %s\n' "$target_sha" "$prev_sha" >&2
      if run_compose "$root/releases/$prev_sha" up -d --wait --wait-timeout "$wait_timeout"; then
        DEPLOY_RESULT=rolled-back
      else
        DEPLOY_STEP=rollback
        printf 'error: rollback to %s also failed\n' "$prev_sha" >&2
      fi
    else
      printf 'error: release %s failed health check; no previous release to roll back to\n' "$target_sha" >&2
    fi
    exit 1
  fi

  DEPLOY_STEP=switch
  add_line "$deployed_file" "$target_sha"
  if [ -n "$prev_sha" ] && [ "$prev_sha" != "$target_sha" ]; then
    local prev_tmp="${previous_file}.tmp.$$"
    printf '%s\n' "$prev_sha" >"$prev_tmp"
    mv -f -- "$prev_tmp" "$previous_file"
  fi

  local link_tmp="$root/.current.tmp.$$"
  ln -sfn "releases/$target_sha" "$link_tmp"
  mv -Tf "$link_tmp" "$root/current"

  if [ "$is_manual" -eq 1 ]; then
    remove_line "$skip_file" "$target_sha"
    if [ -n "$prod_sha" ] && [ "$prod_sha" != "$target_sha" ]; then
      add_line "$skip_file" "$prod_sha"
    fi
  fi

  local keep_prev="" tag tag_sha
  if [ -f "$previous_file" ]; then
    keep_prev=$(tr -d '\r\n' <"$previous_file")
  fi

  while IFS= read -r ref; do
    [ -n "$ref" ] || continue
    tag=${ref#"$image:"}
    if [[ "$tag" =~ ^(web|dashboard|ops)-([0-9a-f]{7,40})$ ]]; then
      tag_sha=${BASH_REMATCH[2]}
      if [ "$tag_sha" != "$target_sha" ] && [ "$tag_sha" != "$keep_prev" ]; then
        docker image rm "$ref" >/dev/null 2>&1 || true
      fi
    fi
  done < <(docker image ls --format '{{.Repository}}:{{.Tag}}' "$image")

  DEPLOY_RESULT=ok
  # The monitor of this release. A server without the service, or one where it is broken, still has its release.
  systemctl --user --no-block restart khanh-linh-monitor.service ||
    echo "warn: could not restart khanh-linh-monitor.service" >&2
}

main "$@"
