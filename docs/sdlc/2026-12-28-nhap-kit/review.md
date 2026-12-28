# Review: Nhập tanstart-kit

Source: chặng 1 của [bản 1](../2026-12-28-ban-1/spec.md), "Đưa nguyên kit vào".

Đây là bản chép nguyên của `github.com/daFoggo/tanstart-kit` ở commit `600a377`. Mã trong `apps/` và `packages/` không sửa dòng nào, nên không có lượt review mới: mã đó đã được review trong kho của kit. Phần khác kit chỉ gồm tên repo, liên kết tới hồ sơ của kit, danh sách bỏ qua `prototype/`, và 7 skill chép từ chủ của chúng.

Look chosen: existing pattern, các trang của kit giữ nguyên; năm trang trong `_authed/` sẽ được thay ở chặng 2 và 3.

## Screens

Không ai mở các trang này để xem bằng mắt trong repo này. Bằng chứng duy nhất là bộ e2e của kit.

| File                                                | Ai mở, để làm gì                               | Trạng thái đã thấy | Cỡ và giao diện đã thấy               | Đã đo                    |
| --------------------------------------------------- | ---------------------------------------------- | ------------------ | ------------------------------------- | ------------------------ |
| `apps/dashboard/src/routes/_authed/account.tsx`     | Người đã đăng nhập xem tài khoản               | như bộ e2e của kit | như bộ e2e của kit; chưa xem bằng mắt | `pnpm test:e2e`: 301 qua |
| `apps/dashboard/src/routes/_authed/index.tsx`       | Người đã đăng nhập, trang đầu của dashboard    | như bộ e2e của kit | như bộ e2e của kit; chưa xem bằng mắt | `pnpm test:e2e`: 301 qua |
| `apps/dashboard/src/routes/_authed/preferences.tsx` | Người đã đăng nhập đổi tên hiển thị            | như bộ e2e của kit | như bộ e2e của kit; chưa xem bằng mắt | `pnpm test:e2e`: 301 qua |
| `apps/dashboard/src/routes/_authed/projects.tsx`    | Trang ví dụ của kit: bảng có lọc và phân trang | như bộ e2e của kit | như bộ e2e của kit; chưa xem bằng mắt | `pnpm test:e2e`: 301 qua |
| `apps/dashboard/src/routes/_authed/users.tsx`       | Trang ví dụ của kit: chỉ `admin` xem được      | như bộ e2e của kit | như bộ e2e của kit; chưa xem bằng mắt | `pnpm test:e2e`: 301 qua |
| `apps/dashboard/src/routes/login.tsx`               | Khách mở dashboard, được chuyển sang đăng nhập | như bộ e2e của kit | như bộ e2e của kit; chưa xem bằng mắt | `pnpm test:e2e`: 301 qua |
| `apps/web/src/routes/index.tsx`                     | Khách mở trang đầu của kit                     | như bộ e2e của kit | như bộ e2e của kit; chưa xem bằng mắt | `pnpm test:e2e`: 301 qua |
| `apps/web/src/routes/login.tsx`                     | Khách đăng nhập                                | như bộ e2e của kit | như bộ e2e của kit; chưa xem bằng mắt | `pnpm test:e2e`: 301 qua |

## Proof

Chạy trên cây tệp `659334b`.

| Việc                      | Kết quả | Bằng chứng                                                                                             |
| ------------------------- | ------- | ------------------------------------------------------------------------------------------------------ |
| Kiểm mã                   | PASS    | `pnpm check`: 406 tệp đúng định dạng, 343 tệp không lỗi; `pnpm knip` không báo gì                      |
| Unit test                 | PASS    | `vp test run --dir tooling`: 327 qua; `pnpm --filter "./apps/*" --filter "./packages/*" test`: 639 qua |
| E2E                       | PASS    | `pnpm test:e2e`: 301 qua                                                                               |
| E2E với Keycloak và Redis | NOT RUN | cả hai được gỡ hoặc không bật ở bản 1                                                                  |
| Image Docker              | NOT RUN | kiểm ở chặng 1 cùng phần database                                                                      |
