#!/usr/bin/env bash
set -euo pipefail

main() {
  umask 077

  local script_dir root env_file default_root unit_dir unit src dst content
  script_dir=$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")
  default_root="$HOME/khanh-linh"
  root=${KL_ROOT:-$default_root}

  mkdir -p "$root" "$root/releases" "$root/backups" "$root/state"
  chmod 700 "$root"
  root=$(readlink -f "$root")
  env_file="$root/.env"

  if [ ! -f "$env_file" ]; then
    local app_url=${1:-}
    if [ -z "$app_url" ]; then
      echo "usage: install.sh <APP_URL>" >&2
      exit 1
    fi
    case "$app_url" in
      *$'\n'* | *$'\r'*)
        echo "error: APP_URL must be a single line" >&2
        exit 1
        ;;
    esac
    if ! [[ "$app_url" =~ ^https://[^[:space:]\"\']+$ || "$app_url" =~ ^http://localhost([:/][^[:space:]\"\']*)?$ ]]; then
      echo "error: APP_URL must use https (or http://localhost) without quotes or spaces" >&2
      exit 1
    fi

    local pg_pass app_pass
    pg_pass=$(openssl rand -hex 24)
    app_pass=$(openssl rand -hex 24)

    cat >"$env_file" <<EOF
# No quotes around values: the scripts refuse them. Docker Compose expands a dollar sign,
# so write it twice, except in BACKUP_R2_*, which only backup.sh reads.
APP_URL=${app_url}
POSTGRES_PASSWORD=${pg_pass}
DATABASE_ADMIN_URL=postgres://postgres:${pg_pass}@postgres:5432/khanh_linh
DATABASE_URL=postgres://khanh_linh_app:${app_pass}@postgres:5432/khanh_linh

# Cloudflare Tunnel token (leave empty until ready).
TUNNEL_TOKEN=

# Photo storage on Cloudflare R2 (leave all empty to use the local photos volume).
R2_ACCOUNT_ID=
R2_BUCKET=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_ENDPOINT=
# Web has a key of its own, which only reads this bucket. Required with the key above.
R2_WEB_ACCESS_KEY_ID=
R2_WEB_SECRET_ACCESS_KEY=

# Database backups on Cloudflare R2 (leave all empty for local-only backups).
BACKUP_R2_ACCOUNT_ID=
BACKUP_R2_BUCKET=
BACKUP_R2_ACCESS_KEY_ID=
BACKUP_R2_SECRET_ACCESS_KEY=
BACKUP_R2_ENDPOINT=

# Telegram bot that tells of a fault, and the one chat it talks to (leave empty for none).
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=

# Optional background-removal service for dashboard.
CUTOUT_URL=
CUTOUT_TOKEN=
EOF
    chmod 600 "$env_file"
    printf 'Created %s\n' "$env_file"
  fi

  unit_dir="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
  mkdir -p "$unit_dir"
  for unit in \
    khanh-linh-deploy.service \
    khanh-linh-deploy.timer \
    khanh-linh-backup.service \
    khanh-linh-backup.timer \
    khanh-linh-monitor.service; do
    src="$script_dir/$unit"
    dst="$unit_dir/$unit"
    if [[ "$unit" == *.service ]] && [ "$root" != "$(readlink -f "$default_root" 2>/dev/null || printf '%s' "$default_root")" ]; then
      content=$(<"$src")
      content=${content//%h\/khanh-linh/$root}
      printf '%s\n' "$content" >"$dst"
    else
      cp -- "$src" "$dst"
    fi
    chmod 644 "$dst"
  done

  if [ "${KL_SKIP_SYSTEMD:-0}" != "1" ]; then
    systemctl --user daemon-reload
    systemctl --user enable --now khanh-linh-deploy.timer khanh-linh-backup.timer
    systemctl --user enable khanh-linh-monitor.service
    # restart, not --now: it also takes up a unit file or an .env that changed.
    systemctl --user restart khanh-linh-monitor.service
  fi
}

main "$@"
