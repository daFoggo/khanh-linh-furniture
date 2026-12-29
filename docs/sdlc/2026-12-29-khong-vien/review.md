# Review: Không viền, không bóng

Status: open. Base: `5060c63`. Nhiều nhất ba lượt.

Look chosen: B, one of three versions built apart on the same seven screens; taken from C: the neutral grey, a hint in every field and the way corners group.

## Proof

Chờ người kiểm.

## Broken once

Vẻ cũ, trước khi đổi component nào (`playwright test --project chromium -g "at rest|only what floats"`): 8 đỏ, 9 xanh. Các bài khác được làm hỏng từng chỗ trên vẻ mới rồi trả lại.

| Test                                                                                                  | Làm hỏng                                                                                                   | Đỏ thế nào                                                                                                                               |
| ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/ui/gallery/gallery.spec.ts`, "nothing at rest has a visible line"                           | mã cũ                                                                                                      | trang mẫu 199 cạnh (nút 64, ô 20, nhóm ô 16, ô nhiều dòng 12, ô chọn 12, …), hộp ngắn, hộp dài 8, hộp xác nhận 4, vạch trong trình đơn 1 |
| cùng tệp, "only what floats has a shadow"                                                             | mã cũ; trên vẻ mới: thêm `shadow-lg` vào hộp thoại                                                         | mã cũ: ba hộp thoại có bóng; vẻ mới: hai hộp thoại đỏ                                                                                    |
| cùng tệp, "a field says with its fill and one line…"                                                  | bỏ nét 2 px của ô                                                                                          | nhóm ô đỏ; ô đơn còn nét của trình duyệt, cũng 2 px trong mép                                                                            |
| cùng tệp, "a field that the browser filled in keeps its color"                                        | bỏ màu viền khi điền sẵn                                                                                   | lệch 16 nấc màu ở mép ô                                                                                                                  |
| cùng tệp, "each state … differs from rest in two ways"                                                | bỏ dấu tích của chip                                                                                       | chip đang chọn chỉ còn khác màu                                                                                                          |
| cùng tệp, "a row answers with a round shape and never with a line"                                    | bỏ góc bo của hàng; thêm vạch 3 px bên trái khi menu mở                                                    | `0px`; bóng lõm của vạch. Lần đầu vạch này lọt lưới, nên bài đo thêm bóng                                                                |
| cùng tệp, "an item of a menu shows…"                                                                  | bỏ nét của bàn phím                                                                                        | mục đang focus chỉ khác một điểm                                                                                                         |
| cùng tệp, "the keyboard draws a line in a list"                                                       | bỏ nét của bàn phím ở ô chọn; ở ô tìm thì mã đang dựng đỏ thật, vì `outline-none` thắng nét                | `none`                                                                                                                                   |
| cùng tệp, "a dialog and a sheet hardly dim the page"                                                  | lớp phủ 40%                                                                                                | 0,4 thay vì 0,1                                                                                                                          |
| cùng tệp, "a … button keeps … px beside its text"                                                     | mã đang dựng đỏ thật ở cả ba cỡ: `svg:last-child` trúng cả biểu tượng đứng trước chữ, nên hai bên cùng hẹp | 12 và 12 thay vì 12 và 16                                                                                                                |
| cùng tệp, "who asks for more contrast gets an edge"                                                   | chọn nút theo `data-slot="button"`                                                                         | nút "Hủy" của hộp thoại không có mép; thấy trong ảnh trước, rồi mới thành test                                                           |
| `packages/ui/src/__tests__/gallery.test.ts`, "the gallery shows every component that draws something" | mã cũ                                                                                                      | thiếu 11 component                                                                                                                       |
| `packages/ui/src/__tests__/tokens.test.ts`, "… stays readable in a wrong field"                       | nền đỏ 60%                                                                                                 | chữ gợi ý và chữ đỏ dưới 4,5:1                                                                                                           |
| `packages/ui/gallery/site.spec.ts`, "nothing in the frame has a line…"                                | nét dưới của câu hỏi (`disclosure`) thành màu mực                                                          | ba câu hỏi, mỗi câu một nét 17,72:1                                                                                                      |
| `apps/web/e2e/forms.spec.ts`, "no field is ever blank"                                                | bỏ chữ gợi ý của ô nhiều dòng                                                                              | ô "Câu trả lời" của hộp Thêm câu hỏi                                                                                                     |
| `apps/dashboard/src/components/__tests__/choice-field.test.tsx`                                       | viết lại cho `select`; mã cũ                                                                               | không nạp được `select`                                                                                                                  |

## Screens

Đã nhìn từng ảnh. "Mọi cỡ" là 1280 và 390 px, 320 px, chữ 200%, tương phản cao, màu bắt buộc; mỗi trạng thái trong bảng xem ở 1280 và 390. Ở 320 px, chữ 200%, tương phản cao và màu bắt buộc chỉ xem lúc thường, một menu, hộp thêm người và danh sách vai trò; màu bắt buộc chỉ ở 1280.

| Page                                                            | Who opens it and why                     | States seen                                                                                                                                          | Sizes     | Measured                              |
| --------------------------------------------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------------------------------- |
| `apps/dashboard/src/routes/_authed/index.tsx`                   | chủ và nhân viên, để đi tới việc cần làm | thường, rê chuột, bàn phím                                                                                                                           | mọi cỡ    | `layout.spec.ts`, `access.spec.ts`    |
| `apps/dashboard/src/routes/_authed/faqs.tsx`                    | nhân viên, để viết và xếp câu hỏi        | thường, trống, rê chuột, menu mở bằng chuột và bàn phím; hộp thêm, sửa, ẩn, lịch sử; sai; người khác vừa sửa; hỏi trước khi bỏ chữ; thông báo đã lưu | mọi cỡ    | `faqs.spec.ts`, `layout.spec.ts`      |
| `apps/dashboard/src/routes/_authed/accounts.tsx`                | chủ shop, để thêm và khóa người          | thường, tên và email dài, menu, hộp thêm người, danh sách vai trò đang mở, hộp khóa                                                                  | mọi cỡ    | `accounts.spec.ts`, `layout.spec.ts`  |
| `apps/dashboard/src/routes/_authed/password.tsx`                | ai cũng tự đổi mật khẩu                  | trống, sai, sai và đang gõ                                                                                                                           | mọi cỡ    | `forms.spec.ts`                       |
| `apps/web/src/features/auth/components/login-page.tsx`          | chủ và nhân viên, để đăng nhập           | trống, đang gõ, sai                                                                                                                                  | mọi cỡ    | `forms.spec.ts`, `light-only.spec.ts` |
| `apps/web/src/routes/index.tsx`                                 | người mở trang đầu                       | thường                                                                                                                                               | 1280, 390 | `landing.spec.ts`                     |
| trang 404 của hai app, `packages/core/src/errors/error-page.ts` | người đi nhầm địa chỉ                    | thường                                                                                                                                               | 1280, 390 | test của `error-page`                 |
| `packages/ui/gallery`                                           | người dựng trang                         | mọi component, mọi trạng thái, chín lớp nổi, khung trang cho khách                                                                                   | 1280      | `gallery.spec.ts`, `site.spec.ts`     |

Ảnh ở `C:/Users/Foggo/AppData/Local/Temp/kl-nhin/khong-vien/` (thư mục tạm): `man/` từng màn, `mau/` trang mẫu, `tong-hop-1280.png` và `tong-hop-390.png` để xem nhanh.

## Lựa chọn khi dựng

- T1 đến T4 nằm trong một commit: token, component và màn hình đổi cùng lúc, tách ra thì từng commit đỏ test.
- `variant="outline"` gộp vào `secondary`; `native-select`, `separator`, `EntryPage`, `InputGroup variant="panel"` và các biến thể của `Item` hết nơi dùng nên bỏ.
- `Select` khóa cho tới khi trang sẵn sàng, vì không có JavaScript thì không mở được.
- Danh sách của ô tìm giữ một nét ở mục hiện tại: con trỏ bàn phím ở ô tìm phía trên, nét này nói Enter sẽ chọn mục nào. Chưa app nào dùng.
- Trang mẫu nền `canvas`; khung trang cho khách đứng trên nền trắng như ở `web`. Phép đo nét chạy trên khung đó nữa.

## Lệnh đã chạy

Trên cây cuối, 29/12/2026: `pnpm check`, `pnpm knip`, `pnpm test` đều thoát 0. Chromium: e2e 229 qua, trang mẫu 202 qua. WebKit chạy chung với Chromium thì hết giờ ở 8 test e2e và 4 test trang mẫu, lúc máy còn 1,6 GB RAM trống trên 31; chạy riêng một luồng thì qua hết, e2e 15 và trang mẫu 174 (28 bài chỉ dành cho Chromium).
