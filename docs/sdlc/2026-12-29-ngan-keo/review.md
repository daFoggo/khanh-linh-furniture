# Review: form mở trong ngăn kéo

Status: closed. Base: `6f33404`, sau R1 rebase lên `c014d9d` (`theo-kit-2`, PR 19); `0259589` thành `5957426`.

Look chosen: existing pattern, the kit's drawer (`8358acb`), in the look without borders.

## Broken once

| Test                                        | Taken out or put in                                                                                                                                                                                                             | What turned red                                                                                                                                                                                          |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/ui/gallery/drawer.spec.ts`        | bỏ `cancel()` của mẫu; đổi ngăn bên trái sang phải; bo cả bốn góc                                                                                                                                                               | 6 trong 7 test Chromium: giữ ngăn, ngăn bên trái, bốn cỡ góc. Test vuốt để đóng thì xanh, đúng như phải thế                                                                                              |
| `packages/ui/gallery/gallery.spec.ts`       | bỏ cuộn của phần giữa ngăn kéo; bỏ cuộn cả ngăn ở màn thấp                                                                                                                                                                      | 2 test: chỉ phần giữa của ngăn dài cuộn (564 px không tới được), chữ 200% thì cả ngăn cuộn                                                                                                               |
| `apps/web/e2e/drawer.spec.ts`               | `useIsMobile` bằng effect như cũ; `ConfirmDialog` không giữ khi đang gửi; `WorkDrawer` không giữ; ô chữ luôn nhận focus; chân ngăn không tính bàn phím; phần giữa không cuộn; bỏ phần đóng khi ít chuyển động; menu ra bên phải | 12 test, mỗi lỗi ít nhất một test của nó                                                                                                                                                                 |
| `apps/web/e2e/drawer.spec.ts`               | bỏ `starting:`; `defaultOpen` thay cho `open`; hộp hỏi ở một phần ba trên; ngăn không cuộn ở màn thấp; đảo thứ tự hai nút                                                                                                       | 8 test: trượt vào (2), hộp hỏi ở giữa (2), Tab (2), Back trên Android, chữ lớn ở 320×256                                                                                                                 |
| `apps/web/e2e/drawer.spec.ts`               | `key` theo cỡ màn; bỏ `DrawerPrimitive.Content`; luôn giữ ngăn                                                                                                                                                                  | xoay màn (mất focus), chuột chọn chữ (ngăn chạy theo), vuốt để đóng. Lượt đầu hai test xoay và chuột vẫn xanh vì chỉ thử ô đầu tiên và chữ trong ô: đã đổi sang ô thứ hai và chữ của tiêu đề, rồi mới đỏ |
| `apps/web/e2e/accounts.spec.ts`             | bỏ `relative` của email                                                                                                                                                                                                         | chuột không chọn được email                                                                                                                                                                              |
| `tooling/__tests__/lint-boundaries.test.ts` | bỏ luật cấm `dialog` và `sheet`                                                                                                                                                                                                 | 1 test. Thử thêm: một import thật trong dashboard bị `vp check` từ chối                                                                                                                                  |
| `packages/ui/gallery/gallery.spec.ts`       | bỏ khoảng trên hai nút của ngăn                                                                                                                                                                                                 | chữ đang cuộn chạm vào nút: cần từ 8 px                                                                                                                                                                  |
| `apps/web/e2e/drawer.spec.ts`               | R1, mã cũ `5957426`                                                                                                                                                                                                             | 9 test: bấm lúc ngăn trượt đi (form, form mới, tài khoản), focus ra `body` sau khi bấm ngoài hộp hỏi (2), nút "Xem" nhảy dòng ở 320 px, hết phiên có bàn phím, tiêu đề cuộn mất ở 844×390 và 640×360     |
| `apps/web/e2e/drawer.spec.ts`               | bỏ chiều cao tối thiểu của phần giữa                                                                                                                                                                                            | "the keyboard leaves room for a field": còn 59 và 63 px, cần từ 90                                                                                                                                       |
| `apps/web/e2e/accounts.spec.ts`             | R1, mã cũ `5957426`                                                                                                                                                                                                             | chạm vào email ở 390 px không mở gì                                                                                                                                                                      |

Hai trường hợp "the history" và "a question" của test bấm lúc đang đóng xanh cả trên mã cũ: chúng mở một loại cửa sổ khác nên không dùng lại cái đang đóng. Giữ để canh.

## Findings

**R1**, trên `0259589`. Người soát: must=1 should=0 minor=1. Kiểm giao diện: should=2 minor=2. Thêm hai điểm của agent chính. Sửa trong một lượt, test đỏ trước:

| #   | Điểm                                                              | Sửa                                                                                                                    |
| --- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 1   | Must. Cú bấm lúc ngăn đang trượt đi bị nuốt, 18 trên 18           | `useWork`: mỗi lần mở là một cửa sổ mới, trang nào dùng cũng được. Focus vào cửa sổ mới, đóng thì về đúng nút đã mở nó |
| 2   | Should. Hết phiên, bàn phím đang mở: chỉ còn 16 px để gõ          | lời báo nằm trong phần cuộn (`WorkDrawerBody`) và tự hiện ra trong tầm nhìn                                            |
| 3   | Minor. 844×390 và 640×360: tiêu đề và nút cuộn mất                | ngưỡng 20rem. Phần giữa cao ít nhất 96 px; bàn phím lấy hết chỗ thì cả ngăn cuộn thêm                                  |
| 4   | Minor. "Xem" thành "Thu gọn" thì nhảy xuống dòng ở 320 px         | `ItemContent` `basis-40`                                                                                               |
| 5   | Minor. Test bàn phím đo "Câu hỏi" trong khi đang gõ "Câu trả lời" | đo ô đang có focus, mép trên và mép dưới                                                                               |
| 6   | Chạm vào email trên điện thoại không mở người đó                  | email chỉ nằm trên nút của hàng khi con trỏ chính là chuột                                                             |
| 7   | Bấm ngoài hộp hỏi thì focus ra `body`                             | lớp phủ của `AlertDialog` không nhận focus (`preventDefault` ở `mousedown`)                                            |

Ruling: máy tính có cả chuột và màn cảm ứng thì chạm vào email vẫn không mở — con trỏ chính là chuột, CSS không biết ngón tay nào đang chạm; tên và phần còn lại của hàng vẫn mở — sai thì bắt `pointerType` ở hàng.
Ruling: mở cửa sổ mới lúc cái cũ đang trượt đi thì cái cũ mất ngay — người dùng đã đòi cái khác — sai thì giữ hai cửa sổ cùng lúc.
Ruling: khi điện thoại nằm ngang và bàn phím mở, hai nút nằm một phần dưới bàn phím — ô đang gõ được ưu tiên, cuộn thì tới nút — sai thì hạ 96 px.

**R2, scoped**, trên `f09c9c0`: must=0 should=0 minor=0. Người soát tự bấm 16 lần trong lúc ngăn trượt đi, cả 16 mở đúng người; đo chỗ còn lại khi có bàn phím ở năm cỡ màn, ít nhất 96 px; 43 test Chromium và 13 test WebKit qua.

## Screens

| Page                                             | Who opens it and why                                     | States seen                                                                                                                                 | Sizes                    | Measured                                                   |
| ------------------------------------------------ | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ---------------------------------------------------------- |
| `apps/dashboard/src/routes/_authed/faqs.tsx`     | chủ shop và nhân viên thêm, sửa, ẩn câu hỏi, xem lịch sử | trống, đang gõ, lỗi ô trống, câu trả lời dài, đang gửi, không có trả lời, bản mới hơn, hết phiên, bàn phím ở 500 px, chữ 200%, màu bắt buộc | 1280, 390, 320           | chỗ của ngăn ở từng khung hình, mép, vùng cuộn, thứ tự Tab |
| `apps/dashboard/src/routes/_authed/accounts.tsx` | chủ shop thêm người, đổi vai trò, đặt lại mật khẩu, khóa | trống, khóa, mở khóa, menu bên                                                                                                              | 1280, 767, 640, 390, 320 | hộp hỏi ở giữa, chọn email bằng chuột                      |

Ảnh ở `C:/Users/Foggo/AppData/Local/Temp/kl-nhin/ngan-keo/` (thư mục tạm), xem gọn trong `tong-hop-1280.png` và `tong-hop-390.png`; phần sửa của R1 trong `tong-hop-r1.png`. Xem ảnh thấy hai lỗi và đã sửa: chữ đang cuộn chạm vào tiêu đề và hai nút; "Gõ tiếp" gãy thành hai dòng ở 320 px.

## Choices

- Tiêu đề của ngăn canh trái ở mọi cỡ (shadcn canh giữa trên điện thoại), cho thẳng với các ô.
- Tay nắm đậm hơn bản gốc: `bg-muted` gần như không thấy trên nền trắng.
- Ngón tay mở ngăn thì focus ở ngăn, không ở ô, để bàn phím không tự bật lên.
- `dialog.tsx` ở lại trong `packages/ui` dù app không dùng; tên `HistoryDialog`, `NewFaqDialog` giữ nguyên để diff nhỏ.
- Bấm "Bỏ", hoặc lưu xong, thì ngăn biến mất ngay, không trượt ra, như hộp trước đây.
- Rê chuột lên email vẫn làm sáng cả hàng.
- Không thử được: iPhone và Android thật. Vuốt thử bằng ngón tay giả trong Chromium, Back của Android bằng `CloseWatcher` giả, bàn phím bằng `visualViewport` giả.

## Commands

| Lệnh                                        | Kết quả                                                                                                                      |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check`                                | qua, 493 file, không lỗi lint hay kiểu                                                                                       |
| `pnpm knip`                                 | qua                                                                                                                          |
| `pnpm test`                                 | lần đầu đỏ 1 test: `e2e-clock.test.ts` bắt một `timeout: 500` trong `drawer.spec.ts`. Sửa để không đếm giờ, chạy lại qua hết |
| trang mẫu, Chromium và WebKit               | 407 qua, 35 bỏ qua theo trình duyệt                                                                                          |
| cả e2e web: Chromium, 390 px, WebKit        | 310 qua, 9 bỏ qua: cử chỉ, chữ lớn và Tab chỉ chạy ở Chromium                                                                |
| `drawer` chạy hai lần sau khi sửa `timeout` | 62 qua, 18 bỏ qua                                                                                                            |

Mỗi bộ chạy riêng, nhiều nhất 3 worker, không thử lại.

Sau lượt sửa R1, trên mã đã rebase:

| Lệnh                                 | Kết quả                                                                                                |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `pnpm check`, `pnpm knip`            | qua                                                                                                    |
| `pnpm test`                          | lần đầu đỏ 1: `lessons.test.ts` đọc tên nhánh của kit như một đường dẫn. Sửa dòng đó, chạy lại qua hết |
| cả e2e web: Chromium, 390 px, WebKit | 337 qua, 9 bỏ qua                                                                                      |
| trang mẫu, Chromium và WebKit        | 407 qua, 35 bỏ qua                                                                                     |

## Proof

Người kiểm mới, trên `02595891ba29`: bảy file e2e 136 qua, 9 bỏ qua; trang mẫu 407 qua, 35 bỏ qua; `lint-boundaries` 3 qua; và dùng tay bằng Chromium ở 390, 767, 768 và 1280 px.

| Yêu cầu                             | Kết quả | Test canh mục này, trên `02595891ba29`               |
| ----------------------------------- | ------- | ---------------------------------------------------- |
| S1. Form và lịch sử trong ngăn      | PASS    | `drawer.spec.ts`                                     |
| S2. Hộp hỏi ở giữa                  | PASS    | `drawer.spec.ts`, `faqs.spec.ts`, `accounts.spec.ts` |
| S3. Vuốt, bấm ngoài, Esc, Back      | PASS    | `drawer.spec.ts`                                     |
| S4. Không mất chữ                   | PASS    | `unsaved.spec.ts` ở máy tính và 390 px               |
| S5. Bàn phím                        | PASS    | `drawer.spec.ts`                                     |
| S6. Chỉ phần giữa cuộn              | PASS    | `drawer.spec.ts`, trang mẫu                          |
| S7. Menu bên                        | PASS    | `drawer.spec.ts`, `layout.spec.ts`                   |
| S8. Bàn phím, focus, ít chuyển động | PASS    | `drawer.spec.ts`                                     |
| S9. Vẻ                              | PASS    | trang mẫu, `access.spec.ts`                          |
| S10. Lint                           | PASS    | `lint-boundaries.test.ts`                            |
| S11. Email bôi đen được             | PASS    | `accounts.spec.ts`                                   |

Kết quả từng mục do agent chính chuyển lại, không kèm chi tiết phần dùng tay. Các chỗ sửa của R1 đến sau lượt này; chúng có test ở `## Broken once`.
