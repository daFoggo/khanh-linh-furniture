# Plan: Thống kê khách ngay trong dashboard

**Goal:** the shop opens "Thống kê" and sees how many people came, from where, what they looked at and what they asked about.

**Architecture:** web sends each view and each click on Zalo with `sendBeacon` to one route of its own. That route works out the anonymous code, drops what does not count and adds a row to `visit`. The dashboard adds up a finished day once into `visit_day` and reads the rest from there.

**Spec:** [spec.md](spec.md). Base: the branch `giam-sat-telegram`, because both change `deploy/backup.sh`.

## Global constraints

- No address and no browser string is stored or logged, and no cookie is set.
- A day is a day in `Asia/Ho_Chi_Minh`, in SQL too.
- Nothing about counting may slow down or break a page: no `await` before a navigation, no error shown, no retry.
- `apps/web/e2e/weight.spec.ts` allows 230,000 bytes and the product page has 229,008. Do not raise it. What the browser loads for this stays under 900 bytes as that test counts.
- The migration only adds tables. It is `0004`.

## Review focus

1. Two requests at the first second of a day: one salt, and no visitor counted twice.
2. A click on Zalo opens another app on a phone, and the page may be gone at once: the row is still written.
3. Going back and forward, and a page loaded on hover that nobody opens.
4. A hidden or deleted product in an old row: the page still opens.
5. The first day, with nothing to compare with: no percentage, no division by zero.

### Task 1: store and read (`packages/db`)

- `schema.server.ts`, migration `0004`: `visit` (`at`, `visitor bigint`, `kind`, `path`, `products int[]`, `device`, `source`, `utm_source`, `utm_campaign`; index on `at`), `visit_salt` (`day` primary key, `salt`), `visit_day` (`day`, `part`, `key`, `visitors`, `views`, `asks`; primary key `day, part, key`). Grants: `visit` and `visit_day` select and insert, `visit_salt` select, insert and delete.
- `visits.server.ts`:
  - `addVisit(db, { address, browser, ...row }, now)`: makes the salt of the day when there is none and deletes the older ones in the same transaction; keeps it in memory for the day.
  - `readVisits(db, range, now)` with `range` one of `today`, `week`, `month`, `year`: first fills each finished day that `visit_day` lacks (`on conflict do nothing`), one statement for each day. Gives totals, the totals before, the chart, pages, products, sources, devices, the three steps of the funnel, and `isFull`. A page carries the name and the kind of what its path shows now. The totals before are left out when counting began inside that period.
  - `countWatching(db, now)`.
- `visit_day.part` is `total`, `path`, `product`, `source`, `device` or `funnel`. Keep for a day at most 200 keys of a part.
- `scripts/prune-visits.ts`: deletes rows older than 13 months from `visit` and `visit_day`, and every salt that is not of today.
- Tests on a real database: known rows on both sides of midnight in Vietnam; one person on two days has two codes; no column holds the address or the browser; the grants.

### Task 2: count (`apps/web`)

- `routes/api/visit.ts` with its handler beside `browser-errors`: `Sec-Fetch-Site`, `readBody` of 2 KB, zod. Always answers 204 or a 4xx without a body. It drops: a bot by its browser string, somebody signed in (`auth.load()`, only when there is a session cookie), and what is over a limit: 60 in a minute and 2,000 in a day for an address (`addressKey`), 50,000 in a day for the site, counted from the table at a start.
- The product of a view comes from the slug in the path, on the server. The device comes from the browser string, on the server.
- In the browser: one listener of the router for a path that changed, one click listener on the document for `a[href^="https://zalo.me/"]` that reads the product ids from `data-products` of the link, and one call from the quick look. Nothing when `navigator.webdriver`. The source and the two `utm_` values go with the first row of a load only.
- `data-products` on the links of the product page, the quick look, a room and the cart.
- The fixed sentence on the privacy part of the help page: "Web đếm số lượt xem ẩn danh để biết món nào được quan tâm. Web không dùng cookie để theo dõi bạn và không lưu địa chỉ mạng của bạn."
- E2e as requirements 1, 2, 5, 10 and 12 say; `weight.spec.ts` passes.

### Task 3: clean up (`deploy`)

- `pg_dump` leaves out the data of `visit_salt`. `backup.sh daily` runs the script of task 1 in `ops` after the local copy is done and before the upload; when it fails, the upload still runs, the exit code is not 0, and `state/backup-daily` says `prune=failed`, which `monitor.py` tells as its own message.
- `tooling/check-deploy.sh`: an old row is gone after `daily` also when R2 fails, still there after `deploy`; the salt is not in the copy. `tooling/monitor_test.py` for the message.

### Task 4: the page (`apps/dashboard`)

- `features/stats`, `routes/_authed/stats.tsx`, a line in the menu for both roles, `requireStaff`. The range is in the URL. Skill `ui-flow`, the existing parts of `packages/ui`, no library for the chart: bars in SVG with a text for each, readable without color and by a screen reader.
- From top to bottom: the range, "Đang xem" (asks again every 30 seconds), three numbers with their change, the chart, the funnel, pages, products, sources, devices. Under the visitors: "Một người quay lại ngày khác được đếm lại."
- With nothing counted yet, the page says so and what will appear.
- E2e for requirements 6, 8 and 9.

## Who does what

One builder for tasks 1 to 3, in that order, because they share names. A second one for task 4 when task 1 is committed. The guide, the join, the measuring of `readVisits` on 18 million rows (12 months under a second once the days are added up) and the review are the main agent's.
