#!/usr/bin/env bash
set -euo pipefail

# shellcheck source=deploy/lib.sh
source "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/lib.sh"

main() {
  local self release_dir root env_file sha project image tunnel_token
  self=$(readlink -f "${BASH_SOURCE[0]}")
  release_dir=$(dirname "$self")
  root=$(resolve_root "$release_dir")
  env_file="$root/.env"

  if [ ! -f "$env_file" ]; then
    printf 'error: missing env file %s\n' "$env_file" >&2
    exit 1
  fi

  sha=${KL_SHA:-$(basename "$release_dir")}

  project=${KL_PROJECT:-$(env_or "$env_file" KL_PROJECT khanh-linh)}
  image=${KL_IMAGE:-$(env_or "$env_file" KL_IMAGE ghcr.io/dafoggo/khanh-linh-furniture)}
  tunnel_token=$(env_or "$env_file" TUNNEL_TOKEN)

  local args=(--project-name "$project" --env-file "$env_file" -f "$release_dir/compose.yaml")
  if [ -n "$tunnel_token" ]; then
    args+=(--profile tunnel)
  fi

  KL_IMAGE="$image" KL_SHA="$sha" exec docker compose "${args[@]}" "$@"
}

main "$@"
