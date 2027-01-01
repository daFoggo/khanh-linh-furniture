# Review: Thống kê khách ngay trong dashboard

Base: the branch `giam-sat-telegram`. The review has not run yet.

Built by: tasks 1 to 3 by one Opus agent, task 4 by a second one, the join by the main agent.

## Proof

| Requirement | Status  | Evidence                                  |
| ----------- | ------- | ----------------------------------------- |
| 1 to 12     | NOT RUN | The unit tests pass; the rest comes next. |

## Departures from the plan

- A list shows ten lines. The products also hold the ten that were asked about most, so there may be up to twenty.
- The path of a `quick` row is the page of the product, not the page where the quick look was opened.
- Adding up a full day of 50,000 rows took 0.7 to 1.9 seconds on the busy machine of the build, not 35 ms: it counts people in six ways. It happens once for each day.
- Bots are told by `isbot`, which the router already installs: a pattern of our own would also drop phones of the make Cubot.
- The handler is in `apps/web/src/lib/receive-visit.server.ts`, because `packages/core` may not import `packages/db`.
- A page that Chrome opens before the visitor asks for it counts when it is shown.
- The settings refuse an empty privacy text, so the case "the text of the shop is empty" in requirement 12 cannot happen and has no test.
- A cleaning that fails makes `backup.sh daily` exit 1. When the upload fails too, it exits 75 as before, and the monitor tells both.
