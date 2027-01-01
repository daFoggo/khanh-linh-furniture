# Plan: Chặng 7 — Bài viết

Spec: [spec.md](spec.md). Base: `2ae688a`. Branch: `chang-7`.

## Global constraints

- Only these blocks: paragraph, heading 2 and 3, bullet and ordered list, list item, hard break, photo, product card. Marks: bold, italic, link.
- Links: `https:`, `tel:`, `mailto:`, or a path that starts with exactly one `/`. Anything else is refused, never cleaned up.
- No Tiptap in `apps/web`, no `dangerouslySetInnerHTML`, 230 KB for the first load.
- Rule cards: `.claude/rules/features.md`; guides `docs/database.md`, `docs/forms.md`, `docs/ui.md`, `docs/testing.md`, `docs/product/design-system.md`.

## Tasks

### 1. Data (one agent, first)

- Files: `packages/db/src/post.ts`, `packages/db/src/posts.server.ts`, `packages/db/src/schema.server.ts`, `packages/db/src/history.ts`, `packages/db/src/history.server.ts`, `packages/db/src/shop.server.ts`, `packages/db/src/shop.ts`, `packages/db/package.json`, `packages/db/migrations/0003_*.sql`, and their tests.
- Produces: the content schema, the admin reads and writes, and the reads for visitors with photos and cards already filled in. The exact names are fixed by this task and listed in its report.
- Test that proves it: `post.test.ts` (bad links, unknown blocks, depth, size), `posts.test.ts` (requirements 1, 4, 7), a case in "a draft or a hidden product shows nowhere".

### 2. Dashboard (agent A, after 1, beside 3)

- Files: `apps/dashboard/**`, and `apps/web/e2e/posts.spec.ts`, since the dashboard is tested through web.
- Order: schemas, server, functions, queries, list page, editor page, pictures at 1440 and 390 beside the products pages, then e2e.
- Test that proves it: `features/posts/__tests__/functions.test.ts`; e2e: write a post with a card, publish it, change the price, see the new price in the post.

### 3. Web (agent B, after 1, beside 2)

- Files: `apps/web/src/**`, `apps/web/messages/vi.json`, `apps/web/e2e/articles.spec.ts`, `apps/web/e2e/weight.spec.ts`, `apps/web/e2e/helpers/shop.ts`.
- Order: list page, post page, footer link, sitemap, facts for search engines, pictures at 1440, 390 and 320, then e2e.
- Test that proves it: e2e without JavaScript, 404 for a draft and a hidden post, tags in the HTML, sitemap, weight.

### 4. Join (main agent)

- Merge `main` after `r2-photos`, `verify-web` skill and guides, `pnpm check`, `pnpm knip`, `pnpm test`, the e2e files that open the changed pages, review and verifier, one push.

## Risks

- The migration changes a constraint on `revision`, which every save writes to. Checked by all tests of `packages/db` on a migrated database.
- The editor may produce attributes that the strict schema refuses, such as `target` of a link. Checked by an e2e test that uses every button and saves.

## Review focus

- A link with a tab or an encoded character that a browser reads as another host.
- A post whose only card belongs to a hidden product; a list left empty by it.
- Two people who publish the same post at once.
- A paste from Word or from a web page.
