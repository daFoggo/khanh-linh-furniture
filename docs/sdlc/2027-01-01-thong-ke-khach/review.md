# Review: Thống kê khách ngay trong dashboard

Base: the branch `ganh-tai`. R1 (full): must 0, should 1, minor 2, all fixed.

Built by: tasks 1 to 3 by one Opus agent, task 4 by a second one, the join by the main agent.

## Proof

| Requirement            | Status | Evidence                                                                                                                                                                                                                                                                                                                          |
| ---------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. What counts         | PASS   | The verifier opened the built images in Chromium and read the rows: load, navigation, Back and Forward gave one `view` each, a filter, a hash, a colour and a hover none, the quick look one `quick`. `visits.spec.ts` passes.                                                                                                    |
| 2. Questions on Zalo   | PASS   | Same run: one `zalo` row for each press, also with the middle button and Enter, with the products of the page, the room or the cart.                                                                                                                                                                                              |
| 3. No address kept     | PASS   | Same run: `psql` shows no address, no browser text, no cookie; a new day gives a new code and deletes the old salt. `pg_dump` of the backup holds no salt. `tooling/check-deploy.sh` exits 0 with 27 PASS.                                                                                                                        |
| 4. Source and device   | PASS   | Same run: Google, Facebook, Zalo and both `utm` values stored, our own address never.                                                                                                                                                                                                                                             |
| 5. Who is not counted  | PASS   | Same run: the signed-in owner, Googlebot and an automated browser wrote no row in `psql`. `visits.spec.ts` passes, 22 cases with the weight.                                                                                                                                                                                      |
| 6. Numbers and ranges  | PASS   | Known rows on both sides of midnight in Vietnam: 4, 5 and 3 today, 6, 8 and 12 visitors for the longer ranges, as on the pictures `stats-*.png` of the verifier. With 18,250,000 rows (2.6 GB) and a Postgres of 384 MB, `readVisits` took 0.4 to 0.6 s for each range, and 1.3 s when it first had to add up two days of 50,000. |
| 7. Steps to a question | PASS   | Same run, picture `stats-today.png` of the verifier: 4, 2, 1, and a question before any product does not count in the third. `visits.test.ts` passes.                                                                                                                                                                             |
| 8. Who is watching     | PASS   | Same run, picture `stats-watching.png` of the verifier: one person shown 27 s after the visit without a reload, nobody after 6 minutes.                                                                                                                                                                                           |
| 9. Who may look        | PASS   | Same run: owner and staff open the page, a guest lands on `/login`; the account of the app is refused update and delete.                                                                                                                                                                                                          |
| 10. Limits             | PASS   | Requests over HTTP to the built images, picture `stats-full.png` of the verifier: 2,049 bytes give 413; 75 sends in a minute store 60, also from one IPv6 block; one address stops at 2,000 a day, the site at 50,000, and the page says so. With the sending blocked every page still works.                                     |
| 11. Cleaning           | PASS   | `backup.sh daily` removed the row of 14 months and kept that of 12, also without R2; `deploy` removed nothing; `tooling/check-deploy.sh` exits 0.                                                                                                                                                                                 |
| 12. Privacy text       | PASS   | Same run: `/ho-tro` shows the sentence after the text of the shop. The owner left the wording to the agent on 2027-01-02.                                                                                                                                                                                                         |

## Findings

R1, full, `Snapshot: 58413bd8`, base `911aca1a`.

- R1.1 Should, fixed: a browser without `sendBeacon` left the quick look for the product page, and each press on Zalo threw. `countVisit` ends early there. The e2e case was red on the old code.
- R1.2 Minor, fixed: Zalo opened with the middle button was not counted. The e2e case was red on the old code.
- R1.3 Minor, fixed: the database that `restore.sh` keeps still held the salts. It empties them now, and `tooling/check-deploy.sh` looks.

R2, scoped, since that snapshot: ship, no Must, no Should, no Minor.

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

On the live site, on 2027-01-02: a visit with a real browser wrote its two `view` rows.
