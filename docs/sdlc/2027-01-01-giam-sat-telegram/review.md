# Review: Bot Telegram báo sự cố

Base: `74f71f7`, the head of `va-bao-mat` that this branch was joined with.

Built by: tasks 1 to 3 by one Opus agent, task 4 by a second one, task 5, the join and the fixes by the main agent. Reviewed by `sdlc:reviewer`.

## Proof

| Requirement          | Status | Evidence                                                                                                                                                                                                                                                                                                    |
| -------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Services          | PASS   | `tooling/check-deploy.sh` in a Debian 12 container, exit 0, 25 of 25: a killed web, one that keeps dying and one that comes back by itself give one message each, and one when it is well.                                                                                                                  |
| 2. Releases          | PASS   | `tooling/check-deploy.sh`, exit 0: a good release is silent, a broken one and a registry that is down are loud and told once; a held lock keeps the alarm back, and it comes at once after it.                                                                                                              |
| 3. Backups           | PASS   | `tooling/check-deploy.sh`, exit 0, with an R2 that answers 500: told once for two failures.                                                                                                                                                                                                                 |
| 4. Errors            | PASS   | `tooling/check-deploy.sh`, exit 0: web without its database gives a message with the address and the reference. `python tooling/monitor_test.py`, 57 tests, OK: 200 addresses with one error give one message.                                                                                              |
| 5. Sign-ins          | PASS   | `python tooling/monitor_test.py`, 57 tests, OK, on lines in the form that `packages/auth` writes.                                                                                                                                                                                                           |
| 6. Disk, memory      | PASS   | `python tooling/monitor_test.py`, 57 tests, OK.                                                                                                                                                                                                                                                             |
| 7. Watcher outside   | PASS   | On the real site on 2027-01-02: `docker stop` of the tunnel at 03:25:48, and the table `watch` read with `cf d1 query` said that Telegram had taken the message at 03:26:40; started again at 03:26:42, the all-clear at 03:27:17. Before that, `docker stop` of web was told by the monitor on the server. |
| 8. Message at 8:00   | PASS   | `python tooling/monitor_test.py`, 57 tests, OK. A real one comes after the merge.                                                                                                                                                                                                                           |
| 9. Commands          | PASS   | `python tooling/monitor_test.py`, 57 tests, OK: a stranger gets no answer.                                                                                                                                                                                                                                  |
| 10. Telegram is down | PASS   | `tooling/check-deploy.sh`, exit 0: 429, a restart, then 200 gives the message once; the token is in no process, log or state file.                                                                                                                                                                          |
| 11. Memory           | PASS   | `python tooling/monitor_test.py`, 57 tests, OK, and the restart in the deploy check.                                                                                                                                                                                                                        |
| 12. Without settings | PASS   | `tooling/check-deploy.sh`, exit 0: it ends at once with 0, and every release there ran without the service.                                                                                                                                                                                                 |

## Departures from the spec

- The approved spec of the visitor statistics is in this branch, because it was written and approved in the same conversation. Nothing of it is built here.
- The queue may pass 100 when only messages of requirements 1, 2 and 3 are in it, because those are never dropped.
- `/tatthongbao` sends the messages without a sound, it does not hold them back.
- When Docker itself does not answer, there is one message for it and not one for each service.
- "Máy chủ đã ổn lại" needs three good readings, like the alarm needs three bad ones.
- A registry that stays down is told again after one hour.
- How a container died that runs again is read from `docker events`, because `docker inspect` no longer says it.

## Findings

R1, full, `Snapshot: f58346278f4ea86c0911df489de37d6d2a82459e`: one Must, two Should, two Minors, all fixed.

- Must, a shop that is not open yet gives an alarm every 10 minutes: fixed in `deploy/monitor.py`, with a test on the real line and a case in the deploy check.
- Should, no test for the place where log reading goes on: fixed, `tooling/check-deploy.sh` counts each error once through a restart of the monitor and a new container of web.
- Should, the spec of the statistics is in this branch: named in the departures.
- Minor, an interrupted release left no result: fixed in `deploy/deploy.sh`, with a case in the deploy check.
- Minor, the five minutes counted from the lock: fixed, they count from the later of the lock and the fault.

R2, scoped, since that snapshot: ship, no Must, no Should, one Minor.

- Minor, a poll that a reboot stops was told as a release that failed: fixed in `deploy/deploy.sh`. It is silent, and a release that is stopped says so. The deploy check has both.
