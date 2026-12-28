# Plan: Chặng 2

Spec: [spec.md](spec.md). Làm trong phiên này, mỗi bước có test đỏ trước. Nền giao diện đang được dựng song song ở nhánh `nen-giao-dien`; ở `packages/ui` chặng này chỉ sửa hai lỗi tràn ngang (`SidebarInset`, `TableHead` và `TableNote`).
Standards: `docs/standards.md`, `.claude/rules/features.md`, skill `tanstart-base`, `supabase-postgres-best-practices`, `ui-flow`, `vercel-composition-patterns`, `vercel-react-best-practices`.

1. **Tài khoản và phiên trong database.** Bảng `session`, quyền, `user.ts` (khuôn Zod dùng chung với form), `password.server.ts`, `sessions.server.ts`, `users.server.ts`, `scripts/create-owner.ts`, `query_timeout` ở `client.server.ts`. Test: `password.test.ts`, `sessions.test.ts`, `users.test.ts`, `create-owner.test.ts`, `client.test.ts`. Yêu cầu 2, 3, 5, 9, 10, 11, 12.
2. **`packages/auth` mới.** `auth.server.ts`, `attempts.server.ts` (một bộ đếm cho cả đăng nhập và đổi mật khẩu), `session.ts`, `start.ts`, `functions.ts`; xóa providers, sessions cũ, web-sessions. Test: `auth.server.test.ts`, `attempts.test.ts`, `session.test.ts`, `start.test.ts`. Yêu cầu 1, 4, 6, 7, 12.
3. **`apps/web`.** Trang đăng nhập một form, đăng xuất, bỏ `/auth/*` và `/api/session`. Yêu cầu 1, 4.
4. **`apps/dashboard`.** `features/accounts`, `features/password`, trang đầu, menu theo vai trò; email nằm dưới tên; bỏ `projects`, `preferences`, `users`, `account`. Yêu cầu 6, 8, 10.
5. **e2e trên database thật.** `apps/web/e2e/database.ts` tạo lại database `e2e`; bỏ backend giả; sửa từng tệp e2e, viết `accounts.spec.ts`, `password.spec.ts`. Yêu cầu 1, 4, 5, 6, 7, 8, 10, 12.
6. **Gỡ phần thừa.** `apps/keycloak-theme`, `redis.server.ts`, `api.server.ts`, compose, CI, Dependabot, skill Redis, `docs/redis.md`, `docs/tables.md`; `start-a-project.md` thành `docs/kit.md`. Yêu cầu 13.

Rủi ro: bước 2 đến 5 chỉ chạy được khi đủ cả bốn, nên commit chung. Nhánh `nen-giao-dien` cũng sửa `__root.tsx`, `vite.config.ts`, `package.json`: nhánh nào merge sau thì rebase.

Review focus: hai cửa sổ của hai người; phiên hết hạn khi đang gõ form; khóa chính mình; database ngừng đúng lúc đăng nhập; email có chữ hoa hay khoảng trắng.
