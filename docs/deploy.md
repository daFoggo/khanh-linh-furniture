# Run it on the server

One small server runs everything with Docker: Postgres, web, the dashboard, and `cloudflared`, which is the only way in. Nothing listens on a public port.

A merge into `main` is a release. When CI is green, the job `release` builds the images and moves the tag `production`. The server looks for it every 5 minutes, backs up the database, runs the migrations and starts the new version. When that version does not become healthy, it starts the one before again. GitHub holds no key to the server.

The name of the server and every secret stay out of this repository, because it is public. Below, `<server>` is the name in your own `~/.ssh/config`.

## Where things are

Everything is in `~/khanh-linh` on the server:

| Path              | What                                                            |
| ----------------- | --------------------------------------------------------------- |
| `.env`            | the settings and secrets; only this account can read it         |
| `current`         | the release that runs: its compose file and scripts             |
| `releases/<sha>/` | the same for each release, copied out of its `ops` image        |
| `backups/`        | copies of the database: 14 daily ones, 5 from before a release  |
| `state/`          | which releases ran here, and which the timer must not try again |

The sources are in `deploy/`. Change them there, never on the server: the next release brings its own copy.

Only the timers and the services are not replaced by a release. After you change a `.service` or `.timer` file and it is released, run `~/khanh-linh/current/install.sh` on the server.

## Set up a server

It needs Docker, an account in the group `docker`, and about 2 GB of memory with swap. Restart the server after you add the account to the group: signing in again is not enough for the timers, which then fail with `permission denied` on `docker.sock`. As root, once, so that the timers run while nobody is signed in:

```bash
loginctl enable-linger <account>
```

Then, in that account:

```bash
image=ghcr.io/dafoggo/khanh-linh-furniture:production
docker pull "$image"
id=$(docker create "$image") && docker cp "$id:/app/deploy" ~/khanh-linh-setup && docker rm "$id"
bash ~/khanh-linh-setup/install.sh https://<address>
```

`install.sh` writes `.env` with new passwords, and starts the two timers and the monitor. Run it again at any time: it never changes an `.env` that exists. Fill in `TUNNEL_TOKEN`, then start the first release and make the first owner:

```bash
bash ~/khanh-linh-setup/deploy.sh
```

```bash
~/khanh-linh/current/compose.sh run --rm ops node scripts/create-owner.ts <email>
```

It prints the password once. On Cloudflare, the tunnel sends the address to `http://web:3000`, and never to the dashboard.

The package on GitHub must be public, like the repository, or the server cannot pull it.

### Close what a server does not need open

Each of these is a setting outside the code, so nothing in CI sees when one is undone:

| Setting                                                                                            | Check                                                                                 |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| GitHub: `main` takes only a pull request with a green `check`, from anyone; no push, no force push | `gh api repos/<owner>/<repo>/rules/branches/main`                                     |
| GitHub: Dependabot security updates                                                                | `gh api repos/<owner>/<repo> --jq .security_and_analysis.dependabot_security_updates` |
| Cloudflare: Always Use HTTPS, and TLS 1.2 as the lowest version                                    | `curl -sI http://<address>` answers 301; `curl --tls-max 1.1 https://<address>` fails |

The account gets in over SSH with a key only. First add the key and sign in with it in a second window. Keep the first window open until the last command below answers `Permission denied (publickey)`. As root:

```bash
printf 'Match User <account>\n  PasswordAuthentication no\n  KbdInteractiveAuthentication no\n' > /etc/ssh/sshd_config.d/90-<account>.conf
sshd -t && systemctl reload ssh
```

```bash
ssh -o PubkeyAuthentication=no <server>
```

## See how it is

```bash
ssh <server> 'docker ps; systemctl --user list-timers; free -h; df -h /'
ssh <server> 'journalctl --user -u khanh-linh-deploy -n 50'  # what the last releases did
ssh <server> '~/khanh-linh/current/compose.sh logs --tail 100 web'
```

[The error log](operations.md#error-log) says how to read a line of web or the dashboard.

## Messages on Telegram

Two things watch the site, because one on the server dies with the server:

- **The monitor** (`deploy/monitor.py`, the service `khanh-linh-monitor`) sees the containers, the errors, releases, backups, disk and memory. It tells within half a minute.
- **The watcher** (`deploy/watch/`, a Worker on Cloudflare) opens the home page every minute from outside. It tells within two minutes, also when the whole server is gone.

| Message                                 | What to do                                                                                                                                 |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 🔴 … không chạy, không khỏe             | Wait two minutes for 🟢. Then read `docker ps` and the log of that service.                                                                |
| 🔴 Web không mở được                    | The same. Without a message of the monitor beside it, the server, its network or Cloudflare is down: try `ssh <server>`.                   |
| 🟠 … vừa tự khởi động lại               | Nothing the first time. When it returns, read the log from just before; "hết bộ nhớ" means it needs more than its limit.                   |
| 🔴 Phát hành … hỏng                     | The version before it still runs, unless the message says that going back failed too. Read the log of `khanh-linh-deploy`, fix, and merge. |
| 🔴 Sao lưu hỏng, không lên được R2      | Run `backup.sh daily` and read what it says. Do not leave it until the next day.                                                           |
| 🔴 Chưa dọn được số liệu khách cũ       | The copy is there. Run `backup.sh daily` and read what it says; until then the table of visits grows.                                      |
| 🟠 Lỗi mới trên …                       | Look for its reference in [the error log](operations.md#error-log).                                                                        |
| 🟠 … bị chặn vì đăng nhập sai quá nhiều | Nothing when a colleague forgot a password. Many addresses at once: somebody is guessing, and is being refused.                            |
| 🔵 Có người đăng nhập trang quản trị    | When it was none of you, change that password in the dashboard.                                                                            |
| 🔴 Máy chủ sắp hết chỗ                  | `df -h /; docker system df; free -h`.                                                                                                      |
| No message at 8:00                      | The monitor is broken: `systemctl --user status khanh-linh-monitor`.                                                                       |

The bot answers only its one chat, and only reads: `/trangthai`, `/loi`, `/tatthongbao` (one hour without a sound, except when the site is down) and `/trogiup`.

### Set up the bot

1. In Telegram, BotFather makes the bot (`/newbot`). Turn off `/setjoingroups`, then open the bot and press Start: a bot cannot write first.
2. Ask the bot for the number of your chat. It is `message.chat.id` in the answer. Type the token when `read` waits for it, so that it stays out of the history:

   ```bash
   read -rs token
   printf 'url = "https://api.telegram.org/bot%s/getUpdates"' "$token" | curl -sK -
   ```

3. Write `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` into `~/khanh-linh/.env`, without quotes. Then `~/khanh-linh/current/install.sh` the first time, and `systemctl --user restart khanh-linh-monitor` after a change.
4. Send `/trangthai`.

Without the two values the monitor ends at once and nothing else changes. What it remembers is in `state/monitor.json`; what went wrong with it is in `journalctl --user -u khanh-linh-monitor`.

### Release the watcher

No release does this, because GitHub holds no key to Cloudflare. In `deploy/watch`, the first time:

```bash
pnpm dlx wrangler@4 login
pnpm dlx wrangler@4 d1 create khanh-linh-watch   # answer No when it wants to change the settings
pnpm dlx wrangler@4 d1 execute khanh-linh-watch --remote --file schema.sql
pnpm dlx wrangler@4 deploy --var WATCH_URL:https://<address>/
pnpm dlx wrangler@4 secret put TELEGRAM_BOT_TOKEN
pnpm dlx wrangler@4 secret put TELEGRAM_CHAT_ID
```

The first release of an account asks for a name under `workers.dev` and needs one even though the Worker has no address, so run it in a terminal that can answer. Cloudflare starts the schedule up to 15 minutes later.

After a change of the Worker or of the address, only `deploy`. The Worker looks for the headline of the home page, so a change of that text needs a release of the Worker too.

## Release now, or go back

```bash
ssh <server> '~/khanh-linh/current/deploy.sh'        # do not wait for the timer
ssh <server> '~/khanh-linh/current/deploy.sh <sha>'  # go to this commit, also an older one
```

After you go back, the timer leaves that version alone until `main` has a newer release. So fix the fault with a new merge.

**Going back does not undo a migration.** Write each one so that the version before it still works: add first, and remove in a later release.

## Change a setting

Edit `~/khanh-linh/.env`, then start the same release again:

```bash
~/khanh-linh/current/compose.sh up -d --wait
```

Write values without quotes. Write `$` as `$$`, except in `BACKUP_R2_*`.

Photos on [R2](operations.md#photos-on-r2) need two tokens for the photo bucket: one that reads and writes in `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`, and one that only reads in `R2_WEB_ACCESS_KEY_ID` and `R2_WEB_SECRET_ACCESS_KEY`, because web is what strangers reach. Without the second, `compose.sh` stops and says so, and the running version stays.

A new variable also needs a line in `deploy/compose.yaml`: a service gets only the variables named there.

## Backups

The server copies the database every night at 2:00 Vietnamese time and before each release. With the four `BACKUP_R2_*` variables it also sends each copy to a bucket of Cloudflare R2. **Without them every copy is on the server itself and is lost with it.** Use a bucket of its own, private, with a token for that bucket only. In that bucket, let a lifecycle rule delete what is older than 90 days.

Photos are not in these copies. They are in [their bucket](operations.md#photos-on-r2), or in the volume `photos` while the server has no `R2_*`.

```bash
ssh <server> '~/khanh-linh/current/backup.sh daily'  # one more, now
```

### Put a backup back

```bash
~/khanh-linh/current/restore.sh ~/khanh-linh/backups/<file>
```

It reads the copy into a new database while the site runs, then stops the site for a moment, swaps the two and runs the migrations. When any step fails, it puts the old database back. Releases wait until it is done. What was written after the copy was made is not in the new database.

The old database is kept, as `khanh_linh_before_<time>`. Look at the site first, and only then delete it, because that cannot be undone:

```bash
~/khanh-linh/current/compose.sh exec postgres psql -U postgres -l
~/khanh-linh/current/compose.sh exec postgres dropdb -U postgres khanh_linh_before_<time>
```

A copy that is only on R2: download it from the bucket on Cloudflare and send it with `scp` first.

## Update Postgres

- **A patch** (`18.7` to `18.8`): change the tag in `deploy/compose.yaml`, `compose.yaml` and `.github/workflows/ci.yml` in one pull request. The release does the rest.
- **A major version** (`18` to `19`) cannot read the old files. Back up, start the new version on a new volume, restore, and keep the old volume for a week. Plan it as a change of its own.
