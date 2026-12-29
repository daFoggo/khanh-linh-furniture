# Review: Không viền, không bóng

Status: closed. Base: `5121eb6`. Hai lượt trên ba.

Look chosen: B, one of three versions built apart on the same seven screens; taken from C: the neutral grey, a hint in every field and the way corners group.

## Proof

Người kiểm mới, chưa thấy mã, dựng `web`, dashboard và trang mẫu từ mã của `53b0914` (lúc đó là `b373707`, trước khi rebase lên `5121eb6`; bảy commit giống hệt nhau), dùng Chromium với cơ sở dữ liệu tạm. Ảnh ở `C:/Users/Foggo/AppData/Local/Temp/claude/e1a62fe30632a994/a3ad9586-a9f2-4f27-b789-0690fb294a27/scratchpad/shots/` (thư mục tạm).

| Yêu cầu                 | Kết quả             | Bằng chứng, trên `53b0914`                                                                                                                                                                                                                                                                                  |
| ----------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1. Không viền lúc nghỉ | PASS                | tự quét viền, outline, ring và hộp mỏng ở mở đầu, đăng nhập, 404, Tổng quan, Câu hỏi, Tài khoản, Mật khẩu: không có gì; lớp nổi và trang mẫu chỉ có ngoại lệ được phép; ảnh `s1.png`, `s2.png`                                                                                                              |
| S2. Không bóng          | PASS                | đọc `box-shadow`: hộp thoại, chú thích và trang lỗi tĩnh không có; menu, ô chọn, ô tìm `0 4px 6px -1px`; bảng trượt, thông báo nổi `0 10px 15px -3px`                                                                                                                                                       |
| S3. Nền tách nhóm       | PASS                | thẻ trắng trên xám nhạt, tên trang trên nền; lớp phủ `oklab(0 0 0 / 0.1)` và `blur(4px)`; ảnh `390-sheet.png`                                                                                                                                                                                               |
| S4. Ô nhập              | PASS                | đo sáu trạng thái: nghỉ mực 7%, rê 14% (nay 11%), gõ trắng và nét 2 px, sai đỏ 8%, khóa 3,5%; ô không xê dịch; điền sẵn giữ xám, ảnh `autofill.png`                                                                                                                                                         |
| S5. Ô không trống trơn  | PASS                | mọi ô của mọi form có gợi ý hay giá trị; bỏ `placeholder` ở ba loại ô thì kiểm kiểu báo `Property 'placeholder' is missing`                                                                                                                                                                                 |
| S6. Hai điểm khác       | PASS                | chip mực và dấu tích, mục menu nền và nét 2 px, mục chọn đậm và dấu tích, nút nhấn góc 8; bảng có trong `docs/ui.md`. R1 thấy thêm hai chỗ sót, xem dưới                                                                                                                                                    |
| S7. Hình khối           | PASS ở lần kiểm hai | trên `423ac1e`: thẻ 24 px (điện thoại 16), hộp 32, menu 16, ô và hàng 12, nút tròn và về 8 px khi nhấn, ảnh `rerun/shots/gal-normal.png`. Lần đầu FAIL: nhóm liền nhau: khe 0, góc 24, hai nút dính một; ảnh `joined.png`. Các góc khác đúng. Sửa: bỏ dạng `joined`, không nơi nào dùng                     |
| S8. Nút                 | PASS                | đo đệm 16/24/32, bên có biểu tượng 12/16/24; "Hủy" có mảng xám; ở 390 px hai nút một dòng, cao 48. Một mẫu ở `states.tsx` thiếu `data-icon`, đã sửa                                                                                                                                                         |
| S9. Bảng                | PASS ở lần kiểm hai | trên `423ac1e`: không nét nào ở 1280 tới 320 px, hàng có nền bo 12 px khi rê và khi focus, ảnh `rerun/shots/normal-row-hover.png`. Lần đầu FAIL: Tab tới "Việc với …": nền của hàng vẫn trong suốt; ảnh `row-kb-faqs.png`. Chuột, menu mở, thẳng cột, 390 px đúng. Sửa: hàng sáng khi nút trong nó có focus |
| S10. Màu bắt buộc       | PASS ở lần kiểm hai | trên `423ac1e`: thẻ, ô, nút, chip, lớp nổi có mép 1 px ở cả hai chế độ, ảnh `rerun/shots/forced-1280-acc-add.png`. Lần đầu FAIL: đường dẫn thanh bên, nút tài khoản, hàng Tổng quan, mục menu, mục vai trò không có viền; ảnh `s3.png`. Lớp nổi, thẻ, ô, nút có mép. Xem ruling                             |
| S11. Không mất gì       | PASS                | vòng focus 2 px từ 5,9:1; 320 px và chữ 200% không tràn; vùng bấm ở 390 từ 40 px; trang mở đầu 172,1 KB gzip; hộp gõ dở có hỏi. Tương phản chữ chỉ qua `tokens.test.ts`                                                                                                                                     |
| T1 đến T4 của kế hoạch  | PASS                | chạy test của trang mẫu (`packages/ui/gallery`) và `tokens.test.ts`: 81 passed; mở mọi màn, không ô nào trống                                                                                                                                                                                               |
| T5, tài liệu            | NOT RUN             | không có hành vi để chạy                                                                                                                                                                                                                                                                                    |
| WebKit, điền sẵn thật   | NOT RUN             | người kiểm chỉ dùng Chromium và trạng thái điền sẵn giả lập                                                                                                                                                                                                                                                 |

Không có lỗi console ngoài các 404 cố ý.

## R1, trọn thay đổi

Snapshot: `b373707`, sau rebase là `53b0914`. Counts: must=1 should=1 minor=2. Người soát chỉ đọc mã, không chạy test, không mở trình duyệt.

| Mức    | Phát hiện                                                                    | Trạng thái                                                                                             |
| ------ | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Must   | `globals.css`: ở màu bắt buộc, thông báo nổi đang focus trông như lúc thường | fixed: đang focus thì nhường mép cho nét 2 px; test "with forced colors the focus shows on a toast, …" |
| Should | `pagination.tsx`, `toggle.tsx`: trang đang mở và nút đang bật chỉ khác màu   | fixed: số trang đậm, nút bật góc 8; cả hai vào test "each state … differs from rest in two ways"       |
| Minor  | `globals.css`: ô sai mà trình duyệt điền sẵn thì xám, không đỏ               | fixed: test "a field that the browser filled in keeps its color: wrong"                                |
| Minor  | `docs/forms.md`: còn ghi `ChoiceField` giữ chữ nhập trước khi trang sẵn sàng | fixed: bỏ `ChoiceField` khỏi câu đó                                                                    |

Người soát nêu là chưa kiểm: Escape trong danh sách vai trò. Hành vi vốn đúng, nay có test trong `accounts.spec.ts`.

### Soát giao diện, một agent mới với `better-interface`

Counts: must=1 should=9 minor=5. Không thấy viền lạc, bóng tự vẽ hay vạch ở hàng nào.

| Mức    | Phát hiện                                                     | Trạng thái                                                                   |
| ------ | ------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Must   | Đầu trang cho khách: trang đang mở nhạt hơn đường dẫn đang rê | fixed: nền mực, chữ đậm, các đường dẫn bên cạnh đứng yên; `site.spec.ts`     |
| Should | Nút đang gửi nhạt đi như nút khóa                             | fixed: giữ màu, không trả lời chuột; `gallery.spec.ts`                       |
| Should | Hàng Câu hỏi, Tài khoản sáng lên mà bấm không có gì           | fixed: bấm hàng mở "Sửa" (`TableRowButton`); hàng không có việc thì đứng yên |
| Should | Lời báo trong hộp thoại là hộp xám trong hộp                  | fixed: không nền, không đệm, không viền; `faqs.spec.ts`                      |
| Should | Dòng giúp của "Câu trả lời" rối, chỉ tới "Cài đặt" chưa có    | fixed: danh sách hai cột, bỏ "Cài đặt"; `faq-errors.test.tsx`                |
| Should | Điện thoại: tiêu đề cột đứng một mình                         | fixed: chỉ còn cho trình đọc màn hình; `layout.spec.ts`                      |
| Should | Vòng quay 16 px là một vết đen                                | fixed: nút dùng vòng vạch, hình đổi dạng từ 40 px; xem bằng mắt              |
| Should | Lịch sử: "Xem" không giống nút, mép phải lệch                 | fixed: nút `secondary`; xem bằng mắt                                         |
| Should | Ô tìm: hai nét xanh cùng lúc                                  | fixed: chỉ mục mà Enter sẽ chọn có nét; `gallery.spec.ts`                    |
| Should | Trang mẫu: khối cho khách nằm trên nền xám                    | fixed: đặt trên nền trắng; xem bằng mắt                                      |
| Minor  | `--field-hover` 14% quá nặng                                  | fixed: 11%; không có test cho con số                                         |
| Minor  | Điện thoại: biểu tượng menu lệch với tên trang                | fixed: `layout.spec.ts`                                                      |
| Minor  | Menu tài khoản lặp tên và email                               | fixed: chỉ hiện khi thanh bên gập; `layout.spec.ts`                          |
| Minor  | Trang lỗi tĩnh: tên trang đậm hơn 404 của app                 | fixed: 600, giữ phông hệ thống; không có test cho độ đậm                     |
| Minor  | Giờ trong Lịch sử: "11:47 29 thg 12, 2026"                    | fixed: "11:47 29/12/2026"; `format-time.test.ts`                             |

Tự thấy trong lượt sửa, đều có test đỏ trước:

- Nút `secondary` trên nền mực là chữ mực trên mực: `surface-inverse` nay đổi cả mảng xám sang trắng trong suốt.
- Lời báo trong hộp thoại hết đệm nhưng còn viền trong suốt, nên ở màu bắt buộc có nét chạm vào chữ: bỏ viền đó.

Ruling: S10, đường dẫn trong menu, hàng và mục menu không có viền ở màu bắt buộc — chữ của chúng và màu Highlight khi focus đã nói, và viền quanh từng dòng là thứ chủ dự án bỏ; yêu cầu 10 đã viết lại — sai thì thêm `border border-transparent` vào ba component.
Ruling: nút con mắt không có mép riêng ở tương phản cao — ô bao quanh nó đã có (`[data-slot="input-group"]` trong `globals.css`) — sai thì bỏ một `:not()`.
Ruling: chỉ thông báo nổi nhường mép khi focus — thử cho mọi lớp thì hộp thoại, bảng trượt và menu đang focus mất mép, test đỏ — sai thì sửa một dòng.
Ruling: nút của tên phủ cả hàng nên không bôi đen được email bằng chuột trong bảng — đổi lại cả hàng bấm được; hộp "Sửa" không ghi email, nên không còn chỗ nào bôi đen được — sai thì đưa `TableNote` lên trên nút.
Ruling: trên nền mực, `--field` và `--secondary` là trắng 14%, `--field-hover` trắng 22% — chữ trắng đọc được và nút trả lời chuột, `gallery.spec.ts` — sai thì đổi ba dòng.
Ruling: mỗi đường dẫn ở đầu trang có một bản chữ đậm không nhìn thấy — giữ chỗ để hàng không xê dịch, `site.spec.ts` — sai thì bỏ `after:`.

## R2, phần sửa

Snapshot: `6abb4a9` (cùng mã với `423ac1e`). Verdict: ship. Counts: must=0 should=0 minor=0. Cả năm nhóm phát hiện được ghi là đã xử lý; người soát chỉ đọc mã. Người kiểm chạy lại S7, S9, S10 bằng Chromium: đều PASS. CI của `423ac1e` xanh, gồm trọn e2e và trang mẫu, cả WebKit.

Ruling: nút tài khoản ở chân thanh bên là một mục của menu, không phải nút tròn — nó góc 16 px và không có mép ở màu bắt buộc như các mục khác, ảnh `rerun/shots/forced-row-focus.png` — sai thì thêm một dòng viền trong suốt.
Ruling: chú thích nổi không có mép ở tương phản cao — nền mực của nó đã tách khỏi trang, và yêu cầu 10 không nêu nó — sai thì thêm nó vào danh sách trong `globals.css`.

## Broken once

Vẻ cũ, trước khi đổi component nào (`playwright test --project chromium -g "at rest|only what floats"`): 8 đỏ, 9 xanh. Các bài khác được làm hỏng từng chỗ trên vẻ mới rồi trả lại.

| Test                                                                                                       | Làm hỏng                                                                                                   | Đỏ thế nào                                                                                                                               |
| ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/ui/gallery/gallery.spec.ts`, "nothing at rest has a visible line"                                | mã cũ                                                                                                      | trang mẫu 199 cạnh (nút 64, ô 20, nhóm ô 16, ô nhiều dòng 12, ô chọn 12, …), hộp ngắn, hộp dài 8, hộp xác nhận 4, vạch trong trình đơn 1 |
| cùng tệp, "only what floats has a shadow"                                                                  | mã cũ; trên vẻ mới: thêm `shadow-lg` vào hộp thoại                                                         | mã cũ: ba hộp thoại có bóng; vẻ mới: hai hộp thoại đỏ                                                                                    |
| cùng tệp, "a field says with its fill and one line…"                                                       | bỏ nét 2 px của ô                                                                                          | nhóm ô đỏ; ô đơn còn nét của trình duyệt, cũng 2 px trong mép                                                                            |
| cùng tệp, "a field that the browser filled in keeps its color"                                             | bỏ màu viền khi điền sẵn                                                                                   | lệch 16 nấc màu ở mép ô                                                                                                                  |
| cùng tệp, "each state … differs from rest in two ways"                                                     | bỏ dấu tích của chip                                                                                       | chip đang chọn chỉ còn khác màu                                                                                                          |
| cùng tệp, "a row answers with a round shape and never with a line"                                         | bỏ góc bo của hàng; thêm vạch 3 px bên trái khi menu mở                                                    | `0px`; bóng lõm của vạch. Lần đầu vạch này lọt lưới, nên bài đo thêm bóng                                                                |
| cùng tệp, "an item of a menu shows…"                                                                       | bỏ nét của bàn phím                                                                                        | mục đang focus chỉ khác một điểm                                                                                                         |
| cùng tệp, "the keyboard draws a line in a list"                                                            | bỏ nét của bàn phím ở ô chọn; ở ô tìm thì mã đang dựng đỏ thật, vì `outline-none` thắng nét                | `none`                                                                                                                                   |
| cùng tệp, "a dialog and a sheet hardly dim the page"                                                       | lớp phủ 40%                                                                                                | 0,4 thay vì 0,1                                                                                                                          |
| cùng tệp, "a … button keeps … px beside its text"                                                          | mã đang dựng đỏ thật ở cả ba cỡ: `svg:last-child` trúng cả biểu tượng đứng trước chữ, nên hai bên cùng hẹp | 12 và 12 thay vì 12 và 16                                                                                                                |
| cùng tệp, "who asks for more contrast gets an edge"                                                        | chọn nút theo `data-slot="button"`                                                                         | nút "Hủy" của hộp thoại không có mép; thấy trong ảnh trước, rồi mới thành test                                                           |
| `packages/ui/src/__tests__/gallery.test.ts`, "the gallery shows every component that draws something"      | mã cũ                                                                                                      | thiếu 11 component                                                                                                                       |
| `packages/ui/src/__tests__/tokens.test.ts`, "… stays readable in a wrong field"                            | nền đỏ 60%                                                                                                 | chữ gợi ý và chữ đỏ dưới 4,5:1                                                                                                           |
| `packages/ui/gallery/site.spec.ts`, "nothing in the frame has a line…"                                     | nét dưới của câu hỏi (`disclosure`) thành màu mực                                                          | ba câu hỏi, mỗi câu một nét 17,72:1                                                                                                      |
| `apps/web/e2e/forms.spec.ts`, "no field is ever blank"                                                     | bỏ chữ gợi ý của ô nhiều dòng                                                                              | ô "Câu trả lời" của hộp Thêm câu hỏi                                                                                                     |
| `apps/dashboard/src/components/__tests__/choice-field.test.tsx`                                            | viết lại cho `select`; mã cũ                                                                               | không nạp được `select`                                                                                                                  |
| `packages/ui/gallery/gallery.spec.ts`, "with forced colors the focus shows on a toast, …"                  | mã của `53b0914`; rồi cho mọi lớp nhường mép                                                               | thông báo 1 px thay vì 2; hộp thoại đang focus mất mép                                                                                   |
| cùng tệp, "… keeps its color: wrong"                                                                       | mã của `53b0914`                                                                                           | ô sai điền sẵn không đỏ                                                                                                                  |
| cùng tệp, "each state … differs from rest in two ways", thêm hai mẫu                                       | mã của `53b0914`                                                                                           | số trang không đậm; nút bật không đổi góc                                                                                                |
| cùng tệp, "a button that sends keeps its color …"                                                          | mã của `53b0914`                                                                                           | nút đổi màu                                                                                                                              |
| cùng tệp, "a row answers with a round shape …" và "a row that does nothing …"                              | mã của `53b0914`                                                                                           | hàng không có nền khi focus; hàng không có việc vẫn sáng                                                                                 |
| cùng tệp, "in a list with a search field …"                                                                | mã của `53b0914`                                                                                           | ô tìm còn nét                                                                                                                            |
| cùng tệp, "on ink the second button can be read, …"                                                        | chưa sửa `surface-inverse`                                                                                 | chữ mực trên nền mực                                                                                                                     |
| `packages/ui/gallery/site.spec.ts`, "the open page is ink and bold …"                                      | chưa có bản chữ đậm giữ chỗ                                                                                | đường dẫn bên cạnh xê dịch ở 4 chỗ                                                                                                       |
| `apps/web/e2e/faqs.spec.ts`, "a row opens its question …"; lời báo trong "a save on an old version …"      | mã của `53b0914`; rồi để lại viền của lời báo                                                              | không có nút ở tên; nền lời báo 7%; viền `1px` thay vì `0px`                                                                             |
| `apps/web/e2e/accounts.spec.ts`, "a row opens its person …"                                                | mã của `53b0914`                                                                                           | không có nút ở tên                                                                                                                       |
| cùng tệp, "Escape closes the open list of roles …"                                                         | không có lỗi để làm hỏng                                                                                   | chưa từng đỏ: hành vi vốn đúng, trước đây thiếu test                                                                                     |
| `apps/web/e2e/layout.spec.ts`, "the menu icon, the title and the card …" và "the account menu repeats …"   | mã của `53b0914`                                                                                           | hàng tiêu đề cao 40 px; biểu tượng lệch 7,33 px; tên hiện hai lần                                                                        |
| `apps/dashboard/src/lib/__tests__/format-time.test.ts`                                                     | `format-time.ts` của `53b0914`                                                                             | "00:05 30 thg 12, 2026" thay vì "00:05 30/12/2026"                                                                                       |
| `apps/dashboard/src/features/faqs/__tests__/faq-errors.test.tsx`, "the answer field ties its marks hint …" | bỏ mã của dòng giúp khỏi `aria-describedby` trong `fields.tsx`                                             | thuộc tính trống                                                                                                                         |

## Screens

Trước R1 đã nhìn từng ảnh. Sau lượt sửa chụp lại tất cả, và nhìn lại: hai ảnh tổng hợp (16 màn ở 1280, 21 ở 390 và 320), tám ảnh ở màu bắt buộc, tương phản cao, chữ 200%, thanh bên gập và bàn phím, và ba khối Nút, Trạng thái, Khung trang của trang mẫu. "Mọi cỡ" là 1280 và 390 px, 320 px, chữ 200%, tương phản cao, màu bắt buộc; mỗi trạng thái trong bảng xem ở 1280 và 390. Ở 320 px, chữ 200%, tương phản cao và màu bắt buộc chỉ xem lúc thường, một menu, hộp thêm người và danh sách vai trò; màu bắt buộc chỉ ở 1280.

| Page                                                            | Who opens it and why                     | States seen                                                                                                                                                                       | Sizes     | Measured                              |
| --------------------------------------------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------------------------------- |
| `apps/dashboard/src/routes/_authed/index.tsx`                   | chủ và nhân viên, để đi tới việc cần làm | thường, rê chuột, bàn phím, menu tài khoản, thanh bên gập                                                                                                                         | mọi cỡ    | `layout.spec.ts`, `access.spec.ts`    |
| `apps/dashboard/src/routes/_authed/faqs.tsx`                    | nhân viên, để viết và xếp câu hỏi        | thường, trống, rê chuột, menu mở bằng chuột và bàn phím; hộp thêm, sửa, ẩn, lịch sử; sai; đang lưu; người khác vừa sửa, cả ở màu bắt buộc; hỏi trước khi bỏ chữ; thông báo đã lưu | mọi cỡ    | `faqs.spec.ts`, `layout.spec.ts`      |
| `apps/dashboard/src/routes/_authed/accounts.tsx`                | chủ shop, để thêm và khóa người          | thường, tên và email dài, menu, hộp thêm người, danh sách vai trò đang mở, hộp khóa                                                                                               | mọi cỡ    | `accounts.spec.ts`, `layout.spec.ts`  |
| `apps/dashboard/src/routes/_authed/password.tsx`                | ai cũng tự đổi mật khẩu                  | trống, sai, sai và đang gõ                                                                                                                                                        | mọi cỡ    | `forms.spec.ts`                       |
| `apps/web/src/features/auth/components/login-page.tsx`          | chủ và nhân viên, để đăng nhập           | trống, đang gõ, sai                                                                                                                                                               | mọi cỡ    | `forms.spec.ts`, `light-only.spec.ts` |
| `apps/web/src/routes/index.tsx`                                 | người mở trang đầu                       | thường                                                                                                                                                                            | 1280, 390 | `landing.spec.ts`                     |
| trang 404 của hai app, `packages/core/src/errors/error-page.ts` | người đi nhầm địa chỉ                    | thường                                                                                                                                                                            | 1280, 390 | test của `error-page`                 |
| `packages/ui/gallery`                                           | người dựng trang                         | mọi component, mọi trạng thái, chín lớp nổi, khung trang cho khách                                                                                                                | 1280      | `gallery.spec.ts`, `site.spec.ts`     |

Ảnh ở `C:/Users/Foggo/AppData/Local/Temp/kl-nhin/khong-vien/` (thư mục tạm): `man/` từng màn, `mau/` trang mẫu, `tong-hop-1280.png` và `tong-hop-390.png` để xem nhanh.

## Lựa chọn khi dựng

- T1 đến T4 nằm trong một commit: token, component và màn hình đổi cùng lúc, tách ra thì từng commit đỏ test.
- `variant="outline"` gộp vào `secondary`; `native-select`, `separator`, `EntryPage`, `InputGroup variant="panel"` và các biến thể của `Item` hết nơi dùng nên bỏ.
- `Select` khóa cho tới khi trang sẵn sàng, vì không có JavaScript thì không mở được.
- Danh sách của ô tìm chỉ có một nét, ở mục mà Enter sẽ chọn; ô tìm phía trên giữ nền xám và không có nét. Chưa app nào dùng.
- Trang mẫu nền `canvas`; lựa chọn, món và khung trang cho khách đứng trên nền trắng như ở `web`. Phép đo nét chạy trên khung đó nữa.

## Lệnh đã chạy

Sau lượt sửa của R1, 29/12/2026, trên mã của commit này:

| Lệnh                                                                                                 | Kết quả                                                                       |
| ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `pnpm check`, `pnpm knip`, `pnpm test`                                                               | đều thoát 0                                                                   |
| `packages/ui`: `playwright test --project chromium`                                                  | 208 passed                                                                    |
| `apps/web`: `pnpm run test:e2e --project chromium accounts faqs layout access forms static-error`    | 74 passed                                                                     |
| `packages/ui`: `playwright test --project webkit`                                                    | 178 passed, 30 skipped (chỉ dành cho Chromium); trước khi bỏ viền của lời báo |
| `apps/web`: `pnpm run test:e2e --project webkit` (chỉ có `unsaved.spec.ts` và `leave-early.spec.ts`) | 25 passed; trước khi bỏ viền của lời báo                                      |

`pnpm knip` chạy cùng lúc với `pnpm test` thì đỏ một lần, vì test của lint ghi tệp thử tạm vào cây; chạy riêng thì xanh. Các tệp e2e khác ở Chromium chưa chạy lại sau lượt sửa: chờ CI.

Trước R1: `pnpm check`, `pnpm knip`, `pnpm test` thoát 0; Chromium e2e 229 qua, trang mẫu 202 qua; WebKit e2e 15 và trang mẫu 174 qua khi chạy riêng một luồng.
