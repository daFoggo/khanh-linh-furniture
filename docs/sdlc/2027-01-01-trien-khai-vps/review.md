# Review: Chạy production trên VPS

Base: `cc71010`. Branch: `trien-khai-vps`. Lane: **L**. Spec: [spec.md](spec.md). Plan: [plan.md](plan.md).

Built by Orchestrator (Neon), which ran as `gemini-flash-worker-agy`; the main agent (Claude) finished it after a pause, wrote the guide and ran the checks. Reviewed by `sdlc:reviewer`, which built nothing.

Snapshot R1 (`mode: full`): `bdad44d`.

## Found before the review

The main agent read the scripts and ran `tooling/check-deploy.sh` on the real server, Debian 12 with 2 processors and 2 GB:

- The job `release` would never have run: GitHub skips a job when one before `check` was skipped, as after every tested merge. Now `!cancelled()`.
- A failed dump could count as a failed upload, because both could exit with 2, and the release went on without a backup. The upload now has its own code, 75.
- The folder `deploy/` in the `ops` image could not be opened by its user: `--chmod=0644` also applied to the folder.
- The check lost the address of its fake R2 in a subshell, and left a volume of its registry behind.

## Proof

No verifier ran: nobody can use this before it is merged and installed. The main agent ran `tooling/check-deploy.sh` on the real server with the built images: 15 of 15 cases passed in 4 min 8 s, and no container or volume was left.

| Requirement                 | Status  | Evidence                                                                                                                                                                                                                                        |
| --------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Compose                  | NOT RUN | `compose.test.ts` passes. `docker stats` on the server waits for the install.                                                                                                                                                                   |
| 2. Only the tunnel leads in | NOT RUN | No service has `ports`. `ss -tln` and the public address wait for the install.                                                                                                                                                                  |
| 3. Job `release`            | NOT RUN | It runs only on a push to `main`, so first after the merge.                                                                                                                                                                                     |
| 4. A release                | PASS    | `tooling/check-deploy.sh` on the server, exit 0: the first release and the next one run, the same one again keeps the container ids, and a held lock while a new release waits changes nothing.                                                 |
| 5. A broken release         | PASS    | `tooling/check-deploy.sh` on the server, exit 0: web that crashes goes back to the version before and is not tried again, and the next one deploys. A failed migration, or a registry that is down, keeps the container ids.                    |
| 6. Go to a commit           | PASS    | `tooling/check-deploy.sh` on the server, exit 0: back without `migrate`, and the next timer run leaves it.                                                                                                                                      |
| 7. Backup and restore       | PASS    | Counts are equal after `restore.sh`; a bad file, a failed migration and an interrupt leave the old database. A fake R2 checked the upload. The real bucket took a file with the real key from the server; the script itself has not sent to it. |
| 8. `install.sh`             | NOT RUN | Modes, no secret printed and the second run pass in the check. The timers wait for the install.                                                                                                                                                 |
| 9. Starts after a reboot    | NOT RUN | Needs `sudo`, so the owner does it after the install.                                                                                                                                                                                           |
| 10. The guide, no secret    | PASS    | `docs-links.test.ts` passes.                                                                                                                                                                                                                    |

Also passed: `pnpm check`, `pnpm knip`, `pnpm test`, `tooling/check-ops-image.sh`, `tooling/check-image.sh` for web, dashboard and photos, and shellcheck on every script.

## Findings

### R1: `Counts: must=1 should=3 minor=2`

- **Must** (the restore steps of the guide fail, or leave tables, after a migration that added a table): fixed with `deploy/restore.sh`, which reads the copy into a new database and swaps the names. The check adds such a table first, and tries a bad file and a failed migration.
- **Should** (the images of `postgres` and `cloudflared` were pulled only after the migration, so a registry that is down marked a good release as bad): fixed, `deploy.sh` pulls them before the backup.
- **Should** (the spec held the name of the host machine): fixed, removed before the first commit.
- **Should** (a changed timer or service never reaches the server): fixed in the guide.
- **Minor** (`sleep 1` for the registry in the check): fixed, it asks until the registry answers.
- **Minor** (the comment about quotes in `.env` was wrong): fixed in `install.sh` and the guide, with the rule for `$`.

Found by the main agent in the same pass: the case of two deploys at once passed without a lock, because its redirect came after the command (`flock: 9: Bad file descriptor` in the log). It now holds the lock while a new release waits, and covers `deploy.sh <sha>` and `restore.sh`.

### R2, scoped (`bdad44d` to `c363c04`): `Counts: must=0 should=1 minor=0`

All six are addressed. The reviewer also ran `restore.sh` against web that never becomes healthy, three signals and an open session.

- **Should** (Ctrl-C during a long migration: its container lives on with a session, the old database cannot get its name back, and the site stays down): fixed, `undo` removes that container and ends the sessions first. The check interrupts such a migration.
- Outside its scope, the reviewer noted that no case covers the early pull of images: added.

### R3, scoped (`c363c04` to `49342a7`): `Counts: must=0 should=0 minor=0`

Addressed. Without the two new lines in `undo` the new case fails, with them three signals leave the old database and a running site. Noted, and accepted: undoing a failed restore also ends a daily backup that runs at that moment; it fails visibly and runs again the next night.

Counts: must=0 should=0 minor=0

### After the red CI

`images` was red on `missing unit khanh-linh-deploy.service`. GitHub's runner sets `XDG_CONFIG_HOME`, so `install.sh` rightly put the units there, while the check looked in its own home folder. Setting that variable on the server gave the same line. The check now sets it itself, and passed 15 of 15 on the server with another value in the environment. Only the check changed.

Counts: must=0 should=0 minor=0
