#!/usr/bin/env bash
set -euo pipefail

BACKUP_PART_FILE=""
BACKUP_KIND=""
BACKUP_DUMP=failed
BACKUP_UPLOAD=off
BACKUP_PRUNE=off

finish() {
  if [ -n "$BACKUP_PART_FILE" ]; then
    rm -f -- "$BACKUP_PART_FILE"
  fi
  if [ -n "$BACKUP_KIND" ]; then
    write_state "backup-$BACKUP_KIND" "dump=$BACKUP_DUMP" "upload=$BACKUP_UPLOAD" "prune=$BACKUP_PRUNE"
  fi
}

# shellcheck source=deploy/lib.sh
source "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/lib.sh"

rotate_backups() {
  local backup_dir=$1 kind=$2 keep=$3
  local matches=() path name count remove_count i
  shopt -s nullglob
  for path in "$backup_dir"/khanh-linh-"$kind"-[0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]T[0-9][0-9][0-9][0-9][0-9][0-9]Z-[0-9]*.dump; do
    name=$(basename "$path")
    if [[ "$name" =~ ^khanh-linh-${kind}-[0-9]{8}T[0-9]{6}Z-[0-9]+\.dump$ ]]; then
      matches+=("$path")
    fi
  done
  shopt -u nullglob

  count=${#matches[@]}
  if [ "$count" -le "$keep" ]; then
    return 0
  fi

  mapfile -t matches < <(printf '%s\n' "${matches[@]}" | LC_ALL=C sort)
  remove_count=$((count - keep))
  for ((i = 0; i < remove_count; i++)); do
    rm -f -- "${matches[$i]}"
  done
}

main() {
  umask 077
  trap finish EXIT
  trap 'exit 143' TERM
  trap 'exit 130' INT
  trap 'exit 129' HUP

  local kind=${1:-daily} keep
  case "$kind" in
    daily) keep=14 ;;
    deploy) keep=5 ;;
    *)
      echo "usage: backup.sh [daily|deploy]" >&2
      exit 1
      ;;
  esac
  if [ "$#" -gt 1 ]; then
    echo "usage: backup.sh [daily|deploy]" >&2
    exit 1
  fi

  local script_dir root env_file backup_dir
  script_dir=$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")
  root=$(resolve_root "$script_dir")
  env_file="$root/.env"
  backup_dir="$root/backups"
  STATE_DIR="$root/state"
  BACKUP_KIND=$kind

  if [ ! -f "$env_file" ]; then
    printf 'error: missing env file %s\n' "$env_file" >&2
    exit 1
  fi
  mkdir -p "$backup_dir"

  local r2_account_id="" r2_bucket="" r2_access_key="" r2_secret_key="" r2_endpoint=""
  r2_account_id=$(env_or "$env_file" BACKUP_R2_ACCOUNT_ID)
  r2_bucket=$(env_or "$env_file" BACKUP_R2_BUCKET)
  r2_access_key=$(env_or "$env_file" BACKUP_R2_ACCESS_KEY_ID)
  r2_secret_key=$(env_or "$env_file" BACKUP_R2_SECRET_ACCESS_KEY)
  r2_endpoint=$(env_or "$env_file" BACKUP_R2_ENDPOINT)

  local r2_count=0
  [ -n "$r2_account_id" ] && r2_count=$((r2_count + 1))
  [ -n "$r2_bucket" ] && r2_count=$((r2_count + 1))
  [ -n "$r2_access_key" ] && r2_count=$((r2_count + 1))
  [ -n "$r2_secret_key" ] && r2_count=$((r2_count + 1))
  if [ "$r2_count" -gt 0 ] && [ "$r2_count" -lt 4 ]; then
    echo "error: set all four BACKUP_R2_* variables or leave all empty" >&2
    exit 1
  fi
  if [ "$r2_count" -eq 0 ] && [ -n "$r2_endpoint" ]; then
    echo "error: BACKUP_R2_ENDPOINT requires all four BACKUP_R2_* variables" >&2
    exit 1
  fi

  [ "$r2_count" -eq 0 ] || BACKUP_UPLOAD=failed

  local filename final_file
  filename="khanh-linh-${kind}-$(date -u +%Y%m%dT%H%M%SZ)-$(printf '%07d' "$$").dump"
  final_file="$backup_dir/$filename"
  BACKUP_PART_FILE="${final_file}.part"

  KL_ROOT="$root" "$script_dir/compose.sh" exec -T postgres \
    pg_dump -U postgres -d khanh_linh -Fc --no-owner --no-privileges \
    --exclude-table-data=visit_salt >"$BACKUP_PART_FILE"

  if [ ! -s "$BACKUP_PART_FILE" ]; then
    echo "error: backup dump is empty" >&2
    exit 1
  fi

  KL_ROOT="$root" "$script_dir/compose.sh" exec -T postgres \
    pg_restore --list <"$BACKUP_PART_FILE" >/dev/null

  mv -f -- "$BACKUP_PART_FILE" "$final_file"
  BACKUP_PART_FILE=""
  BACKUP_DUMP=ok

  rotate_backups "$backup_dir" "$kind" "$keep"

  if [ "$kind" = daily ]; then
    BACKUP_PRUNE=failed
    if KL_ROOT="$root" "$script_dir/compose.sh" run --rm --no-deps -T ops \
      node scripts/prune-visits.ts </dev/null >&2; then
      BACKUP_PRUNE=ok
    else
      printf 'error: old visits were not deleted (the copy is at %s)\n' "$final_file" >&2
    fi
  fi

  if [ "$r2_count" -eq 4 ]; then
    local endpoint payload_hash url user_cred curl_out
    endpoint=${r2_endpoint:-"https://${r2_account_id}.r2.cloudflarestorage.com"}
    url="${endpoint%/}/${r2_bucket}/${kind}/${filename}"
    read -r payload_hash _ < <(openssl dgst -sha256 -r "$final_file")

    user_cred="${r2_access_key}:${r2_secret_key}"
    user_cred=${user_cred//\\/\\\\}
    user_cred=${user_cred//\"/\\\"}

    curl_out=""
    # curl 7.88 on Debian 12 accepts AWS SigV4 uploads with --config - and an explicit payload digest.
    if ! curl_out=$(printf 'user = "%s"\n' "$user_cred" | curl -sS --fail-with-body \
      --connect-timeout 15 --max-time 600 \
      --aws-sigv4 "aws:amz:auto:s3" \
      --config - \
      -H "x-amz-content-sha256: $payload_hash" \
      -T "$final_file" \
      "$url" 2>&1); then
      printf 'error: backup upload failed (local copy kept at %s)\n' "$final_file" >&2
      if [ -n "$curl_out" ]; then
        curl_out=${curl_out//"$r2_secret_key"/[redacted]}
        curl_out=${curl_out//"$r2_access_key"/[redacted]}
        printf '%s\n' "$curl_out" >&2
      fi
      exit 75 # only the upload: pg_dump and compose have other codes, and deploy.sh goes on after this one
    fi
    BACKUP_UPLOAD=ok
  fi

  printf '%s\n' "$final_file"
  [ "$BACKUP_PRUNE" != failed ]
}

main "$@"
