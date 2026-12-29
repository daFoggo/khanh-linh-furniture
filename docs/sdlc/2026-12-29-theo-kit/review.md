# Mang bản sửa của kit về: review

Status: open. Base: `54a4e24`. Nhiều nhất ba vòng: R1 đọc cả thay đổi, tối đa hai vòng sau chỉ đọc phần sửa.

## Findings

Chưa có vòng nào.

## Proof

Chạy trên `4caae89`: `pnpm check`, `pnpm knip`, `pnpm test` đều trả 0. E2e chỉ chạy các tệp bị đụng, `E2E_PORT=5373`, hai worker: `connection`, `log`, `leave-early`, `dashboard`, `layout` 72 trên 72; sau đó `log` thêm một bước, 5 trên 5. Trọn bộ e2e: NOT RUN ở máy này, CI chạy.

| Yêu cầu | Kết quả | Bằng chứng                                                                                                                                    |
| ------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| 1       | PASS    | `apps/web/e2e/leave-early.spec.ts` trong WebKit: 60 trên 60 với hai bản vá, 18 trên 30 đỏ khi không có                                        |
| 2       | PASS    | `pnpm-workspace.yaml`, `docs/operations.md`                                                                                                   |
| 3       | PASS    | `apps/web/e2e/connection.spec.ts`, `apps/web/e2e/dashboard.spec.ts`, `apps/web/e2e/layout.spec.ts`                                            |
| 4       | PASS    | `tooling/__tests__/lint-markup.test.ts`                                                                                                       |
| 5       | PASS    | `tooling/__tests__/e2e-clock.test.ts`                                                                                                         |
| 6       | PASS    | `apps/web/e2e/log.spec.ts`. Đo riêng: báo lỗi quá lớn được 413 trong khoảng 10 ms, hoặc bị đóng kết nối sau khoảng 6 giây; không lần nào treo |
| 7       | PASS    | `CLAUDE.md` nêu `010fb34`                                                                                                                     |

## Broken once

| Test                                                                                         | Đã phá                                                                     | Đỏ                                                                                                                                                                                                          |
| -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/e2e/leave-early.spec.ts`, mười bài                                                 | không có hai bản vá (mã trước thay đổi này)                                | 18 trên 30 lượt (`--repeat-each=3`); nút Đăng nhập không có hoặc khóa mãi. Có đủ hai bản vá: 0 trên 30, rồi 0 trên 60 (`--repeat-each=6`). Thiếu một trong hai: không đo lại ở đây, kit đo 15 và 16 trên 30 |
| `apps/web/e2e/connection.spec.ts`, "only the pages in the menu of this person load ahead"    | mã trước thay đổi này                                                      | 3 trên 3 lượt: nhân viên tải cả `accounts`                                                                                                                                                                  |
| `apps/web/e2e/log.spec.ts`, "/api/browser-errors answers a report without a length", hai app | đòi có `Content-Length`; rồi, lần khác, không trả lời khi quá lớn          | cả hai app: 413 thay vì 204; rồi hết 30 giây. Mã của shop vốn đã đúng, test chỉ giữ nó                                                                                                                      |
| `tooling/__tests__/lint-markup.test.ts`, "confirm-after-answer"                              | tắt luật trong `vite.config.ts`; ca `finish()` chạy trước khi luật biết nó | "the rules are on…"; ca `finish()`. Lỗi cũ đặt lại vào `password-page.tsx` thì `vp check` từ chối                                                                                                           |
| `tooling/__tests__/e2e-clock.test.ts`                                                        | thêm một tệp e2e gọi `waitForTimeout(100)`                                 | "no end-to-end test counts on the speed of the machine"                                                                                                                                                     |
