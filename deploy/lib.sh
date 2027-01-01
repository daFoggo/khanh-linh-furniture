# shellcheck shell=bash
read_env_value() {
  local file=$1 key=$2 found=1 value="" line raw
  while IFS= read -r line || [ -n "$line" ]; do
    line=${line%$'\r'}
    case "$line" in
      "" | \#* | [[:space:]]\#*) continue ;;
      "$key"=*)
        raw=${line#*=}
        if [[ "$raw" == \"*\" || "$raw" == \'*\' ]]; then
          printf 'error: %s in %s must not be quoted\n' "$key" "$file" >&2
          return 2
        fi
        value=$raw
        found=0
        ;;
    esac
  done <"$file"
  if [ "$found" -eq 0 ]; then
    printf '%s' "$value"
  fi
  return "$found"
}

# The value, the default when it is absent or empty; a quoted value stops the script.
env_or() {
  local value rc=0
  value=$(read_env_value "$1" "$2") || rc=$?
  [ "$rc" -ne 2 ] || return 1
  printf '%s' "${value:-${3:-}}"
}

resolve_root() {
  local release_dir=$1 candidate
  if [ -n "${KL_ROOT:-}" ]; then
    candidate=$KL_ROOT
  elif [ "$(basename "$(dirname "$release_dir")")" = "releases" ]; then
    candidate=$(dirname "$(dirname "$release_dir")")
  else
    candidate="$HOME/khanh-linh"
  fi
  readlink -f "$candidate"
}
