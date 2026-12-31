# Plan: Chặng 4 — Bảng món, form món, tải ảnh, lịch sử

Base: `19712fa` (`main`)
Branch: `chang-4`
Spec: `docs/sdlc/2027-01-01-chang-4/spec.md`

## Tasks & Order

1. **DB layer (`packages/db`) — Admin queries, publish cutout guard, hide/show & quick prices**
   - Files: `packages/db/src/product.ts` (shared non-server schemas/types: `adminProductFilterSchema`, `AdminProductFilter`, `AdminProductRow`, `AdminProductDetail`, `PhotoMeta`, `updateProductPricesSchema`), `packages/db/src/products.server.ts` (`listCategories`, `listAdminProducts`, `readAdminProduct`, `createProduct` with `allowOpaqueMain?: boolean` checking `"no-main-photo"` then `"no-cutout-main-photo"`, `saveProduct` with `{ publish?: boolean }`, `publishProduct`, `setProductHidden`, `updateProductPrices`), `packages/db/scripts/import-sample.ts` (pass `allowOpaqueMain: true`).
   - Tests first: extend `packages/db/src/__tests__/products.test.ts` covering:
     - `listAdminProducts`: accent-insensitive search including `đ`/`Đ`, `KL-0001` / numeric ID (plus `LIKE` wildcards & `int32` overflow), category/status filters, pagination, `hasActiveSale`, `minPrice`/`maxPrice`.
     - `readAdminProduct`: returns `photoMeta` outside `product` so `revision.data` stays clean.
     - `createProduct` / `publishProduct`: `"no-main-photo"` first, `"no-cutout-main-photo"` when only opaque main photo exists, `"unchanged"` when already published, `allowOpaqueMain: true` allowed.
     - `saveProduct(..., { publish: true })`: atomic save + publish + `"published"` revision.
     - `setProductHidden`: `hidden`/`shown` revisions & `"unchanged"`.
     - `updateProductPrices`: `mode: "all"` preserves `stock`/`leadDays`, `mode: "variants"` checks `productId` ownership, rejects stale `version`.
   - Rules: `supabase-postgres-best-practices`.

2. **Dashboard product feature backend (`apps/dashboard/src/features/products/`)**
   - Files: `schemas.ts`, `slug.ts` (`toSlug` trimming hyphens/empty output, `tileScalePresets` including `khac: 100`), `server.ts` (maps DB results to `ApiError` with status/code, wrapped in `orUnavailable`, never exposes `allowOpaqueMain`), `functions.ts` (`requireStaff` + `.validator(...)` on every exported server function), `queries.ts` (`staleTime: 0` on `productHistoryQuery`, `invalidateQueries` returned in `onSettled`), plus `apps/dashboard/messages/vi.json` keys (compiled with `pnpm --filter dashboard messages`).
   - Tests: `apps/dashboard/src/features/products/__tests__/slug.test.ts`, `server.test.ts`, `functions.test.ts` (guest/staff/owner checks), and verify `tooling/__tests__/server-functions.test.ts` passes.
   - Rules: `tanstart-base`, `.claude/rules/features.md`.

3. **Navigation & Products Table (`/dashboard/products`)**
   - Files: `apps/dashboard/src/lib/menu.ts`, `apps/dashboard/src/routes/_authed/index.tsx`, `apps/dashboard/src/routes/_authed/products.index.tsx` (`stripSearchParams`, `loaderDeps`, `Cache-Control: private, no-store`, `noindex`), `apps/dashboard/src/features/products/components/{products-page.tsx,product-price-drawer.tsx,product-status.tsx,product-error.tsx,product-history-dialog.tsx}`.
   - Features: search/category/status URL filters, pagination (24/page), `photoUrl(id, Math.min(400, width))` thumbnails, `"Đang giảm"` badge on active promos, inline single-price editing (`>= 1.000`, `<= 2.000.000.000`, multiple of `1.000`, stale handling), `WorkDrawer` multi-price editor keyed by `variant.id`, row `DropdownMenu` (`Sửa món`, `Xem trên web`, `Đăng`, `Ẩn`/`Hiện lại`, `Lịch sử`), `ConfirmDialog` for hide/show, `HistoryDialog` (`staleTime: 0`).
   - Rules: `tanstart-base`, `ui-flow`, `shadcn`, `.claude/rules/features.md`.

4. **Full-page Product Form (`/dashboard/products/new` & `/dashboard/products/$id`)**
   - Files: `apps/dashboard/src/routes/_authed/products.new.tsx`, `apps/dashboard/src/routes/_authed/products.$id.tsx`, `apps/dashboard/src/features/products/components/{product-form-page.tsx,product-options-editor.tsx,product-photos-editor.tsx}`.
   - Features:
     - Fixed fields (`name`, auto/locked `slug`, `categoryId`, `material`, `description`, `specs`, flags, `tileScale` presets).
     - Colours/sizes CRUD with reorder and synchronous rename propagation into `variants` and `photos`.
     - Simple 1-size price/stock mode (no need to open variant matrix) + expandable colour × size matrix.
     - Single-file raw binary photo uploader to `POST /dashboard/api/photos` with hint `"Chụp riêng một món, nền trống, thấy đủ chân."`, full error code mapping (incl. HEIC message & `401` ended-session notice keeping edits), default non-empty `alt`, `box` round-tripping, `"Đã tách nền"` badge, role/colour/order/focus editors.
     - Full-page safety parity with `WorkDrawer`: `useBlocker` + `AlertDialog` discard prompt (bypassed after successful create redirect), `UnsureContext` + `StaleNotice` + `NewerVersion`, `EndedNotice`, atomic `"Đăng"` (`saveProduct(..., { publish: true })`), dirty confirmation before history restore overwrites form state.
   - Unit tests: upload error code mapping helper test (`apps/dashboard/src/features/products/__tests__/photo-upload-error.test.ts`).
   - Rules: `tanstart-base`, `ui-flow`, `shadcn`, `.claude/rules/features.md`.

5. **UI comparison (`ui-flow`) & `better-interface` check**
   - Start local Postgres + `pnpm dev` and capture screenshots via `apps/web` origin (`http://localhost:3000/dashboard/products`, `/products/new`, `/products/$id`) at `1440px` and `390px` beside `faqs` / `accounts` dashboard reference.
   - Inspect every pair, fix differences (no resting borders/shadows per `docs/product/design-system.md`), write `differences.md`.

6. **Playwright e2e, SDLC review loop & records**
   - Update `isOneView` in `apps/web/e2e/layout.spec.ts` for `/dashboard/products*`.
   - Write `apps/web/e2e/products.spec.ts` covering:
     - Table search (`KL-0001`, `đ`/`Đ`), category/status filters, Back/reload URL state.
     - Inline single-price edit & multi-price drawer edit verified on storefront `/san-pham/<slug>`.
     - Create 1-size product using simple mode (no matrix opened).
     - Create 6-photo, 2-colour, 2-size different-price product, upload PNG cutout & JPEG + reject HEIC, publish, verify `/san-pham/<slug>` size switch changes price.
     - Refuse publish without transparent main photo; hide live product -> 404 on storefront -> show again -> 200.
     - Two-browser stale conflict preserving typed text + `"Xem bản mới"` + save; history restore.
     - Unsaved-changes blocker & `layout.spec.ts` at 320/390/768/1280/1440px.
   - Run `pnpm check`, `pnpm knip`, `pnpm test`, `apps/web/e2e/products.spec.ts`, `layout.spec.ts`, `unsaved.spec.ts`.
   - Run `sdlc:reviewer` (R1 full) + `sdlc:verifier`, fix findings, run R2/R3 if needed, update `review.md`, `docs/sdlc/lessons.md`, and `.agents/skills/verify-web/SKILL.md`, then commit and push `chang-4` PR to `main`.
