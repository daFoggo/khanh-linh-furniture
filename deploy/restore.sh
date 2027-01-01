#!/usr/bin/env bash
set -euo pipefail

# shellcheck source=deploy/lib.sh
source "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/lib.sh"

RESTORE_STAGE=""
RESTORE_OLD=""
RESTORE_OPS="khanh-linh-restore-$$"
WAIT_TIMEOUT=${KL_WAIT_TIMEOUT:-90}

compose() {
  "$SCRIPT_DIR/compose.sh" "$@"
}

sql() {
  compose exec -T postgres psql -U postgres -d postgres -q -v ON_ERROR_STOP=1 "$@" </dev/null
}

# Anything that fails or is interrupted ends with the database and the apps of before.
undo() {
  local rc=$?
  trap - EXIT
  trap '' INT TERM HUP
  [ -n "$RESTORE_STAGE" ] || exit "$rc"
  set +e
  if [ "$RESTORE_STAGE" = stopped ]; then
    compose stop web dashboard
    # Ctrl-C ends "compose run" but not its container, and no database with a session can be renamed.
    docker rm -f "$RESTORE_OPS" >/dev/null 2>&1
    sql -o /dev/null -c "SELECT pg_terminate_backend(pid, 5000) FROM pg_stat_activity WHERE datname = 'khanh_linh'"
    # Ask Postgres, not a variable: an interrupt can land just after the swap.
    local swapped
    if ! swapped=$(sql -tA -c "SELECT count(*) FROM pg_database WHERE datname = '$RESTORE_OLD'") ||
      { [ "$swapped" = 1 ] && ! sql -c "ALTER DATABASE khanh_linh RENAME TO khanh_linh_restore; ALTER DATABASE $RESTORE_OLD RENAME TO khanh_linh"; }; then
      printf 'error: could not put the old database back and the site is stopped; look for the database %s\n' "$RESTORE_OLD" >&2
      exit 1
    fi
    compose up -d --wait --wait-timeout "$WAIT_TIMEOUT"
  fi
  sql -c "DROP DATABASE IF EXISTS khanh_linh_restore"
  echo "error: restore failed; the database is the one of before" >&2
  exit "$rc"
}

main() {
  umask 077
  if [ "$#" -ne 1 ] || [ ! -f "$1" ]; then
    echo "usage: restore.sh <file.dump>" >&2
    exit 1
  fi
  local dump=$1
  SCRIPT_DIR=$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")
  KL_ROOT=$(resolve_root "$SCRIPT_DIR")
  export KL_ROOT

  # The timer does nothing while this lock is held.
  exec 9>"$KL_ROOT/state/deploy.lock"
  # Not -n: the monitor holds it for an instant to see whether it is free.
  if ! flock -w 1 9; then
    echo "error: a deploy is running; try again when it is done" >&2
    exit 1
  fi

  trap undo EXIT
  trap 'exit 143' TERM
  trap 'exit 130' INT
  trap 'exit 129' HUP

  compose up -d --wait --wait-timeout "$WAIT_TIMEOUT" postgres
  RESTORE_STAGE=created
  sql -c "DROP DATABASE IF EXISTS khanh_linh_restore"
  sql -c "CREATE DATABASE khanh_linh_restore"
  compose exec -T postgres pg_restore -U postgres -d khanh_linh_restore \
    --no-owner --no-privileges --exit-on-error --single-transaction <"$dump"

  RESTORE_OLD="khanh_linh_before_$(date -u +%Y%m%d_%H%M%S)"
  RESTORE_STAGE=stopped
  compose stop web dashboard
  # One -c is one transaction: both names change or neither does.
  sql -c "ALTER DATABASE khanh_linh RENAME TO $RESTORE_OLD; ALTER DATABASE khanh_linh_restore RENAME TO khanh_linh"

  compose run --rm --no-deps --name "$RESTORE_OPS" ops </dev/null
  compose up -d --wait --wait-timeout "$WAIT_TIMEOUT"
  RESTORE_STAGE=""

  # The nightly cleaning does not reach the database that is kept, and its salt would undo the anonymous visitors.
  sql -d "$RESTORE_OLD" -c "DO 'BEGIN IF to_regclass(''visit_salt'') IS NOT NULL THEN TRUNCATE visit_salt; END IF; END'" ||
    printf 'warn: could not empty visit_salt in %s\n' "$RESTORE_OLD" >&2

  printf 'restored %s; the database of before is kept as %s\n' "$dump" "$RESTORE_OLD"
}

main "$@"
