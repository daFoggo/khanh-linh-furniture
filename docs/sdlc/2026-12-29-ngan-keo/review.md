# Review: form mở trong ngăn kéo

Status: open. Base: `6f33404`.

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

## Screens

| Page                                             | Who opens it and why                                     | States seen                                                                                                                                 | Sizes                    | Measured                                                   |
| ------------------------------------------------ | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ---------------------------------------------------------- |
| `apps/dashboard/src/routes/_authed/faqs.tsx`     | chủ shop và nhân viên thêm, sửa, ẩn câu hỏi, xem lịch sử | trống, đang gõ, lỗi ô trống, câu trả lời dài, đang gửi, không có trả lời, bản mới hơn, hết phiên, bàn phím ở 500 px, chữ 200%, màu bắt buộc | 1280, 390, 320           | chỗ của ngăn ở từng khung hình, mép, vùng cuộn, thứ tự Tab |
| `apps/dashboard/src/routes/_authed/accounts.tsx` | chủ shop thêm người, đổi vai trò, đặt lại mật khẩu, khóa | trống, khóa, mở khóa, menu bên                                                                                                              | 1280, 767, 640, 390, 320 | hộp hỏi ở giữa, chọn email bằng chuột                      |

Ảnh ở `C:/Users/Foggo/AppData/Local/Temp/kl-nhin/ngan-keo/` (thư mục tạm), xem gọn trong `tong-hop-1280.png` và `tong-hop-390.png`. Xem ảnh thấy hai lỗi và đã sửa: chữ đang cuộn chạm vào tiêu đề và hai nút; "Gõ tiếp" gãy thành hai dòng ở 320 px.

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

## Proof

Chờ lượt kiểm bằng cách dùng.
