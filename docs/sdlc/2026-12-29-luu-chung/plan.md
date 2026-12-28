# Plan: Nền chung để làm song song ba nhóm tính năng

Spec: [spec.md](spec.md). Record: none

## Global constraints

- Chỉ phần 1 được đổi `schema.server.ts` và thêm tệp SQL.
- Chỉ `history.server.ts` ghi vào `revision`.
- Server function và route trả mã lỗi, không trả câu chữ. Mọi câu chữ có ở cả `en.json` và `vi.json`.
- Trang không tự đặt màu, cỡ, góc: dùng component của `packages/ui` như trang Tài khoản.
- Trước mỗi commit: `pnpm check && pnpm knip && pnpm test`; đổi route hoặc server function thì thêm `pnpm test:e2e`.

## Tasks

Phần 1 rồi 2 làm trên nhánh `luu-chung`. Phần 3 làm song song ở worktree riêng, nhánh `anh`, rồi ghép vào `luu-chung`. Review một lần cho cả ba.

### 1. Lưu có lịch sử, cấu trúc database, cài đặt

- Files: tạo `packages/db/src/history.server.ts`, `history.ts` (tên việc, loại), `content.ts` (khuôn của phòng, đợt giảm giá, câu hỏi, showroom), `faqs.server.ts`, `settings.server.ts`, `marks.ts`, `migrations/0002_*.sql`; sửa `schema.server.ts`, `products.server.ts`, `settings.ts`, `package.json` (exports), `scripts/import-sample.ts`, `docs/database.md`.
- Interfaces: produces
  - `type Action = "created" | "saved" | "hidden" | "shown" | "published" | "restored"`; `type Entity = "product" | "room" | "promotion" | "faq" | "showroom" | "setting"`
  - `createWithHistory(db: Db | Tx, entity, userId: number | null, create: (tx: Tx) => Promise<{ id: number; data: object } | R>)`: `id` hoặc lời từ chối `R` (chuỗi)
  - `saveWithHistory(db: Db | Tx, { entity, id, version, userId, action }, write: (tx: Tx) => Promise<{ data: object } | R>): Promise<number | "stale" | R>`
  - `listRevisions(db, entity, id): Promise<{ version, action, by: string | null, at: Date }[]>`, mới nhất trước; `readRevision(db, entity, id, version): Promise<unknown>`
  - `listFaqs(db)`, `createFaq(db, values, userId)`, `saveFaq(db, { id, version }, values, userId)`, `setFaqHidden(db, { id, version, isHidden }, userId)`, `moveFaq(db, id, "up" | "down")`, `restoreFaq(db, { id, version, from }, userId): Promise<number | "stale" | "unreadable">`
  - `faqSchema` (`question` 1 đến 200 ký tự, `answer` 1 đến 5.000, dấu lạ thì lỗi `unknown-mark`)
  - `readSettings(db): Promise<Settings | undefined>`; `marks`, `fillMarks(text, policy): string`
- Test that proves it, viết trước: `history.test.ts` (hai kết nối, 20 vòng, với món và câu hỏi; từ chối giữa chừng không để lại gì; ai làm, việc gì), `faqs.test.ts` (tạo, sửa, ẩn, hiện, khôi phục, khôi phục lần khôi phục, `unreadable`, đổi chỗ khi trùng số và ở hai đầu), `migrate.test.ts` (nâng từ hai tệp cũ có dữ liệu; loại hàng không trùng; quyền), `marks.test.ts`, `settings.test.ts`, `import-sample.test.ts` (mỗi mục một dòng lịch sử `created`), `products.test.ts` còn xanh và thêm `unreadable`.
- Yêu cầu 1 đến 5, phần hàm của 9 và 10.
- Standards: `docs/database.md`; skill `supabase-postgres-best-practices`.

### 2. Trang Câu hỏi

- Files: tạo `apps/dashboard/src/features/faqs/` (`schemas`, `server`, `functions`, `queries`, `components/faqs-page.tsx`, `faq-forms.tsx`), `apps/dashboard/src/components/stale-notice.tsx`, `history-dialog.tsx`, `routes/_authed/faqs.tsx`; hộp thoại dùng chung với trang Tài khoản tách từ `account-dialog.tsx` ra `components/work-dialog.tsx`; sửa `app-sidebar.tsx`, hai tệp chữ, `apps/web/e2e/layout.spec.ts`; tạo `apps/web/e2e/faqs.spec.ts`; sửa `docs/add-a-feature.md`, bản đồ của skill `verify-web`.
- Interfaces: consumes phần 1; produces `StaleNotice` (`onShow`, `children`: bản mới khi đã mở), `HistoryDialog` (`title`, `revisions`, `currentVersion`, `onOpen(version)`, `onRestore(version)`, `isBusy`, `error`, `children`: nội dung bản đang mở), `WorkDialog`, `WorkDialogFooter`. Lỗi `ApiError(409, { code: "stale" })`, `ApiError(422, { code: "unreadable" })`.
- Test that proves it: `faqs.spec.ts`: thêm, sửa, ẩn, hiện, Lên và Xuống, dấu lạ; hai trình duyệt sửa một câu; lịch sử, khôi phục, khôi phục lần khôi phục; người đã khóa còn hiện tên. `layout.spec.ts` ở 390, 768px và chữ 200%.
- ui-flow: `Look chosen: existing pattern, /dashboard/accounts`. Hộp Lịch sử và lời báo bản cũ là mẫu mới nên soát bằng `better-interface`, chụp 1280 và 390px.
- Yêu cầu 6, 7, 8, phần màn của 9.
- Standards: `.claude/rules/features.md`; `docs/forms.md`; `docs/data.md`; `docs/ui.md`.

### 3. Tải và phục vụ ảnh

- Files: sửa `packages/auth/src/session.ts` (`staffRoute`), `packages/db/src/photos.server.ts` (tối đa hai ảnh xử lý cùng lúc), `photo-sizes.ts` (`photoUrl`), `packages/db/src/env.server.ts` (`DATA_DIR`), `apps/dashboard/src/routes/api/photos.ts`, `apps/web/src/routes/anh.$file.ts`, `apps/*/vite.config.ts` (sharp), `.env.example`, `playwright.config.ts`, `tooling/check-image.sh`, `.github/workflows/ci.yml` nếu cần, `docs/operations.md`, `docs/database.md`, `docs/auth.md`.
- Interfaces: consumes `storePhoto`; produces `POST /dashboard/api/photos` với bảng mã ở mục 11 của spec; `GET /anh/$file`; `photoUrl(id: string, width: number): string`; `staffRoute`.
- Test that proves it, viết trước: test route (từng dòng trong bảng mã, thân 60 MB dừng ở 25 MB, đường truyền đứng quá hạn, yêu cầu thứ bảy, khách không bị đọc thân); test tên tệp (`..%2f`, tệp gốc, rộng không có); `apps/web/e2e/photos.spec.ts` tải qua `web` rồi mở ảnh; `check-image.sh` gửi ảnh vào image `dashboard` và đọc qua image `web`.
- Yêu cầu 11, 12, 13.
- Standards: `docs/auth.md#protect-a-server-route`; skill `docker-build-strategies`.

## Risks

- `createProduct`, `saveProduct` đổi ruột: chạy `pnpm graph impact`, test cũ giữ nguyên lời kỳ vọng.
- Tệp SQL sinh ra không có `unaccent` và loại hàng: thêm tay trước khi commit; `migrate.test.ts` canh.
- Trạng thái "bản mới" của form phải sống qua lần đọc lại danh sách. Đừng dùng `key` theo số bản, nó xóa chữ đang gõ.
- Phần 3 đi qua proxy của `web`: trả lời sớm khi thân còn đang gửi có thể bị đứt kết nối. Test qua đúng đường đó.

## Review focus

1. Hai người đổi chỗ, sửa và ẩn cùng một câu cùng lúc.
2. Khôi phục bản trùng với bản hiện tại, và bản của khuôn cũ.
3. Mất mạng giữa lúc tải ảnh: chỗ trong hàng được trả lại.
4. Phiên hết hạn khi hộp thoại đang có chữ.
5. Câu hỏi rất dài, có `<`, `{`, xuống dòng.
