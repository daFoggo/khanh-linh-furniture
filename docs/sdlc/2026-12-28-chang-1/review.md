# Review: Chặng 1

Spec: [spec.md](spec.md). Plan: [plan.md](plan.md).
Base: `291abc4`. Snapshots: R1 `b013fd040000`, R2 `04763701c7ae`, R3 `dd99837c9c74`.
Ngân sách: 3 lượt. Đã dùng: 3. Lượt cuối: `Counts: must=0 should=0 minor=1`, Minor đó đã sửa.

## Proof

Verifier chạy trên snapshot R1 `b013fd040000` (S1 đến S12), rồi chạy lại S11 và T2 trên R2 và trên R3 `dd99837c9c74`. Chặng này chưa có màn hình nào.

| Yêu cầu                         | Kết quả | Bằng chứng                                                                                                                                                                                              |
| ------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Migrate                      | PASS    | `pnpm --filter @workspace/db migrate` hai lần cho hai bản dump giống hệt; một tệp đúng rồi một tệp hỏng thì bảng của tệp đúng cũng không có                                                             |
| 2. Quyền của app                | PASS    | bằng tài khoản app: `CREATE TABLE`, `ALTER`, `DROP`, `TRUNCATE`, `DELETE FROM product`, `UPDATE revision` đều bị từ chối                                                                                |
| 3. Cổng chỉ trong máy           | PASS    | `docker compose config`: cả bốn cổng ở `127.0.0.1`                                                                                                                                                      |
| 4. Database từ chối dữ liệu sai | PASS    | `schema.test.ts` qua; ghi thẳng từng loại dữ liệu sai, tất cả bị ràng buộc chặn; phần trăm 1 và 90, đợt một ngày thì được                                                                               |
| 5. Hai người lưu                | PASS    | `products.test.ts` "one of two saves at the same time wins" qua; hai kết nối, 20 vòng: mỗi vòng đúng một người thắng                                                                                    |
| 6. Lịch sử, khôi phục           | PASS    | `products.test.ts` qua; khôi phục rồi khôi phục lần khôi phục, không trường nào lệch; id giữ nguyên khi đổi tên và giá                                                                                  |
| 7. Đường dẫn và mã              | PASS    | mã `KL-0001`, `KL-0002`, rồi `KL-0004` sau một lần tạo hỏng; đường dẫn cố định sau khi đăng; `products.test.ts` cho `slug-taken` và `no-main-photo`                                                     |
| 8. Giá bán                      | PASS    | `sale-price.test.ts` qua; 23:59:59 hôm trước chưa giảm, 00:00:00 giảm, 23:59:59.999 ngày cuối còn giảm, giây sau hết; 2.000đ giảm 90% còn 1.000đ                                                        |
| 9. Ảnh                          | PASS    | `photos.test.ts` qua; xoay đúng, không còn EXIF, GPS, XMP; đủ bề rộng; tệp chữ, SVG, GIF, hỏng, quá cỡ, HEIC bị từ chối và không để lại tệp                                                             |
| 10. Dữ liệu mẫu                 | PASS    | 44 món, 67 màu, 67 phiên bản, khớp số tự đếm từ `app.js` và `anh-mon.js`; lần hai: `this database already has products`                                                                                 |
| 11. Tự hồi phục                 | PASS    | FAIL ở R1 và R2, đã sửa. Lần cuối: ngắt 10 kết nối rảnh, ngắt giữa transaction 12 lần, ngắt trước `BEGIN` 25 lần, Postgres không tới được 25 lần; lần nào truy vấn sau cũng chạy và tiến trình còn sống |
| 12. `pg` và `sharp` trong image | PASS    | image production của web với một route thử, chạy chỉ đọc: `server_version 18.7`, ghi ba bản WebP; route thử không commit                                                                                |
| Image `ops`                     | PASS    | `tooling/check-ops-image.sh`: `database is up to date` hai lần                                                                                                                                          |
| Kiểm mã và test                 | PASS    | `pnpm check`: 0 lỗi; `pnpm knip`: 0; `pnpm test`: tooling 332, ui 54, core 158, auth 124, web 29, dashboard 42, keycloak-theme 232, db 75 qua                                                           |

## Findings

R1, `Counts: must=3 should=0 minor=3`, cộng verifier FAIL S11 và T2. Tất cả đã sửa, mỗi lỗi có test đỏ trước:

1. Must: mất kết nối giữa transaction làm chết tiến trình. Sửa ở `packages/db/src/client.server.ts`.
2. Must: đọc món bằng năm truy vấn rời, có lượt lưu chen giữa thì hỏng. Đọc trong một transaction `repeatable read`.
3. Must: tên màu và cỡ được cắt khoảng trắng còn chỗ trỏ tới thì không.
4. Minor: khôi phục món nháp có đường dẫn đã bị lấy thì văng lỗi thô. Khôi phục giữ đường dẫn hiện tại.
5. Minor: test của `compose.yaml` bỏ sót dạng viết ngắn `ports: [...]`.
6. Minor: `env.server.ts` của gói không ai dùng. Đã xóa.
7. Ngoài danh sách: tệp MP4 bị trả lời là HEIC. Giờ là `unsupported`.

R2, `Counts: must=1 should=0 minor=0`, cộng verifier FAIL S11 và T2:

8. Must: `drizzle-orm` 0.45.4 chạy `begin` ngoài `try`, nên `begin` hỏng thì kết nối mất luôn; đủ mười lần thì app không vào được database. Vá ở `patches/drizzle-orm@0.45.4.patch`. Bản vá cũng thôi che lỗi thật bằng lỗi của `rollback`.

R3, `Counts: must=0 should=0 minor=1`:

9. Minor: transaction lồng nhau vẫn che lỗi thật. Thêm một dòng vào cùng bản vá, test đỏ trước. Không có logic mới nên không cần lượt nữa.

Biết và để nguyên: trên Windows, tải cùng một tệp ảnh mới hai lần đúng một lúc thỉnh thoảng báo `EPERM` khi đổi tên (2 trong 40 lần); trong image Linux là 0 trong 40. Chỉ ảnh hưởng máy phát triển.

## Broken once

Mỗi dòng: bỏ đoạn đó khỏi mã, chạy test, thấy đỏ, trả lại.

| Test                                                  | Taken out                                                                                                                    | Red                                                                                                                                                        |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/db/src/__tests__/client.test.ts`            | chỗ nghe lỗi của từng kết nối; chỗ nghe lỗi của nhóm; bản vá drizzle                                                         | "a query works again after Postgres closed every connection"; lỗi không ai bắt; "transactions that cannot begin give their connection back"                |
| `packages/db/src/__tests__/products.test.ts`          | điều kiện `version`; `for update`; transaction khi đọc; giữ id; đường dẫn cố định; kiểm ảnh chính; `slug-taken`; ghi lịch sử | "one of two saves at the same time wins", "a read during a save gives one whole version", "a published product keeps a main photo, a draft needs none" ... |
| `packages/db/src/__tests__/product.test.ts`           | cắt khoảng trắng ở phiên bản; so số ngày từ và đến; số 0 của mã                                                              | "spaces around a name do not break what points to it", "made to order needs its days in order", "the code comes from the number"                           |
| `packages/db/src/__tests__/sale-price.test.ts`        | bỏ qua đợt đã ẩn; giờ Việt Nam; `max`; mức tối thiểu 1.000đ                                                                  | các test cùng tên việc                                                                                                                                     |
| `packages/db/src/__tests__/photos.test.ts`            | xoay ảnh; chặn HEIC, MP4, số điểm ảnh, dung lượng; nền trong suốt; bề rộng                                                   | "a file that is no good photo leaves nothing" và các test ảnh khác                                                                                         |
| `packages/db/src/__tests__/schema.test.ts`            | phần trăm 1 đến 90; giá chia hết cho 1.000                                                                                   | hai dòng tương ứng                                                                                                                                         |
| `packages/db/src/__tests__/migrate.test.ts`           | giới hạn quyền của bảng `revision`; quyền trên schema                                                                        | test quyền của tài khoản app                                                                                                                               |
| `packages/db/scripts/__tests__/import-sample.test.ts` | chặn lần chạy thứ hai                                                                                                        | "a second run is refused and changes nothing"                                                                                                              |
| `tooling/__tests__/compose.test.ts`                   | thêm một dịch vụ với `ports: ["5433:5432"]`                                                                                  | "compose.yaml publishes ports on this machine only"                                                                                                        |
