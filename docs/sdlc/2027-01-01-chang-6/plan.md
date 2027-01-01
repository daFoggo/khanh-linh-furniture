# Plan: Chặng 6 — Đợt giảm giá, Cài đặt, Showroom, Phòng

Spec: [spec.md](spec.md). Base: `2041f13`. Branch: `chang-6`.

Rule cards binding: `.claude/rules/features.md`, `docs/database.md`, `docs/testing.md`, `docs/ui.md`, `docs/auth.md`.

## Tasks (in order, tests first per task)

1. **`packages/db` — Schemas & types**
   - Files: `packages/db/src/content.ts`, `packages/db/src/settings.ts`, `packages/db/package.json`
   - Export `Showroom`, `Room`, `Promotion` types from `content.ts`.
   - Export `settingKeys`, `SettingKey`, `settingKeySchema` from `settings.ts`, add real calendar-date check for `holidays` (`dd/mm` or `dd/mm/yyyy`) and `opensAt < closesAt` check on `policy`.
   - Add `./showrooms`, `./promotions`, `./rooms` exports to `packages/db/package.json`.
   - Proof: `packages/db/src/__tests__/settings.test.ts` (invalid dates `32/13`, `31/4`, `29/2/2027` while allowing recurring `29/2`, `opensAt >= closesAt`).

2. **`packages/db` — `showrooms.server.ts`**
   - Files: `packages/db/src/showrooms.server.ts`, `packages/db/src/__tests__/showrooms.test.ts`
   - Mirror `faqs.server.ts`: `listShowrooms`, `createShowroom`, `saveShowroom`, `setShowroomHidden`, `restoreShowroom`, `moveShowroom` (`pg_advisory_xact_lock(hashtext('showroom order'))`).
   - Proof: CRUD, hide/show/unchanged, stale version, restore & restore-of-restore, unreadable revision, move & concurrent move.

3. **`packages/db` — `promotions.server.ts`**
   - Files: `packages/db/src/promotions.server.ts`, `packages/db/src/__tests__/promotions.test.ts`
   - Export `vietnamToday`, `promotionStatus`, `listPromotions`, `listPromotionProducts`, `createPromotion`, `savePromotion`, `setPromotionHidden`, `restorePromotion`.
   - Dedup `productIds`, match `promotion_product_product_id_product_id_fk` -> `"missing-product"` on create/save/restore.
   - Proof: 12-product promotion, Vietnam TZ status precedence (`hidden > upcoming > ended > active`), hiding stops `discounts(db, now)` immediately, stale + concurrent two-connection race, restore & restore-of-restore, missing product refusal, dedup.

4. **`packages/db` — `rooms.server.ts`**
   - Files: `packages/db/src/rooms.server.ts`, `packages/db/src/__tests__/rooms.test.ts`
   - Export `listRoomsAdmin` (joining `photo` for `width, height, transparent` and ordered `room_product`), `createRoom`, `saveRoom`, `setRoomHidden`, `restoreRoom`, `moveRoom` (`pg_advisory_xact_lock(hashtext('room order'))`).
   - Dedup `products` by `productId` preserving first occurrence; match `room_slug_unique`, `room_photo_id_photo_id_fk`, `room_product_product_id_product_id_fk` on create/save/restore.
   - Proof: CRUD, ordering & `inPhoto`, `slug-taken`, `missing-photo`, `missing-product`, hide/show/unchanged, stale, restore & restore-of-restore, move & concurrent move, storefront `listRooms`/`readRoom` sees edits and omits hidden rooms.

5. **`packages/db` — `settings.server.ts` admin helpers**
   - Files: `packages/db/src/settings.server.ts`, `packages/db/src/__tests__/settings.test.ts`
   - Keep `readSettings(db)` intact. Add `listSettingsAdmin`, `readSettingHistory`, `readOldSetting`, `saveSetting`, `restoreSetting` (always resolving `setting.id` from `key` server-side).
   - Proof: admin list, unusable detection, save all 3 keys, stale refusal, history, old read, restore & restore-of-restore, storefront `readSettings` sees changes.

6. **`apps/dashboard` — Shared wiring & messages**
   - Files: `apps/dashboard/src/lib/menu.ts`, `apps/dashboard/src/components/form.ts`, `apps/dashboard/messages/vi.json`
   - Add menu entries (`/promotions`, `/rooms`, `/showrooms` for staff/owner; `/settings` with `isForOwner: true`).
   - Register `days-out-of-order` (and any new Zod error codes) in `form.ts`.
   - Add Vietnamese copy (modern tone placement, zero duplicate keys).

7. **`apps/dashboard` — Showrooms feature & route**
   - Files: `apps/dashboard/src/features/showrooms/*`, `apps/dashboard/src/routes/_authed/showrooms.tsx`
   - Full `schemas -> server -> functions -> queries -> components -> route` + `__tests__/functions.test.ts` (`requireStaff`).

8. **`apps/dashboard` — Promotions feature & route**
   - Files: `apps/dashboard/src/features/promotions/*`, `apps/dashboard/src/routes/_authed/promotions.tsx`
   - Full `schemas -> server -> functions -> queries -> components -> route` + `__tests__/functions.test.ts` (`requireStaff`).
   - Searchable multi-product picker (code/name/category filter, select/deselect filtered, selected count) + readable history names.

9. **`apps/dashboard` — Rooms feature & route**
   - Files: `apps/dashboard/src/features/rooms/*`, `apps/dashboard/src/routes/_authed/rooms.tsx`
   - Full `schemas -> server -> functions -> queries -> components -> route` + `__tests__/functions.test.ts` (`requireStaff`).
   - Photo uploader (`/dashboard/api/photos`, local `hasEnded` + `<EndedNotice />`), `alt`, `focusX`/`focusY` with `object-position` preview, slug auto-gen + edit warning, ordered product list with `inPhoto` toggle.

10. **`apps/dashboard` — Settings feature & route (owner-only)**
    - Files: `apps/dashboard/src/features/settings/*`, `apps/dashboard/src/routes/_authed/settings.tsx`
    - Full `schemas -> server -> functions -> queries -> components -> route` + `__tests__/functions.test.ts` (`requireOwner` on ALL functions; staff gets 403!).
    - Three independent `Card` forms (`policy`, `seller`, `legal`), each with its own `Save`, `StaleNotice`/`NewerVersion`, and `HistoryDialog`.

11. **Build route tree, `ui-flow` screenshots (`1440px` & `390px`), inspect & fix**
    - Build dashboard to regenerate `routeTree.gen.ts`.
    - Capture & visually review screenshots for `/dashboard/showrooms`, `/dashboard/promotions` (+ drawer), `/dashboard/rooms` (+ drawer), `/dashboard/settings`.

12. **Playwright E2E (`apps/web/e2e/stage6.spec.ts`)**
    - No `{ timeout }` options (`e2e-clock.test.ts`). Clean up / restore state in `finally`.
    - Test Req 12 (12-product promo -> `/danh-muc/dang-giam` & `/san-pham/<slug>` -> hide reverts immediately).
    - Test Req 15 + 13 + 16 (staff blocked from `/dashboard/settings` menu + 403; owner edits `returnDays` -> `/san-pham/<slug>` & `/ho-tro` update -> restore from history reverts).
    - Test Req 9 + 13 (showroom CRUD/hide/restore -> `/ho-tro`; room CRUD/hide -> `/theo-phong/<slug>` renders then 404).

13. **Verification, SDLC R1–R3 review loop, `review.md`, `verify-web/SKILL.md`, PR & merge**
    - `pnpm check && pnpm knip && pnpm test` + Playwright (`stage6`, `accounts`, `faqs`, `layout`, `layout-shift`).
    - `review-package.mjs 2041f13`, fresh Reviewer R1 + Verifier R1, fix loop until `must=0 should=0`.
    - `node tooling/check-sdlc.ts range 2041f13`, commit, push `chang-6`, PR, green CI, merge into `main`.
