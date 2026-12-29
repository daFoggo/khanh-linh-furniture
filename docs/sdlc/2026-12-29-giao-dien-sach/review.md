# Review: Giao diện sạch

Status: closed 2026-12-29, ba trong ba lượt. Base: `471eb32`. Nhiều nhất ba lượt.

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

## Proof

Người kiểm mới, chưa thấy mã, dựng lại hai app và trang mẫu từ `36ed61b`, dùng Chromium với cơ sở dữ liệu tạm. Yêu cầu 1 đến 9 chạy trước lượt sửa; yêu cầu 10 hỏng hai lần và được thử lại trên `c220b8a`. Ảnh nằm ở `C:/Users/Foggo/AppData/Local/Temp/verify-giao-dien-sach/`.

| Yêu cầu                                    | Kết quả | Bằng chứng                                                                                                                                                                                                                                           |
| ------------------------------------------ | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Không khay, nền trắng                   | PASS    | `36ed61b`: không màn nào có khay hay thẻ, `frame.tsx` không còn; ảnh `overview-1280.png`, `faqs-1280.png`                                                                                                                                            |
| 2. Viền lúc nghỉ không quá 1 px            | PASS    | `36ed61b`: `pnpm --filter ui test:e2e`, Chromium, 98 passed; đo thêm trên app, không có viền nào quá 1 px                                                                                                                                            |
| 3. Nút                                     | PASS    | `36ed61b`: nút phụ trong suốt, viền 1 px, rê chuột là mực 5%; mỗi màn nhiều nhất một nút xanh; ảnh `gal-buttons.png`                                                                                                                                 |
| 4. Ô nhập                                  | PASS    | `36ed61b`: nền trắng, viền 1 px tương phản 3,29, góc 12 px, lề 14 px; nút con mắt rộng 40 px, 44 px trên màn chạm; ảnh `eye-hover-1280.png`                                                                                                          |
| 5. Hộp thoại, bảng trượt                   | PASS    | `36ed61b`: đệm 24 px, chỉ phần thân cuộn, hai nút chia 1:2 trên điện thoại; ảnh `dlg-add-390.png`, `short-320x400.png`                                                                                                                               |
| 6. Bảng và trạng thái                      | PASS    | `36ed61b`: ở 390 px trạng thái nằm dưới tên, email dài ngắt ở `@`; ảnh `accounts-390.png`                                                                                                                                                            |
| 7. Menu bên                                | PASS    | `36ed61b`: mục đang mở nền xám nhạt, tương phản chữ 16,12, mục khác 7,72; ảnh `menu-1280.png`                                                                                                                                                        |
| 8. Các trang còn lại                       | PASS    | `36ed61b`: đăng nhập, Tổng quan, 404, lỗi 400 và 500 cùng một vẻ; ảnh `error-390.png`, `static-500-390.png`                                                                                                                                          |
| 9. Lời báo lỗi                             | PASS    | `36ed61b`: chữ đỏ có biểu tượng trên nền đỏ rất nhạt, không viền; ảnh `gal-alert.png`                                                                                                                                                                |
| 10. Không mất gì đang có                   | PASS    | `c220b8a`: hai hộp Thêm ở 320 px chữ 200% có nút trọn vẹn, cả hai thứ tiếng; Tab và Escape đúng; màu bắt buộc còn mép; `playwright test access.spec`: 9 passed; ảnh `C:/Users/Foggo/AppData/Local/Temp/verify_r10_shots/en-faqs-320x568-200-end.png` |
| Safari (WebKit), các bộ e2e của `apps/web` | PASS    | `c220b8a`: job `check` trên CI xanh, gồm trang mẫu trên WebKit và e2e của `apps/web` trên Chromium; app thật trên Safari chưa thử                                                                                                                    |

## R1, trọn thay đổi

Snapshot: `9463af4`, tính từ `471eb32`. Counts: must=1 should=1 minor=0.

| Mức    | Phát hiện                                                                                                                      | Trạng thái                                                                                                    |
| ------ | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| Must   | `packages/ui/src/components/item.tsx`: hàng ở Tổng quan mất vòng focus khi chuột nằm trên nó. Người kiểm cũng gặp (yêu cầu 10) | fixed: màu nền khi rê chuột không còn đè lên vòng focus; test "a row in focus keeps its ring under the mouse" |
| Should | Không test nào đỏ khi trạng thái và vai trò biến mất trên điện thoại                                                           | fixed: test ở 390 px trong `faqs.spec.ts` và `accounts.spec.ts`, test ngắt email trong `gallery.spec.ts`      |

Thêm trong cùng lượt sửa, từ lần xem 68 ảnh: ô đang gõ có vòng mực 2 px, mà hộp thoại nào mở ra cũng tự chọn ô đầu, nên chủ dự án sẽ gặp lại viền đen dày. Đổi thành viền mực 1 px và quầng nhạt 3 px; ở chế độ tương phản cao quầng vẫn đậm.

### CI trên `36ed61b`

Hai test chữ 200% của trang mẫu đỏ ở WebKit: chỉ Chromium đặt được cỡ chữ. fixed: WebKit bỏ qua hai test đó. Trang mẫu đỏ nên e2e của `apps/web` chưa chạy trên CI ở lần này. Chạy WebKit ở máy thấy thêm hai chỗ yếu của test: đo trước khi trang vẽ xong (`openPage` giờ chờ `main`), và WebKit không vẽ lại khi bật tương phản cao giữa chừng (test mở lại trang).

### Soát giao diện, một agent mới với `better-interface`

Counts: must=1 should=4 minor=2. Không có viền đậm lúc nghỉ, không màn nào tràn ngang, tương phản chữ thấp nhất 6,4.

| Mức    | Phát hiện                                                                                                    | Trạng thái                                                                                                    |
| ------ | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| Must   | Lưu câu hỏi mà không có trả lời: lời khuyên xem danh sách không giúp được, hộp bỏ phần đang gõ nói ngược lại | deferred, có trước thay đổi này                                                                               |
| Should | Nút Back của trình duyệt bỏ phần đang gõ mà không hỏi                                                        | deferred, có trước thay đổi này                                                                               |
| Should | Hết phiên lúc lưu thì mất phần đang gõ                                                                       | deferred, có trước thay đổi này                                                                               |
| Should | Chữ 200% trên điện thoại: phần cuộn của hộp chỉ cao 64 px, lời báo lỗi nằm khuất                             | fixed: màn thấp hơn 24rem thì cả hộp cuộn; test "on a phone with large text a long dialog scrolls as a whole" |
| Should | Tên có dấu xếp sai thứ tự ở trang tài khoản                                                                  | deferred, có trước thay đổi này                                                                               |
| Minor  | Câu hỏi dài bị cắt trong ô một dòng                                                                          | deferred, đi cùng ba mục về phần đang gõ                                                                      |
| Minor  | "xoá" và "xóa" trong cùng một app                                                                            | fixed: một cách viết, `messages.test.ts` giữ                                                                  |

Ruling: năm mục deferred là hành vi của dashboard có từ trước, không phải vẻ ngoài mà spec này đổi (`git diff 471eb32 -- packages/auth packages/db apps/dashboard/src/components/work-dialog.tsx` không chạm phần lưu). Chúng làm mất chữ của người dùng nên là thay đổi kế tiếp, có spec riêng, trước khi làm tiếp chặng 3. Sai thì lỗi cũ ở lại thêm một PR; app chưa ai dùng thật.

## R2, hẹp

Snapshot: `fc58551`, tính từ `36ed61b`. Cả sáu điểm cũ đã sửa. Counts: must=1 should=1 minor=0. Người kiểm thử lại yêu cầu 10 và bước 4 trên `46a6c1e`: bước 4 PASS, vòng focus của hàng đã còn, yêu cầu 10 FAIL ở một chỗ khác. CI trên `46a6c1e` xanh, gồm WebKit.

| Mức               | Phát hiện                                                                                                                              | Trạng thái                                                                                          |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Must              | `dialog.tsx`: ở màn thấp, vuốt hay lăn chuột trên thân hộp không cuộn gì. Bản sửa của R1 gây ra; test của nó cuộn bằng mã nên vẫn xanh | fixed: thân hộp nhả cuộn cho cả hộp ở màn thấp; test lăn chuột thật                                 |
| Should            | Ô sai gần như không cho thấy focus, và `docs/ui.md` nói ngược với mã                                                                   | fixed: ô sai có một nét đỏ lúc nghỉ, hai nét khi focus; `docs/ui.md` nói đúng cách ô cho thấy focus |
| FAIL (yêu cầu 10) | 320 px, chữ 200%, tiếng Anh: nút gửi ở chân hộp bị cắt, hộp cuộn ngang 306 trên 256 px                                                 | fixed: hai nút tự xuống hai dòng khi một từ không vừa; cùng cách cho `ButtonGroup variant="footer"` |

## R3, hẹp

Snapshot: `1aabcd5`, tính từ `46a6c1e`. Ba điểm đã sửa đúng, không có lỗi mới. Counts: must=0 should=0 minor=0. Kết luận: ship. Người soát nêu ngoài phạm vi: `combobox.tsx` khi sai chỉ cho thấy focus bằng quầng nhạt; chưa màn nào dùng nó, nên sửa khi nó được dùng lần đầu.

## Broken once

| Test                                                                                                                                | Thấy đỏ trên                                                   | Đỏ vì                                                                                                                           |
| ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `packages/ui/gallery/gallery.spec.ts`, "no resting edge is heavier than a field", trang và ba lớp nổi có nút phụ                    | mã trước thay đổi này, `358c265`                               | chỉ nút `outline`: `button Xem chi tiết: 2px, 17.72`, `dialog-close Hủy: 2px, 16.12`, `alert-dialog-cancel Gõ tiếp: 2px, 16.84` |
| `packages/ui/gallery/gallery.spec.ts`, "the kinds of field share their corner, their margin and their lines"                        | `textarea` về `rounded-lg`                                     | góc 8 px thay vì 12 px                                                                                                          |
| `packages/ui/gallery/gallery.spec.ts`, "a button in a field darkens its icon and paints nothing behind it"                          | bỏ `hover:bg-transparent` ở `InputGroupButton`                 | rê chuột thì có mảng mực 5%                                                                                                     |
| `packages/ui/gallery/gallery.spec.ts`, "only the body of a long dialog/sheet scrolls", bốn test                                     | bỏ `overflow-y-auto min-h-16` khỏi `DialogBody` và `SheetBody` | chân hộp ra ngoài màn; bảng trượt tràn 345 px                                                                                   |
| `packages/ui/gallery/gallery.spec.ts`, "a layer has a button to close it when the app names it"                                     | `closeLabel ?? "Close"`                                        | hộp không có tên vẫn có nút đóng                                                                                                |
| `apps/web/e2e/static-error.spec.ts`, "the page stands in the middle of a small phone"                                               | trang của `main`, đo bằng cùng phép đo trên HTML thật          | tiêu đề cao 24 px, hai liên kết cao 21 px và nằm sát góc trái                                                                   |
| `packages/ui/gallery/gallery.spec.ts`, "with forced colors a layer has an edge"                                                     | mã trước khi sửa                                               | bảng trượt không có mép nào, các lớp khác vẫn có                                                                                |
| `packages/ui/gallery/gallery.spec.ts`, "with forced colors a field with a button is ringed as one"                                  | mã trước khi sửa                                               | vòng vuông chỉ quanh phần chữ của ô                                                                                             |
| `packages/ui/gallery/gallery.spec.ts`, "a field in focus has a thin ink edge and a soft ring", ba test                              | component trước lượt sửa                                       | vòng tương phản 17,7 thay vì dưới 2                                                                                             |
| `packages/ui/gallery/gallery.spec.ts`, "a row in focus keeps its ring under the mouse"                                              | component trước lượt sửa                                       | `box-shadow` chỉ còn hai dải xám                                                                                                |
| `packages/ui/gallery/gallery.spec.ts`, "on a phone with large text a long dialog scrolls as a whole"                                | component trước lượt sửa                                       | thân hộp còn 2966 px phải cuộn riêng                                                                                            |
| `packages/ui/gallery/gallery.spec.ts`, "a long email breaks only before a dot or the @"                                             | bỏ `<wbr />` khỏi `EmailText`                                  | một phần của email nằm trên hai dòng                                                                                            |
| `apps/web/e2e/faqs.spec.ts`, "on a phone the status stands under the question"                                                      | dòng ghi chú dưới câu hỏi bị ẩn                                | "Hidden" không hiện ở 390 px                                                                                                    |
| `apps/web/e2e/accounts.spec.ts`, "on a phone the role and the lock stand under the name"                                            | dòng ghi chú dưới tên bị ẩn                                    | "Staff" không hiện ở 390 px                                                                                                     |
| `tooling/__tests__/messages.test.ts`, "the texts put the tone mark in one place"                                                    | `packages/core/messages/vi.json` viết lại "xoá"                | câu 404 bị nêu tên                                                                                                              |
| `packages/ui/gallery/gallery.spec.ts`, "on a phone with large text a long dialog scrolls as a whole", phần lăn chuột                | component của `46a6c1e`                                        | `scrollTop` đứng ở 0                                                                                                            |
| `packages/ui/gallery/gallery.spec.ts`, "a wrong field in focus has a line more than at rest", ba test                               | component của `46a6c1e`                                        | 5 nét cả lúc nghỉ lẫn lúc focus                                                                                                 |
| `packages/ui/gallery/gallery.spec.ts`, "two buttons at the foot of a dialog share a line, or stand on two when a word does not fit" | component của `46a6c1e`                                        | hộp tràn ngang 118 px                                                                                                           |
| `apps/web/e2e/layout.spec.ts`, "large text fits 320 px", bước mở hộp                                                                | `ButtonGroup` của `46a6c1e`                                    | `a dialog: 306`                                                                                                                 |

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
