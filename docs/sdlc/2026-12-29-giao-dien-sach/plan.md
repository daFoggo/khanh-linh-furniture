# Plan: Giao diện sạch

Spec: [spec.md](spec.md). Record: none

Một nhánh, một người làm, sau khi phần 4 của nền giao diện vào `main`. Không chạm `prototype/`.

Standards của mọi bước: `docs/ui.md`, `docs/product/design-system.md`, `.claude/rules/features.md`; skill `ui-flow` (bước 4 đến 6), `shadcn`, `better-ui`, `better-layout`, `tanstart-base`, `vercel-composition-patterns`.

1. **Mẫu và rào trước.** `gallery/fields.tsx`, `overlays.tsx`, `dashboard.tsx` có mẫu của ô nhập (thường, lỗi, khóa, có nút), hộp thoại dài và ngắn, hộp xác nhận, bảng trượt, menu, bảng, menu bên, lời báo lỗi. `gallery.spec.ts` thêm "no resting edge is heavier than a field": đi qua mọi phần tử, mở từng lớp nổi, đo `border`, `outline`, `box-shadow` dạng vòng và tương phản với nền. Phải đỏ trên mã hôm nay ở nút `outline`. Nét của `button` (viền 1 px, `outline` màu `border`) đổi ngay trong bước này, nếu không commit đầu sẽ đỏ. Yêu cầu 2.
2. **Token và điều khiển.** `globals.css` (`--input`, bỏ `--frame`) và ngoại lệ trong `tokens.test.ts`; `toggle`, `badge`, `input`, `textarea`, `native-select`, `input-group`, `combobox`, `alert`. Yêu cầu 3, 4, 9.
3. **Lớp nổi.** `dialog`, `alert-dialog`, `sheet`: một mặt trắng, `DialogBody` và `SheetBody` là phần cuộn duy nhất, `closeLabel` thay `showCloseButton`, chân dùng lưới của `ButtonGroup variant="footer"` trên điện thoại. `dropdown-menu`, `toast`: cùng loại bóng. Đổi mọi hộp thoại của `apps/dashboard` theo. Yêu cầu 5.
4. **Bảng, hàng, menu bên.** `table`, `item`, `sidebar`, `card`, `status` mới (chấm và chữ); tệp `frame.tsx` xóa ở bước 5, khi app thôi dùng; `Page size="md"` nhận cỡ chữ và lề của trang mở đầu. Yêu cầu 1, 6, 7.
5. **Các màn.** `apps/dashboard`: tổng quan, câu hỏi, tài khoản, mật khẩu, lịch sử, lời báo bản cũ, 404, lỗi. `apps/web`: trang mở đầu, đăng nhập, 404, lỗi. Trang lỗi tĩnh ở `packages/core/src/errors/error-page.ts`: giữa trang, nút xanh và nút phụ như trang lỗi thường, vẫn tự đứng một mình. Sửa `access.spec.ts` ("forced colors", "a corner runs parallel") và `landing.spec.ts` ("gives its content room") đang tìm `frame`. Yêu cầu 1, 6, 8, 10.
6. **Tài liệu và đóng.** `docs/product/design-system.md`, `docs/ui.md`, `docs/apps.md`, dòng `owner-need-missed` mới nhất của `lessons.md` trỏ tới test ở bước 1. Một agent mới soát bằng `better-interface` trên app đang chạy. Bảng `## Screens` cho từng màn, ảnh trước và sau.

Mỗi bước: `pnpm check`, `pnpm test`, e2e trang mẫu. Bước 3 và 5 thêm e2e web. Cuối cùng chạy đủ.

## Review focus

1. Nút phụ, ô nhập, hàng đang chọn trong chế độ màu bắt buộc.
2. Chân hộp thoại khi nội dung dài trên màn 390 px và chữ 200%.
3. Nút phụ trong suốt đặt trên nền xám nhạt hay nền đỏ nhạt.
4. Hàng của bảng có tên rất dài, nhãn rất dài.
5. Trang nặng thêm bao nhiêu CSS.

## Khác với lúc duyệt

- Nút phụ khi rê chuột là mực 5% thay vì `muted`: `muted` mất hút khi nút đứng trên nền xám hay đỏ nhạt.
- Chân hộp thoại là `ButtonGroup variant="dialog"`: lưới của `footer` trên điện thoại, dồn phải trên màn rộng. `footer` giữ nguyên cho thanh ở đáy hộp.
- Hộp thoại không dùng `low:`: ở chữ 200% nó làm cả hộp cuộn. Thay vào đó thân cao ít nhất 64 px, hết chỗ thì cả hộp cuộn.
- Phép đo góc song song mở hộp thoại nhưng chỉ đo nút trong ô nhập. Ô nhập nằm dưới tiêu đề, không ở góc hộp, nên so góc của nó với góc hộp không có nghĩa.
- Thêm ngoài plan, đều lộ ra khi nhìn ảnh: mép của bảng trượt và một vòng quanh ô có nút ở màu bắt buộc; hỏi "Bỏ phần đang gõ?" làm tối hộp phía sau; vòng focus của ô sai màu đỏ; email dài ngắt ở dấu chấm và `@`. Sau khi soát: ô đang gõ có viền mực 1 px và quầng nhạt thay vòng 2 px; màn thấp hơn 24rem thì cả hộp thoại cuộn.
- Máy gần hết bộ nhớ, nên e2e web chạy ở máy với ba máy chủ, một trình duyệt, đủ cho phần đã chạm. Bộ đầy đủ, WebKit và các test cần app hỏng chạy trên CI. Buổi soát `better-interface` do người giao việc mở.
