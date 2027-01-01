# Review: Gánh tải

Base: the merge of `va-bao-mat`. The review has not run yet.

Built by: task 1 by one Sonnet agent, tasks 2 and 3 by a second one, the rest by the main agent.

## Proof

| Requirement      | Status  | Evidence                                                                                                                                       |
| ---------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 3. Shared data   | NOT RUN | Unit tests pass. Queries on the built server, first visit and again within 15 s: home 21 and 3, `/sitemap.xml` 10 and 0, `/danh-muc` 10 and 5. |
| 4. Search        | NOT RUN | `search.spec.ts` passes; the old code sent four requests for the same words.                                                                   |
| 5. Photo address | NOT RUN | Unit tests pass.                                                                                                                               |
| 1, 2 and 6       | NOT RUN | The tables under [Measurement](#measurement), made by `tooling/load/run.sh`.                                                                   |
| 7. Tiered Cache  | NOT RUN | `cf` reads the setting back as on; the same photo answers `cf-cache-status: HIT` on its second visit.                                          |
| 8. Guide         | NOT RUN | `docs/operations.md#load-test` and `docs/operations.md#when-the-site-is-flooded`; `docs-links.test.ts` passes.                                 |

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

SCENE-D

No container died or restarted in any scene, and none came near its memory: web 147 MiB at most of 384, Postgres 100 of 384, the dashboard 53 of 512.

## Departures from the plan

- The wait of 250 ms is in `features/search/queries.ts`, not in the dialog, because the query already has the signal that ends it.
- What is kept is frozen, so that no page can change what the next visitor gets.
