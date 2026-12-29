# Plan: không viền, không bóng

Spec: [spec.md](spec.md). Base: nhánh `chi-tieng-viet`, rebase lên `main` khi PR 14 vào. Mỗi task là một commit chạy được, có `Sdlc-Review: docs/sdlc/2026-12-29-khong-vien/review.md`.

Standards cho mọi task: `.claude/rules/features.md`, `docs/ui.md`, `docs/testing.md`; skill `ui-flow`, `shadcn`, `tanstart-base`, `better-ui`, `better-colors`. Sửa component tại chỗ, giữ tên và cách dùng.

## T1. Phép đo, đỏ trước

- `packages/ui/gallery/measure.ts`, `gallery.spec.ts`: thay "no resting edge is heavier than a field" bằng hai bài, chạy cho trang và từng lớp nổi: "nothing at rest has a visible line" (viền, outline, ring, `inset-ring`, `divide`, phần tử hay `::before`/`::after` có màu, một chiều ≤ 3 px và chiều kia ≥ 16 px) và "only what floats has a shadow". Ngoại lệ là một mảng có tên và lý do.
- Mẫu cho component chưa có ở trang mẫu, và `packages/ui/gallery/__tests__/gallery.test.ts`: mỗi tệp `src/components/*.tsx` được một tệp của `gallery/` nhập trực tiếp, hoặc có tên trong danh sách không vẽ gì (`csp`, `form`…).
- Một khối "Trạng thái" bày mỗi trạng thái của ô, nút, chip, hàng, mục menu.
- Ghi số dòng đỏ trên mã cũ vào `review.md`. Commit cùng T2 để không commit nào đỏ.

## T2. Token, ô nhập, nút

- `globals.css`: token của spec; `prefers-contrast: more` trả viền 1 px; màu bắt buộc: viền hệ thống. `tokens.test.ts` kiểm tương phản chữ trên `canvas`, `field`, `field-hover`, nền đỏ nhạt.
- `input`, `textarea`, `select` của shadcn (thay `native-select`), `input-group`, `combobox`, `checkbox`, `switch`: bảng trạng thái. Lớp chung của ô nằm ở một chỗ (`@utility field-box`), không chép bốn lần. Trình duyệt điền sẵn: nền `field`.
- `button`, `button-group`, `toggle`, `toggle-group`, `badge`: đệm hai phần ba bên có biểu tượng; `outline` nhập vào `secondary` nếu không còn khác, sửa mọi nơi gọi.
- Test: mỗi trạng thái của ô một bài đo nền, nét, và "không gì xê dịch"; nút đo đệm hai bên ở ba cỡ.

## T3. Hàng, bảng, menu, lớp nổi

- `table`, `item`, `card` (`separator` bỏ: vẻ mới không có vạch), `alert`, `failure-alert`, `empty`, `avatar`, `status`, `swatch`, `page`, `sidebar`, `pagination`, `dropdown-menu`, `dialog`, `alert-dialog`, `sheet`, `toast`, `tooltip`.
- Hàng: một lớp `::before` nền `field` góc 12, chữ thẳng cột với tiêu đề; `row-tint` bỏ. Biến thể nào của `item` không còn khác nhau hay không ai dùng thì bỏ.
- Test: hàng không có vạch ở nghỉ, rê, focus, mở; mục menu dùng bàn phím có nét ≥ 3:1; độ sáng của lớp phủ.

## T4. Các màn

- `T1` và `T2`, `T3` chung một commit: phép đo chỉ xanh khi mọi component đã đổi.
- Dashboard: khung `canvas`, tên trang trên nền, nội dung trong `Card`; Tổng quan, Câu hỏi, Tài khoản, Mật khẩu, mọi hộp thoại. `web`: đăng nhập là thẻ trên `canvas`. `packages/core/src/errors/error-page.ts`.
- `packages/core/src/form/components/`: `placeholder` bắt buộc ở ô chữ, ô nhiều dòng và ô mật khẩu; chữ gợi ý cho mọi form, không trùng nghĩa với dòng giúp.
- e2e: đi qua mọi form, không ô nào trống trơn; các bộ đang có xanh.

## T5. Tài liệu và nhìn lại

- `docs/product/design-system.md`, `docs/ui.md` ("Trạng thái không cần viền"), hai dòng trong `docs/sdlc/lessons.md` trỏ đúng tên test.
- Ảnh mọi màn ở 1280 và 390, lúc thường, rê, đang gõ, sai, trống, hộp thoại mở, chữ 200%, 320 px, tương phản cao, màu bắt buộc. Tự nhìn và sửa trước khi báo xong. `review.md` có `## Screens`, `Look chosen: B`, `## Broken once`.

## T6. Sau lượt soát thứ nhất

Một lượt sửa cho R1, người kiểm và bản soát giao diện, xem bảng trong `review.md`. Khác kế hoạch ban đầu: hàng của Câu hỏi và Tài khoản bấm được (`TableRowButton`), nút đang gửi giữ màu, ô tìm trong danh sách không có nét, `ButtonGroup` bỏ dạng liền nhau.

## Rủi ro

- `khung-khach` sửa cùng `globals.css`, `page.tsx`, `sheet.tsx`: ai vào sau thì rebase; không sửa phần đầu trang và chân trang ở đây.
- `<tr>` không nhận `border-radius`: bo góc ở `::before` của hàng, đo cả ở WebKit.
- Ô nằm trong lớp phủ hay thẻ mờ: nền trong suốt nhân lên; đo ở hộp thoại.
