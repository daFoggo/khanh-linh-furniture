# Plan: Được tìm thấy, và đẹp khi được gửi đi

**Goal:** every public page can be found, understood and sent, and CI says when one loses that.

**Architecture:** `apps/web/src/lib/seo.ts` stays the one place that writes the head. What a page says about itself is built in the feature from the data of the server, never typed twice. A share image is drawn by web when somebody asks for it and kept by Cloudflare.

**Spec:** [spec.md](spec.md). Base: `thong-ke`, which has `ganh-tai`. Each requirement number below is one of the spec.

## Global constraints

- No sample value in JSON-LD, ever. No rating, no address and no fact that the page does not show.
- No border, no shadow, tokens of `packages/ui` only. Every text is Vietnamese and in `messages/vi.json`.
- `apps/web/e2e/weight.spec.ts` stays at 230,000 bytes; the product page has about 229,300. Nothing of this goes into the code of the browser that the server can do. Do not raise the limit.
- New migrations only add, number `0005`, and the version before still works with them.
- One new dependency: `@tiptap/extension-table` 3.35.3, in the dashboard only.
- Nobody edits a file of somebody else. Who needs one says so in the report.

## Review focus

1. A name of 90 characters, a product without a size, a color, a photo or a category, a room without products, a category without products.
2. A share image asked for 50 times at once, with a wrong version, a wrong name and a query.
3. An old article, an old entry of the history and a page that is open during a release.
4. IndexNow that hangs, and a draft that must never be told.
5. A filtered list and page 2: title, canonical, and no text below the list.

### Step 0: shared ground (A, alone, one commit)

Files: `apps/web/messages/vi.json`, `apps/web/src/lib/seo.ts`, `apps/web/src/features/product/facts.ts`, `packages/db/src/{sitemap.server,sample-values,share-image}.ts`, `packages/db/src/shop.server.ts`, `package.json` of web, dashboard and packages, `pnpm-lock.yaml`.

- All new texts of the spec in `vi.json`, also those of B and C: titles, descriptions, the questions of the categories, openings, "Mục lục", "Cập nhật ngày {date}", "Cập nhật", the texts of the blocks in requirement 11.
- `publicPage` takes a list of JSON-LD blocks and a share image `{ path, width, height, alt }`.
- `shareImagePath({ kind, slug, photo, box, focus, tint, shape })` in `packages/db/src/share-image.ts`, used by the server only; the data of a page brings the finished path.
- `ShopCard` says whether its color is the one that the product page opens by itself.
- `describeProduct`, title and description of a product move to `features/product/facts.ts`. `listSitemap` moves to `sitemap.server.ts`. `isSampleValue(text)` in `sample-values.ts`, with the test that compares it with `scripts/prototype.ts`.
- `sharp` in `apps/web/package.json`, `@tiptap/extension-table` in `apps/dashboard/package.json`.

### A: head, images, icons (requirements 2, 4, 6, 7, 8, 12, 15)

Files: `apps/web/src/lib/**`, `src/routes/**`, `public/**` without the IndexNow key, `vite.config.ts`, `features/{product,help}/facts.ts`, `features/catalogue/titles.ts`, `features/rooms/head.ts`, `packages/db/src/{sitemap.server,sample-values,share-image}.ts`, `apps/dashboard/public/**`, `tooling/check-image.sh`, `docs/database.md`, `docs/language-and-search.md`.

Tests: a table over every kind of page in `seo.spec.ts`; `share-image.spec.ts` for each branch of requirement 7; `check-image.sh` draws one share image on the real image with the limits of `deploy/compose.yaml`.

### B: articles and dashboard (requirements 5, 13, 14)

Files: `apps/dashboard/src/**` without `features/stats`, `apps/dashboard/messages/vi.json`, `packages/db/src/{post,posts.server,schema.server}.ts`, migration `0005`, the IndexNow part of `packages/core`, `apps/web/public/<key>.txt`, `apps/web/src/features/articles/**`, `docs/content.md` when it exists.

The button for a table and the pasting of tables are the **last commit, alone**, because they are released after the rest. Everything that reads and shows a table comes before.

Tests: the schema for an old article, a table with uneven rows and one that is too big; the HTTP stand-in for IndexNow; `articles.spec.ts`, `posts.spec.ts`; the version before with the new migration.

### C: what the pages say, and speed (requirements 3, 9, 10, 11, 16, 17)

Files: `apps/web/src/features/{home,product,catalogue,rooms,help,shell}/**` without those of A, `apps/web/src/components/**`, `packages/db/src/links.server.ts`, the Lighthouse part of `tooling/`, `.github/workflows/ci.yml`, `docs/testing.md`.

First 16 and 17, which need nothing of step 0: measure what keeps the main thread of the rooms and of the help page busy, then fix the cause. Then merge the commit of step 0 and do the rest.

Tests: `product`, `catalogue`, `home`, `rooms`, `help`, `no-script`, `weight`, `layout-shift`.

## Join

The main agent merges A, B, C in this order, runs everything, looks at the pictures, has it reviewed, and does requirements 1, 17 (the last measurement) and 18.
