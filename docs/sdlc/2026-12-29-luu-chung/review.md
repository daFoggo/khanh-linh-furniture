# Nền chung để làm song song ba nhóm tính năng: review

Status: open, chưa review. Base: `40f7e0e00392212bbb67cded0046b21accc8d6bd`. Nhiều nhất ba vòng.

## Broken once

Mỗi dòng: bỏ đi một mảnh của mã, chạy test, thấy đỏ, rồi trả lại từ bản chép.

| Test                                                           | Đã bỏ đi                                                                                                      | Đỏ                                                                                         |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `packages/db/src/__tests__/history.test.ts`                    | `for("update")` khi khóa dòng; điều kiện số bản                                                               | hai người lưu cùng lúc, cả hai cùng thắng                                                  |
| `packages/db/src/__tests__/history.test.ts`                    | hủy transaction khi bị từ chối                                                                                | nội dung bị từ chối vẫn được ghi                                                           |
| `packages/db/src/__tests__/faqs.test.ts`                       | khóa của các lượt Lên, Xuống                                                                                  | hai câu trùng chỗ                                                                          |
| `packages/db/src/__tests__/products.test.ts`                   | lời `unreadable`                                                                                              | khôi phục bản sai khuôn ném lỗi                                                            |
| `packages/db/src/__tests__/migrate.test.ts`                    | gán việc cho dòng cũ; `on conflict`; `unaccent`                                                               | bản 1 không là `created`; chạy trên database đã có loại thì hỏng; không tìm được không dấu |
| `packages/db/src/__tests__/settings.test.ts`                   | kiểm đủ cả ba khóa                                                                                            | thiếu một khóa vẫn trả cài đặt                                                             |
| `packages/db/src/__tests__/marks.test.ts`                      | lời từ chối dấu lạ                                                                                            | `{xyz}` được nhận                                                                          |
| `packages/db/scripts/__tests__/import-sample.test.ts`          | ghi việc `created`; tên một loại hàng                                                                         | thiếu dòng lịch sử đầu; loại hàng khác prototype                                           |
| `packages/db/src/__tests__/faqs.test.ts`                       | mã của luật dấu lạ                                                                                            | `{cọc}` bị từ chối mà không nói vì sao                                                     |
| `packages/core/src/form/__tests__/create-app-form.test.ts`     | chữ theo mã                                                                                                   | "no dashes" thành "invalid"                                                                |
| `apps/dashboard/src/features/faqs/__tests__/server.test.ts`    | người làm; lỗi `stale`; lỗi `unreadable`                                                                      | cả ba bài                                                                                  |
| `apps/web/e2e/faqs.spec.ts`                                    | chữ của dấu lạ; đổi trạng thái ẩn; chiều Lên, Xuống; hiện bản mới; giấu Khôi phục ở bản hiện tại; nút thử lại | cả sáu bài, mỗi bài một mảnh                                                               |
| `apps/dashboard/src/lib/__tests__/photo-upload.server.test.ts` | hai chỗ so cỡ; hạn thời gian; đếm ảnh đang nhận                                                               | bài 413; bài 408; bài 503 `busy`                                                           |
| `packages/auth/src/__tests__/session.test.ts`                  | lời 401 của `staffRoute`                                                                                      | khách đi tiếp được                                                                         |
| `tooling/__tests__/server-functions.test.ts`                   | lớp kiểm của `/api/photos`                                                                                    | đường dẫn không có lớp kiểm bị nêu tên                                                     |
| `apps/web/src/lib/__tests__/serve-photo.server.test.ts`        | `isPhotoFile`                                                                                                 | 12 tên lạ, gồm `..%2f`                                                                     |
| `packages/db/src/__tests__/photos-queue.test.ts`               | nhiều nhất hai ảnh cùng lúc                                                                                   | hơn hai ảnh chạy một lúc                                                                   |
| `packages/db/src/__tests__/photos.test.ts`                     | mức rộng nhất 2400 trong `isPhotoFile`                                                                        | tên có `-2401` được nhận                                                                   |
| `packages/auth/src/__tests__/start.test.ts`                    | kiểm CSRF cho đường dẫn không phải server function                                                            | trang khác gửi được ảnh                                                                    |
| `apps/web/src/__tests__/env.server.test.ts`                    | `DATA_DIR` bắt buộc                                                                                           | server chạy khi thiếu nó                                                                   |
| `apps/web/e2e/photos.spec.ts`                                  | cache của ảnh; mã `signed_out`; kiểm CSRF; mã `heic`; mã 413                                                  | cả năm bài, mỗi bài một mảnh                                                               |

## Screens

| Page                                         | Who opens it, and why                               | States seen                                                                                  | Sizes and themes                | Measured                                                                          |
| -------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------- | --------------------------------------------------------------------------------- |
| `apps/dashboard/src/routes/_authed/faqs.tsx` | nhân viên và chủ shop, để sửa câu trả lời cho khách | trống, có câu, thêm bị từ chối, menu dòng, người khác vừa sửa, bản mới, Lịch sử, xác nhận ẩn | 1280 và 390 px, chỉ có nền sáng | không tràn ngang từ 320 px, cả khi chữ to gấp đôi (`apps/web/e2e/layout.spec.ts`) |

Look chosen: existing pattern, `/dashboard/accounts`
