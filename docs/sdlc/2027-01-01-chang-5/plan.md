# Plan: Chặng 5 — Tách nền ảnh sản phẩm

Spec: [spec.md](spec.md). Base: `e8f15d9`. Branch: `chang-5`. Lane: **L**.

## Tasks & Order

### 1. `packages/db` — `boxSchema`, `computeAlphaBox`, `storePhoto`, `readOriginalPhoto`, `cropPhoto`, `cutoutPhoto`

- Files:
  - `packages/db/src/product.ts` (export `boxSchema` với kiểm `x + width <= 1000 && y + height <= 1000`)
  - `packages/db/src/photos.server.ts` (`computeAlphaBox`, `storePhoto` trả `box` bên trong `inTurn`, `readOriginalPhoto`, `cropPhoto`, `cutoutPhoto`)
  - `packages/db/src/__tests__/photos.test.ts` (tests trước cho mọi trường hợp ở spec mục 1–3)
- Proved by: `pnpm --filter @workspace/db test`
- Rule cards: `supabase-postgres-best-practices`, `tanstart-base`

### 2. `apps/dashboard` backend — env, upload `box`, `cutout.server.ts`, route `/api/photo-cutout`, docs

- Files:
  - `apps/dashboard/src/env.server.ts` (`CUTOUT_URL`, `CUTOUT_TOKEN`, `cutoutConfig`)
  - `apps/web/.env.example` (chú thích biến tùy chọn)
  - `docs/cutout.md` (giao thức HTTP + 2 cách chạy: Cloudflare Worker `env.IMAGES` & sidecar PC `BiRefNet_lite-ONNX`)
  - `apps/dashboard/src/lib/photo-upload.server.ts` & `__tests__/photo-upload.server.test.ts` (trả thêm `box`)
  - `apps/dashboard/src/lib/cutout.server.ts` & `__tests__/cutout.server.test.ts` (`createHttpCutoutRemover`, `createCutoutHandler`)
  - `apps/dashboard/src/routes/api/photo-cutout.ts` (bảo vệ bằng `staffRoute`)
- Proved by: `pnpm --filter dashboard test`, `tooling/__tests__/server-functions.test.ts`
- Rule cards: `tanstart-base`

### 3. `packages/ui` — `crop.ts` & `CropFrame`

- Files:
  - `packages/ui/src/lib/crop.ts` & `packages/ui/src/lib/__tests__/crop.test.ts`
  - `packages/ui/src/components/crop-frame.tsx`
- Proved by: `pnpm --filter @workspace/ui test`
- Rule cards: `shadcn`, `ui-flow`

### 4. `apps/dashboard` UI — `ProductCutoutDrawer`, `ProductPhotosEditor`, `slug.ts`, `vi.json`

- Files:
  - `apps/dashboard/src/features/products/slug.ts` & `__tests__/slug.test.ts` (`CutoutErrorKey`, `cutoutErrorKey`)
  - `apps/dashboard/src/features/products/components/product-cutout-drawer.tsx`
  - `apps/dashboard/src/features/products/components/product-photos-editor.tsx`
  - `apps/dashboard/src/features/products/components/product-form-page.tsx` (truyền `tileScale`, `hanging`)
  - `apps/dashboard/messages/vi.json`
- Proved by: `pnpm check && pnpm knip && pnpm test`
- Rule cards: `ui-flow`, `shadcn`, `tanstart-base`

### 5. `ui-flow` Visual Inspection (1440px & 390px)

- Chạy local `dashboard` + `web` + `fake-cutout-server.mjs`, chụp và đọc ảnh 1440px & 390px của:
  - `ProductPhotosEditor` có nút `"Tách nền"` và dòng nhắc
  - `ProductCutoutDrawer` Bước 1 (CropFrame)
  - `ProductCutoutDrawer` Bước 2 (Xem trước trên nền thật `bg-tone` + `<Cutout>`)
- Sửa mọi lỗi bố cục/tương phản/vùng chạm rồi chụp lại nếu có sửa.

### 6. E2E tests (`fake-cutout-server.mjs` + `cutout.spec.ts`)

- Files:
  - `apps/web/e2e/helpers/ports.ts` (thêm cổng `fakeCutout`)
  - `apps/web/e2e/helpers/fake-cutout-server.mjs`
  - `apps/web/playwright.config.ts` (gắn `fake-cutout-server.mjs` + truyền `CUTOUT_URL`, `CUTOUT_TOKEN` vào `dashboard`)
  - `apps/web/e2e/cutout.spec.ts` (chưa đăng nhập `401`, kéo khung + bàn phím, tách nền, `"Làm lại"` giữ khung, đóng không tự áp dụng, `"Dùng ảnh này"` + đăng + kiểm `<Cutout>` storefront, tải PNG tách sẵn trực tiếp và trong drawer, từ chối ảnh đặc)
- Proved by: `cutout.spec.ts`, `products.spec.ts`, `layout.spec.ts` + `pnpm check && pnpm knip && pnpm test`

### 7. SDLC Review Loop, Records, PR & Merge

- Build review package (`review-package.mjs e8f15d9`), chạy song song `SDLC Reviewer R1 (Stage 5)` và `SDLC Verifier R1 (Stage 5)`.
- Sửa mọi phát hiện Must/Should/Minor/FAIL, chạy R2 (scoped) nếu có sửa Must/Should/FAIL.
- Hoàn thiện `review.md` (`## Proof`, `## Screens`, `Counts:`), cập nhật `.agents/skills/verify-web/SKILL.md`, kiểm `node tooling/check-sdlc.ts range e8f15d9`.
- Commit, push `chang-5`, mở PR, đợi CI xanh rồi merge vào `main`.
