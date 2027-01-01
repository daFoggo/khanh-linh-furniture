#!/usr/bin/env bash
# Runs the three images as the server does, on two CPUs, fills them with the sample data and sends
# visitors. docs/operations.md#load-test
set -euo pipefail

PROJECT="" REPO="" TMP_ROOT="" SAMPLER=""

compose() {
  "$checkout/deploy/compose.sh" -f "$checkout/tooling/load/compose.yaml" --profile load "$@"
}

cleanup() {
  if [ -n "$SAMPLER" ]; then
    kill "$SAMPLER" 2>/dev/null || true
    wait "$SAMPLER" 2>/dev/null || true
  fi
  if [ -n "$TMP_ROOT" ] && [ -f "$TMP_ROOT/root/.env" ]; then
    compose down --volumes --remove-orphans >/dev/null 2>&1 ||
      printf 'warning: could not remove the compose project %s\n' "$PROJECT" >&2
  fi
  if [ -n "$REPO" ]; then
    # Only the names made here: the images keep their own.
    docker image rm "$REPO:web-load" "$REPO:dashboard-load" "$REPO:ops-load" >/dev/null 2>&1 || true
  fi
  [ -z "$TMP_ROOT" ] || rm -rf -- "$TMP_ROOT"
}

fail() {
  printf 'FAIL: %s\n' "$1" >&2
  exit 1
}

# The peaks of the samples "name cpu% used / limit", in MiB.
peaks() {
  awk '
    function mib(text, n) {
      n = text + 0
      if (text ~ /GiB/) return n * 1024
      if (text ~ /KiB/) return n / 1024
      if (text ~ /MiB/) return n
      return n / 1048576
    }
    { sub(/%/, "", $2); m = mib($3)
      if ($2 + 0 > cpu[$1]) cpu[$1] = $2 + 0
      if (m > mem[$1]) mem[$1] = m
      limit[$1] = mib($5) }
    END { for (n in cpu) printf "%-12s%10.0f%12.0f%12.0f\n", n, cpu[n], mem[n], limit[n] }
  ' "$1" | sort
}

main() {
  local scene=${1:-} web=${2:-web} dashboard=${3:-dashboard} ops=${4:-ops}
  case $scene in
    a | b | c | d) ;;
    *)
      echo "usage: tooling/load/run.sh a|b|c|d [web] [dashboard] [ops]" >&2
      exit 2
      ;;
  esac
  checkout=$(readlink -f "$(dirname "${BASH_SOURCE[0]}")/../..")
  trap cleanup EXIT

  # A variable of this shell wins over the .env of the test, so none of them may reach Compose.
  unset APP_URL POSTGRES_PASSWORD DATABASE_URL DATABASE_ADMIN_URL TUNNEL_TOKEN CUTOUT_URL CUTOUT_TOKEN
  unset "${!R2_@}"

  TMP_ROOT=$(mktemp -d)
  PROJECT="klload$$"
  REPO="kl-load-$$"
  # Before install.sh: without them cleanup would remove the volumes of a shop installed here.
  export KL_ROOT="$TMP_ROOT/root" KL_PROJECT="$PROJECT" KL_IMAGE="$REPO" KL_SHA=load
  export KL_CHECKOUT="$checkout" SCENE="$scene"
  XDG_CONFIG_HOME="$TMP_ROOT/config" KL_SKIP_SYSTEMD=1 \
    bash "$checkout/deploy/install.sh" http://localhost >/dev/null

  docker tag "$web" "$REPO:web-load"
  docker tag "$dashboard" "$REPO:dashboard-load"
  docker tag "$ops" "$REPO:ops-load"

  # A server function has an address of its own in each build.
  SUGGEST_ID=$(docker run --rm --entrypoint sh "$web" -c \
    "grep -rhoE 'suggestSchema\)\.handler\(createSsrRpc\(\"[0-9a-f]+' /app/server" |
    grep -oE '[0-9a-f]{64}' | head -n 1) || fail "no address of getSuggestions in $web"
  export SUGGEST_ID

  # A measurement counts only with more than 4 GB free and nothing else running.
  awk '/^MemAvailable:/ { a = $2 } /^MemFree:/ { f = $2 }
    END { printf "free memory: %.1f GB\n", (a ? a : f) / 1048576 }' /proc/meminfo
  printf 'other containers running: %s\n' "$(docker ps -q | wc -l)"

  compose run --rm -T ops >/dev/null
  compose up -d --wait --wait-timeout 90 web
  compose run --rm -T import

  local services=(postgres web dashboard) service id ids=()
  for service in "${services[@]}"; do
    ids+=("$(compose ps -q "$service")")
  done

  # docker stats takes about two seconds to answer, which is the step between two samples.
  while :; do
    docker stats --no-stream --format '{{.Name}} {{.CPUPerc}} {{.MemUsage}}' "${ids[@]}" |
      sed -E "s/^$PROJECT-([a-z]+)-[0-9]+/\1/"
  done >"$TMP_ROOT/samples" 2>/dev/null &
  SAMPLER=$!

  local k6_status=0
  compose run --rm -T k6 run --quiet shop.js || k6_status=$?

  kill "$SAMPLER" 2>/dev/null || true
  wait "$SAMPLER" 2>/dev/null || true
  SAMPLER=""

  printf '\n%-12s%10s%12s%12s  (100 %% is one CPU)\n' container 'CPU %' 'MiB peak' 'MiB limit'
  peaks "$TMP_ROOT/samples"

  local dead=0 state
  printf '\n'
  for id in "${ids[@]}"; do
    state=$(docker inspect --format '{{.Name}} running={{.State.Running}} restarts={{.RestartCount}} oom={{.State.OOMKilled}}' "$id")
    printf '%s\n' "${state#/}"
    [[ "$state" == *"running=true restarts=0 oom=false" ]] || dead=1
  done
  [ "$dead" -eq 0 ] || fail "a container restarted or died"
  # 99: scene C passed one second, which is how it ends.
  if [ "$k6_status" -ne 0 ] && ! { [ "$scene" = c ] && [ "$k6_status" -eq 99 ]; }; then
    fail "k6 ended with $k6_status"
  fi
}

main "$@"
