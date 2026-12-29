# Plan: mang đợt mới của kit về

Spec: [spec.md](spec.md). Record: none

## Global constraints

- Không đụng `packages/ui`. Không nhắc ngăn kéo hay ô ẩn như thứ đã có. Khác lúc đầu: `globals.css` có thêm phông tạm rộng bằng Allo, vì CI trên Linux cho thấy rút ngắn từng câu không chữa được gốc.
- Chỗ shop cố ý khác thì giữ của shop.
- Mỗi phép kiểm mới phải đỏ một lần vì đúng lỗi của nó.

## Tasks

### 1. Phép kiểm lúc commit và câu lặp

- Files: `tooling/check-sdlc.ts`, `tooling/__tests__/check-sdlc.test.ts`, `tooling/__tests__/docs-links.test.ts`, `docs/sdlc/README.md`, `docs/apps.md`, `docs/language-and-search.md`.
- Test that proves it: các ca của kit, thêm ca cho `review-<phần>.md`.
- Standards: `docs/sdlc/README.md`

### 2. Bốn skill và `ui-flow`

- Files: `.agents/skills/`, `.claude/skills/`, `skills-lock.json`, `README.md`, `docs/ui.md`, `tooling/__tests__/skills.test.ts`.
- Test that proves it: `skills.test.ts` đỏ khi một liên kết là junction.
- Standards: `docs/ui.md`

### 3. Mẫu thử lint ra khỏi mã nguồn

- Files: tạo `tooling/lint-probe.ts`; sửa `lint-prototype.test.ts`, `lint-classes.test.ts`.
- Interfaces: produces `lintOutsideTheSource(paths, code): string`.
- Test that proves it: hai tệp test đỏ khi tắt luật; dừng giữa chừng thì git status không đổi.
- Standards: `docs/testing.md`

### 4. Trang tự nhảy

- Files: tạo `apps/web/e2e/layout-shift.spec.ts`; sửa `apps/web/e2e/helpers/sign-in.ts`, `apps/dashboard/messages/vi.json`, `docs/ui.md`, `docs/sdlc/debt.md`.
- Test that proves it: đỏ với câu cũ ở trang Câu hỏi, và với một khối đến muộn trên mọi trang.
- Standards: `docs/testing.md`, `docs/language-and-search.md`

### 5. T3 Code, mốc của kit và hồ sơ

- Files: `CLAUDE.md`, `docs/kit.md`, `docs/sdlc/README.md`, `docs/sdlc/lessons.md`, thư mục này.
- Standards: `docs/kit.md`

## Risks

- `openAs` dùng ở gần hết e2e: chạy trọn bộ.
- Rebase lên `khong-vien`: đo lại trang nhảy, vì khoảng cách đã đổi.

## Review focus

- Câu nào còn trỏ tới thứ chưa mang về.
- Giới hạn ngang 18 px có che một lỗi thật không.
