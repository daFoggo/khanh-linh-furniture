# Review: Giao diện sạch

Status: open

Look chosen: A, 5 of its 6 votes (B 2 to 0, D 2 to 0, C 1 to 1); taken from the others: the soft grey behind the open page in the menu, and the grey tile behind a product photo, which the design already has.

## Compare

Sáu màn, mỗi bản một agent mới, hai hãng. Người chấm không dựng bản nào, xem ảnh ghép ở 1280 và 390 px; lượt sau đổi bên và đổi hãng. Người chấm chưa qua bài thử của `ui-flow` (8 trên 10 cặp), nên phiếu là lời khuyên.

| Cặp                                                 | Lượt 1 (Claude) | Lượt 2 (Gemini, đổi bên) | Kết quả |
| --------------------------------------------------- | --------------- | ------------------------ | ------- |
| A, nét mảnh, với B, mảng màu                        | A               | A                        | A       |
| B với C, mặt trắng trên nền nhạt                    | C               | C                        | C       |
| C với A                                             | A               | C                        | hòa     |
| A với D (A, nút tròn, nút phụ và chip là mảng nhạt) | A               | A                        | A       |

Lý do lặp lại: B lặp nút xanh dưới từng món và có khay quanh hàng; C còn nền xám quanh hộp trắng, đúng thứ chủ dự án chê; D nhiều mảng xám hơn A.

Ruling: nút giữ hình tròn dù phiếu nghiêng về góc nhỏ của A — chủ dự án đã chốt vẻ của `prototype/design/DESIGN.md`, và hai trang họ dẫn (M3, locodeck) đều dùng nút tròn — sai thì đổi một token, `--radius-control`.
Ruling: chip giữ mảng nhạt, đang chọn màu mực — cùng lý do, và người chấm thấy nó rõ hơn viền mảnh của A — sai thì đổi một biến thể.

## Broken once

| Test                                                                                                             | Thấy đỏ trên                                                   | Đỏ vì                                                                                                                           |
| ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `packages/ui/gallery/gallery.spec.ts`, "no resting edge is heavier than a field", trang và ba lớp nổi có nút phụ | mã trước thay đổi này, `358c265`                               | chỉ nút `outline`: `button Xem chi tiết: 2px, 17.72`, `dialog-close Hủy: 2px, 16.12`, `alert-dialog-cancel Gõ tiếp: 2px, 16.84` |
| `packages/ui/gallery/gallery.spec.ts`, "the kinds of field share their corner, their margin and their lines"     | `textarea` về `rounded-lg`                                     | góc 8 px thay vì 12 px                                                                                                          |
| `packages/ui/gallery/gallery.spec.ts`, "a button in a field darkens its icon and paints nothing behind it"       | bỏ `hover:bg-transparent` ở `InputGroupButton`                 | rê chuột thì có mảng mực 5%                                                                                                     |
| `packages/ui/gallery/gallery.spec.ts`, "only the body of a long dialog/sheet scrolls", bốn test                  | bỏ `overflow-y-auto min-h-16` khỏi `DialogBody` và `SheetBody` | chân hộp ra ngoài màn; bảng trượt tràn 345 px                                                                                   |
| `packages/ui/gallery/gallery.spec.ts`, "a layer has a button to close it when the app names it"                  | `closeLabel ?? "Close"`                                        | hộp không có tên vẫn có nút đóng                                                                                                |
| `apps/web/e2e/static-error.spec.ts`, "the page stands in the middle of a small phone"                            | trang của `main`, đo bằng cùng phép đo trên HTML thật          | tiêu đề cao 24 px, hai liên kết cao 21 px và nằm sát góc trái                                                                   |
| `packages/ui/gallery/gallery.spec.ts`, "with forced colors a layer has an edge"                                  | mã trước khi sửa                                               | bảng trượt không có mép nào, các lớp khác vẫn có                                                                                |
| `packages/ui/gallery/gallery.spec.ts`, "with forced colors a field with a button is ringed as one"               | mã trước khi sửa                                               | vòng vuông chỉ quanh phần chữ của ô                                                                                             |

## Screens

Mọi ảnh "sau" được mở xem từng tấm. "Đo" là phép đo chạy bằng máy trên app thật hoặc trên trang mẫu.

| Page                                             | Who opens it and why                 | States seen                                                                                                                               | Sizes and themes                                                 | Measured                                                                                             |
| ------------------------------------------------ | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `apps/web/src/routes/index.tsx`                  | khách mới tới; người làm tìm lối vào | chưa vào, đã vào                                                                                                                          | 1280×720, 390×844, 320 px chữ 200%, màu bắt buộc, tương phản cao | chữ tiêu đề từ 30 px, lề trên 32 px, tên một dòng ở 320 px (`landing.spec.ts`)                       |
| `apps/web/src/routes/login.tsx`                  | người làm đăng nhập                  | thường, hết phiên, sai mật khẩu, sai ô                                                                                                    | 1280×720, 390×844, 320 px chữ 200%, màu bắt buộc, tương phản cao | nút trong ô song song với góc ô (`access.spec.ts`)                                                   |
| `apps/dashboard/src/routes/_authed/index.tsx`    | người làm chọn việc                  | thường, menu tài khoản                                                                                                                    | 1280×720, 390×844, 320 px chữ 200%, màu bắt buộc, tương phản cao | như trên cho menu                                                                                    |
| `apps/dashboard/src/routes/_authed/faqs.tsx`     | người làm viết và sắp câu hỏi        | thường, trống, câu rất dài, menu của hàng, thêm, sửa, sai ô, đang gửi, lỗi gửi, người khác vừa sửa, bản mới, ẩn, lịch sử, bỏ phần đang gõ | 1280×720, 390×844, 320 px chữ 200%, màu bắt buộc, tương phản cao | tràn ngang 0 px với câu 220 chữ có một từ 70 chữ; thân hộp là phần cuộn duy nhất (`gallery.spec.ts`) |
| `apps/dashboard/src/routes/_authed/accounts.tsx` | chủ shop thêm và khóa người          | thường, tên và email rất dài, người bị khóa, thêm                                                                                         | 1280×720, 390×844, 320 px chữ 200%, màu bắt buộc, tương phản cao | `accounts.spec.ts`                                                                                   |
| `apps/dashboard/src/routes/_authed/password.tsx` | mỗi người đổi mật khẩu               | thường, lỗi gửi                                                                                                                           | 1280×720, 390×844, 320 px chữ 200%, màu bắt buộc, tương phản cao | `password.spec.ts`                                                                                   |
| 404 và lỗi của hai app                           | ai gặp trang hỏng                    | không tìm thấy, mất mạng                                                                                                                  | 1280×720, 390×844                                                |                                                                                                      |
| `packages/core/src/errors/error-page.ts`         | ai gặp lỗi khi app không chạy được   | lỗi máy chủ, địa chỉ sai                                                                                                                  | 1280×720, 390×844, 320 px, màu bắt buộc, tương phản cao, focus   | giữa màn, nút cao 48 px (`static-error.spec.ts`); màu trùng token (`error-page.test.ts`)             |
