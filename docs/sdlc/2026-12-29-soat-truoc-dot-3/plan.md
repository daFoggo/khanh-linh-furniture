# Plan: Sửa các lỗi từ buổi soát codebase trước đợt 3

Spec: [spec.md](spec.md). Record: none

## Global constraints

- Viết test thấy đỏ trước vì đúng lý do, rồi mới sửa; sau cùng kiểm tra `## Broken once` bằng cách bỏ từng mảnh mã mới và thấy đúng test đỏ.
- Không thêm dependency, không đổi vẻ ngoài, không đổi bảng Postgres, không đụng `packages/ui/**`, `prototype/**`, `tanstart-kit`, `plugins/cache`, `marks.ts`, `packages/db/tsconfig.json`, `faq-history.tsx`, `faq-forms.tsx`.
- Không bình luận thường, không `any`, `as`, `!`.
- Dùng `E2E_PORT=4373`, không chạy song song các bộ kiểm nặng hay chạy `knip` cùng `pnpm test`.

## Tasks

### 1. Lỗi DB, sản phẩm, phiên và kiểm quyền (M1, M2, M3, M4, m4, m6)

- Files:
  - M1: `packages/db/package.json` (export `./password`), `packages/auth/src/unavailable.server.ts`, `packages/auth/src/__tests__/unavailable.server.test.ts`, `apps/web/e2e/broken/fail-at.ts`.
  - M2: `packages/db/src/text.ts`, `packages/db/src/product.ts`, `packages/db/src/content.ts`, `packages/db/src/settings.ts`, `packages/db/src/user.ts`, `packages/db/src/products.server.ts`, các test `product.test.ts`, `products.test.ts`, `faqs.test.ts`, `settings.test.ts`.
  - M3 + m4 + m6: `packages/db/src/sessions.server.ts`, `packages/db/src/__tests__/sessions.test.ts`, `packages/auth/src/auth.server.ts`, `packages/auth/src/__tests__/auth.server.test.ts`, `apps/web/e2e/auth.spec.ts`.
  - M4: `tooling/__tests__/server-functions.test.ts`, `docs/apps.md` (câu mô tả danh sách theo tệp).
- Test trước: mỗi mục viết test đỏ trước, chạy xác nhận đúng lỗi, rồi sửa cho xanh.

### 2. Hạ tầng ảnh, đọc body, biến môi trường, ngôn ngữ và form (S4, S5, S6, S7, S8, S9, S10)

- Files:
  - S4: `tooling/check-image.sh`, `docs/auth.md`.
  - S5: `tooling/__tests__/messages.test.ts`.
  - S6: `packages/db/src/photos.server.ts`, `packages/db/src/__tests__/photos.test.ts` (đo thực tế 24 MP × 6 trước khi đổi đường gọi `sharp`).
  - S7: `packages/core/src/request/read-body.server.ts`, `packages/core/package.json`, `packages/core/src/request/browser-errors.server.ts`, `apps/dashboard/src/lib/photo-upload.server.ts`, `packages/core/src/request/__tests__/read-body.server.test.ts`, `packages/core/src/request/__tests__/browser-errors.server.test.ts`.
  - S8: `packages/auth/src/env.server.ts`, `docs/auth.md`, `apps/web/.env.example`, `apps/web/src/__tests__/env.server.test.ts`, `apps/dashboard/src/__tests__/env.server.test.ts`.
  - S9 + S10: `packages/core/src/form/components/fields.tsx`, `packages/core/src/form/components/choice-field.tsx`, `packages/core/src/form/components/textarea-field.tsx`, `packages/core/src/form/create-app-form.ts`, `apps/dashboard/src/components/form.ts`, `apps/dashboard/src/components/__tests__/choice-field.test.tsx`, `apps/dashboard/src/features/accounts/components/account-forms.tsx`, `apps/dashboard/src/features/accounts/__tests__/account-forms.test.tsx`, `apps/dashboard/src/features/password/components/password-page.tsx`, `apps/dashboard/src/features/password/__tests__/password-page.test.tsx`, `docs/forms.md`.

### 3. E2E ổn định, lấp 4 khoảng trống test, tiểu tiết và 2 guard sổ bài học (S12, S13, m1, m2, m3, m9, L45, L59)

- Files:
  - S12 + L45: `apps/web/e2e/helpers/hold-requests.ts`, `apps/web/e2e/helpers/elements.ts`, `apps/web/e2e/access.spec.ts`, `apps/web/e2e/auth.spec.ts`, `apps/web/e2e/language.spec.ts`, `apps/web/e2e/layout.spec.ts`, `apps/web/src/__tests__/e2e-elements.test.ts`.
  - S13: `apps/dashboard/src/__tests__/env.server.test.ts`, `apps/dashboard/src/lib/__tests__/server-fn.ts`, `apps/dashboard/src/features/{accounts,password,faqs}/__tests__/functions.test.ts`, `packages/db/src/__tests__/products.test.ts`, `packages/db/src/__tests__/migrate.test.ts`.
  - m1, m2, m3, m9, L59: `README.md`, `CLAUDE.md`, `docs/kit.md`, `docs/sdlc/lessons.md`, `docs/operations.md`, `docs/apps.md`, `.agents/skills/ui-flow/SKILL.md`, `tooling/check-sdlc.ts`, `tooling/__tests__/docs-links.test.ts`, `packages/core/src/components/language-switch.tsx`, `apps/dashboard/src/components/language-switch.tsx`, `packages/core/src/errors/components/default-error.tsx`, `packages/core/src/errors/error-page.ts`, `apps/web/src/components/form.ts`, `apps/web/src/components/__tests__/form-messages.test.tsx`, `apps/web/src/styles.css`, `apps/web/package.json`, `apps/dashboard/package.json`, `packages/db/src/__tests__/client.test.ts`.

### 4. Broken once, kiểm tra trọn bộ và commit

- Chạy `Broken once` cho mọi tệp test có bài mới, ghi bảng trong `docs/sdlc/2026-12-29-soat-truoc-dot-3/review.md` (`Status: open`).
- Chạy tuần tự: `pnpm check`, `pnpm knip`, `pnpm test`, `E2E_PORT=4373 pnpm --filter web run test:e2e`, dựng image `web` và chạy `bash tooling/check-image.sh web`.
- Commit Conventional Commits tiếng Anh với `Sdlc-Review: docs/sdlc/2026-12-29-soat-truoc-dot-3/review.md`, không `--no-verify`.
