# Plan: Bot Telegram báo sự cố

**Goal:** the owner's phone shows a fault of the site within half a minute, and the loss of the whole server within two.

**Architecture:** `deploy/monitor.py` holds the rules as plain functions of the time and what was seen, and a thin shell around them that runs Docker, reads files and talks to Telegram. So the rules are tested with a fake clock, and the shell once with real containers and a fake Telegram. The Worker in `deploy/watch/` shares nothing with it.

**Spec:** [spec.md](spec.md). Base: the merge of [the hardening](../2027-01-01-va-bao-mat/spec.md), whose `kind: "auth"` lines this reads.

## Global constraints

- Python 3.11, standard library only. No `shell=True`; no token in an argument, a log or an error text.
- Nothing that comes from Telegram reaches a command, a file name or a query.
- Every text from a log goes through `html.escape`, and is cut before it is escaped. A message is under 4,096 characters.
- Messages are Vietnamese. Times are Vietnam time.
- The monitor can fail in any way without changing the exit code of a release or a backup.

## Review focus

1. A log line that is no JSON, is cut in the middle, or is 1 MB long does not stop the monitor.
2. `state/monitor.json` that is empty or broken: start fresh and say so once.
3. A release replaces the containers: the log followers move to the new ones, without a gap or a repeat.
4. The clock of a container restart loop: one message for each ten minutes, not one for each restart.
5. The chat id is a string in `.env` and a number from Telegram.

## First, on the real thing

Each of these can change the design, so they come before the code: `RestartCount` after a crash, after `up -d` and after a new release; a Worker that fetches the demo address; `docker logs --since` with the time of the last line read, whether it repeats that line.

### Task 1: rules

Files: `deploy/monitor.py`, `tooling/monitor_test.py` (`unittest`), `tooling/__tests__/monitor.test.ts`, which runs it so that `pnpm test` and CI do.

- `check_services(state, now, services, releasing) -> list[Message]`: requirements 1 and 2.
- `check_results(state, now, deploy, backup)`: requirements 2 and 3.
- `read_line(state, now, service, line)`: requirements 4 and 5. `check_groups(state, now)` sends what was held back.
- `check_machine(state, now, disk, free, swap)`: requirement 6. `daily(state, now, ...)`: requirement 8.
- `answer(state, now, update, chat_id) -> Message | None`: requirement 9.
- `Message(text, silent, weight)`; the weight says what a full queue drops first and what `/tatthongbao` lets through.
- `state` is one dictionary that JSON can hold. Tests save and load it in the middle of a case, for requirement 11.

### Task 2: results of the scripts

Files: `deploy/deploy.sh`, `deploy/backup.sh`, `deploy/lib.sh`.

- `write_state <name> <key=value>...` writes `state/<name>` by a rename, and never fails its caller.
- `state/deploy-result`: `sha`, `result` (`ok`, `failed`, `rolled-back`), `reason`, `time`. Nothing when there was nothing to release.
- `state/backup-daily`, `state/backup-deploy`: `time`, `dump` (`ok`, `failed`), `upload` (`ok`, `failed`, `off`).

### Task 3: the shell around the rules

Files: `deploy/monitor.py`, `deploy/khanh-linh-monitor.service`, `deploy/install.sh`, `deploy/deploy.sh`, `tooling/check-deploy.sh`.

- One thread for each followed log, one for `getUpdates`, one that sends; the main one ticks every 5 seconds and is the only one that changes `state`. The others pass through a queue.
- `TELEGRAM_API` is read from the environment of the process only, for the fake server of the check.
- `check-deploy.sh`: a fake Telegram that can answer 429, and the cases that the spec names. It looks for the token in every output, in `ps` and in `state/`.
- `deploy.sh` restarts the service last, and goes on when that fails.

### Task 4: the watcher outside

Files: `deploy/watch/` (`worker.ts`, `wrangler` settings, its test).

- `check(fetch, readState, writeState, now)`: three tries in 40 seconds; the state changes only after Telegram took the message.
- D1 has one row. The token and the chat id are secrets of the Worker; no account id is in the repository.

### Task 5: guide and real proof

`docs/deploy.md` (set up, try, what each message asks the owner to do, how the Worker is released). Then on the server: stop web, stop `cloudflared`, a release, and the message of 8:00.

## Who does what

Tasks 1 to 3 share files, so one builder. Task 4 is a second builder beside it. Task 5, the first proofs and the secrets are the main agent's.
