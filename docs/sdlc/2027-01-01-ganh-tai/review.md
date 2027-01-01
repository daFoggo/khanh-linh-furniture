# Review: Gánh tải

Base: `c125ef0a`, `main` with the monitor. Findings are at the end.

Built by: task 1 by one Sonnet agent, tasks 2 and 3 by a second one, the rest by the main agent.

## Proof

| Requirement               | Status | Evidence                                                                                                                                                                                                                                                                                   |
| ------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1. The load test          | PASS   | The verifier ran `DURATION=1m bash tooling/load/run.sh a` with its own images: exit 0, p95 156 to 566 ms, 0 failed, 0 answers of 5xx, CPU and memory for each container, its own project removed. Scene C has no number from before the fix.                                               |
| 2. Scene A under a second | PASS   | `bash tooling/load/run.sh a`, five minutes: p95 162 to 310 ms, 0 failed. B and D: no container died, the home page answered in 178 to 430 ms 10 seconds later.                                                                                                                             |
| 3. Shared data            | PASS   | 50 home pages at once after the 15 seconds made one shared read (371 queries, 21 + 50 x 7 of the rooms, which are not kept); `/sitemap.xml` 14 and then 0. A changed price showed on the product page at once. With the database stopped 503, and 200 on the first try after it came back. |
| 4. Search                 | PASS   | Typing in one go sent one request 0.2 s after the last key; `search.spec.ts` passes.                                                                                                                                                                                                       |
| 5. Photo address          | PASS   | `curl` on the built image: the plain photo 200 and `immutable`, four forms of a query 404.                                                                                                                                                                                                 |
| 6. Measured again         | PASS   | `DURATION=90s bash tooling/load/run.sh a` on both versions, twice: the home page went from a p95 of 1,981 and 731 ms to 298 and 212. All tables are under [Measurement](#measurement).                                                                                                     |
| 7. Tiered Cache           | PASS   | `cf cache settings smart-tiered-cache get` answers `on`; a photo of the live site answered `MISS`, then `HIT`.                                                                                                                                                                             |
| 8. Guide                  | PASS   | The commands of `docs/operations.md` were run as written; `docs-links.test.ts` passes. Under Attack was not tried, because it changes the live site.                                                                                                                                       |

## Measurement

`DURATION=90s bash tooling/load/run.sh a`, twice each in turns, on the PC of the build with other agents at work. Before is the release with the security stage, after is this branch. Each cell is p95 in ms of the first and the second round. No view failed and no answer was a 5xx.

| Scene A, 50 visitors  | Before       | After       |
| --------------------- | ------------ | ----------- |
| home                  | 1981 and 731 | 298 and 212 |
| category              | 1098 and 888 | 241 and 199 |
| product               | 1402 and 526 | 228 and 118 |
| suggest               | 935 and 472  | 119 and 85  |
| search                | 213 and 841  | 212 and 245 |
| room                  | 622 and 825  | 371 and 100 |
| article               | 390 and 413  | 125 and 69  |
| Postgres, highest CPU | 70 and 69 %  | 51 and 31 % |

Scene B, 50 views at the same moment: the home page 5,914 ms before and 3,989 ms after. The 50 of all kinds were no faster (2.0 to 3.1 s before, 2.3 to 4.0 s after, from 2 to 15 views of a kind). 10 seconds later the home page took 297 ms before and 178 ms after.

Scene D, a flood that this PC cannot finish, three rounds in turns. Each cell is p95 in ms, and the views that never started in brackets. The rounds contradict each other, so this scene proves one thing only: both versions live through it, and the home page answers in 236 to 430 ms 10 seconds later.

| Scene D, home / search | Before              | After               |
| ---------------------- | ------------------- | ------------------- |
| round 1                | 11783 / 5946 (69)   | 38292 / 22917 (149) |
| round 2                | 19093 / 10461 (108) | 3136 / 500 (0)      |
| round 3                | 6764 / 2949 (11)    | 11409 / 7002 (74)   |

Scene A for its full five minutes on this branch, with 9.4 GB of free memory: 2,689 views, none failed, no 5xx, and 247 ms for the home page 10 seconds later. The highest CPU was 113 % for web, 53 % for Postgres and 13 % for the dashboard, where 200 % is the whole machine of the test.

| Scene A, five minutes | p50 in ms | p95 in ms |
| --------------------- | --------- | --------- |
| home                  | 79        | 310       |
| category              | 72        | 253       |
| product               | 76        | 280       |
| suggest               | 39        | 162       |
| search                | 67        | 269       |
| room                  | 69        | 266       |
| article               | 36        | 163       |

Scene C on this branch raises the views by 2 a second every 30 seconds until p95 passes one second, with 8.6 GB of free memory and other agents at work. Up to 22 views a second p95 stayed between 55 and 166 ms with nothing failed. At 24 it passed one second (p50 42 ms, p95 1,219 ms) and the run stopped. Web took 98 % CPU at most, Postgres 64 %. 22 a second is 1,320 views a minute, far over what a shop in one city gets.

No container died or restarted in any scene, and none came near its memory: web 147 MiB at most of 384, Postgres 100 of 384, the dashboard 53 of 512.

## Departures from the plan

- An idle HTTP connection stays open for 95 seconds, in both apps. It is in no requirement: the test of the security stage found that a request which reached the app through a proxy just as Node closed the connection after its five seconds answered 502, for example a sign-in that paused for 8 seconds. Cloudflare keeps its own for 90 seconds. `tooling/check-image.sh` looks for it on the built image, because a library could change the object that the code reads.
- The wait of 250 ms is in `features/search/queries.ts`, not in the dialog, because the query already has the signal that ends it.
- What is kept is frozen, so that no page can change what the next visitor gets.

## Findings

R1, full, `Snapshot: fdf9f107`: one Must, two Should, one Minor, all fixed.

- Must, the cleanup of the load test could remove the volumes of a real shop when it stopped early: fixed in `tooling/load/run.sh`. The names of its own project are set before anything is made, and without its own folder it removes nothing. Tried with a fake `docker`: the old script touched the project `khanh-linh`, the new one only its own.
- Should, the measurement was not complete: scenes C and D, the five minutes of scene A, the free memory and the CPU of web are under [Measurement](#measurement).
- Should, the 95 seconds of an idle connection were in no requirement and nothing checked them: named under the departures, and `tooling/check-image.sh` checks the built image. It fails on the image before this stage.
- Minor, `SHARED_DATA_SECONDS` reads as if the server had it: `docs/operations.md` says that it does not.

R2, scoped, since that snapshot: ship, no Must, no Should, no Minor.

After the review, from the first CI run of the pull request: the monitor missed a backup that failed in the same second as a good one, because it compared only the time of a result. It compares the whole result now (`deploy/monitor.py`, one line), with a test that was red first.

On the live site, on 2027-01-02: 10 visitors at once, 25 pages each with a second between them, from the PC of the build. All 250 answered 200; the median was 0.33 s and p95 0.71 s with the way over the network, and `web` did not restart. Its header says `keep-alive: timeout=95`. This was `curl`, not scene A, so that the server saw no more than a visitor would send.
