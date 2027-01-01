# Review: Thống kê khách ngay trong dashboard

Base: the branch `ganh-tai`. R1 (full): must 0, should 1, minor 2, all fixed.

Built by: tasks 1 to 3 by one Opus agent, task 4 by a second one, the join by the main agent.

## Proof

| Requirement | Status  | Evidence                                  |
| ----------- | ------- | ----------------------------------------- |
| 1 to 12     | NOT RUN | The unit tests pass; the rest comes next. |

## Findings

- R1.1 Should, fixed: a browser without `sendBeacon` left the quick look for the product page, and each press on Zalo threw. `countVisit` ends early there. The e2e case was red on the old code.
- R1.2 Minor, fixed: Zalo opened with the middle button was not counted. The e2e case was red on the old code.
- R1.3 Minor, fixed: the database that `restore.sh` keeps still held the salts. It empties them now, and `tooling/check-deploy.sh` looks.

## Departures from the plan

- A list shows ten lines. The products also hold the ten that were asked about most, so there may be up to twenty.
- The path of a `quick` row is the page of the product, not the page where the quick look was opened.
- Adding up a full day of 50,000 rows took 0.7 to 1.9 seconds on the busy machine of the build, not 35 ms: it counts people in six ways. It happens once for each day.
- Bots are told by `isbot`, which the router already installs: a pattern of our own would also drop phones of the make Cubot.
- The handler is in `apps/web/src/lib/receive-visit.server.ts`, because `packages/core` may not import `packages/db`.
- A page that Chrome opens before the visitor asks for it counts when it is shown.
- The settings refuse an empty privacy text, so the case "the text of the shop is empty" in requirement 12 cannot happen and has no test.
- A cleaning that fails makes `backup.sh daily` exit 1. When the upload fails too, it exits 75 as before, and the monitor tells both.

Task 4, the page:

- The chart shows one of the three numbers at a time, chosen above it: questions are so few beside views that one scale would hide them. What the pointer is on is read out above the bars, not in a tooltip, because a finger opens no tooltip.
- The page opens on 7 days: today is empty every morning.
- The note under the visitors is left out for today, where nobody can come back on another day.
- The overview page has a line to the statistics too, as it has for every other page.
- The names of pages are text, not links: a stranger can send any path. The name comes from the product, category, room or article that has the slug now, hidden or not; with none, the path is shown.
- A source is stored by its name, not its domain: `www.`, `m.`, `l.` and the like go, and thirteen known ones, with a `utm_source` that means the same, become one name each (`apps/web/src/lib/visit-source.ts`). Other values are stored in lower case. A new name there counts from that day on; older rows keep what they have.
- There is no percentage while the first counted visit is later than the start of the period before. Counting rarely begins at the first second of a day, so a period that starts on that very day has none either.

## Screens

| Page                                          | Who opens it and why                                                                                  | Beside what                                                                                                            | Differences kept, and why                                                                                                                                                                                                                                                               |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/dashboard/src/routes/_authed/stats.tsx` | The owner and staff, to see how many people came, from where, and what they looked at and asked about | The articles page of the dashboard, `apps/dashboard/src/routes/_authed/posts.index.tsx`; `prototype/` has no such page | Several cards instead of one, because each answers its own question. The three numbers stand on shapes in a light tone, and the lists take the tone of the number they count: sky for visitors, butter for views, green for questions. The bars are blue, as in the shared progress bar |
