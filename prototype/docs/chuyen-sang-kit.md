# Chuyển sang tanstart-kit

Chỉ cần khi dựng web thật bằng TanStack Start. Sửa web hiện tại thì không phải đọc.

Cột phải ghi component trong `packages/ui` và biến thể gần nhất.

| Web hiện tại | Kit | Biến thể, cỡ | Cần thêm |
|---|---|---|---|
| `.btn.buy` | Button | `default` | Màu rê `primary-hover` |
| `.btn.ink` | Button | Chưa có | Biến thể `ink` dùng nhóm `inverse` |
| `.btn.line` | Button | `outline` | Viền màu `foreground` |
| `.link` | Button | `link` | Gạch chân luôn hiện |
| `.btn`, `.btn.big` | Button | `lg` là lớn nhất | Cỡ 48px và 56px |
| `.icon` | Button | `ghost`, `icon-lg` | Cỡ 48px |
| `.icon .count`, `.off` | Badge | `default` | Hình cookie9 và cookie12 |
| `.btn` khi `busy()` | Button + Spinner | `aria-disabled` | Vòng chờ biến hình |
| `.chip[aria-pressed]` | Toggle, ToggleGroup | `default`, `lg` | Cỡ 44px, nền mực khi chọn |
| `.on .chip` | Button | Chưa có | Biến thể `ink`, icon bỏ lọc |
| `.sort select` | NativeSelect | | Dáng viên thuốc, cỡ 44px |
| `.f` | Field, FieldLabel, FieldDescription, FieldError | `vertical` | Cỡ ô 56px |
| `.f input`, `textarea`, `select` | Input, Textarea, NativeSelect | | Cỡ `h-14`, `rounded-xl` |
| `.opts .opt` | RadioGroup + Item | Item `outline` | Nền `sky` khi chọn |
| `.days .day` | RadioGroup | | Đĩa ngày biến hình |
| `.search-form` | InputGroup | | Dáng viên thuốc |
| `.nav a` | NavigationMenu | | Cỡ 44px |
| `.prod`, `#hang` | Popover | | Mở bằng bấm, rộng hết lề, 8 ô hình loại |
| `.back` | Button (secondary) | sm | Quay lại một cấp: trang sản phẩm về danh mục, thanh toán về mua tiếp. Luôn có nền và icon `i-left` |
| `.room-tabs` | Tabs | `line` | Dấu hình trước tên đang chọn |
| `.cau details` | Accordion | | |
| `.card` | Card | `default` | Ô ảnh, giá, nút thêm, nút lưu |
| `.rows li` | Item, ItemGroup | `default` | ItemMedia 72px |
| `.tien-do` | Progress | | Dạng sóng, khe và chấm cuối |
| `.sums` | Table hoặc `dl` | | Giữ `dl` là đủ |
| `.empty` | Empty | EmptyMedia `icon` | Hình cookie9 sau icon |
| `.toast` | Toast | | Nền `inverse`, nút "Xem giỏ" |
| `.loi`, `#q-msg` | Alert | `destructive`, `default` | Nền `butter` cho lời nhắn |
| `.drawer.right`, `.left` | Sheet | `right`, `left` | Cách mép 8px, bo bốn góc |
| `.sheet` | Dialog | | Neo ở đỉnh màn hình |
| `.qv` | Dialog; Drawer ở điện thoại | | Sheet dính đáy chỉ bo hai góc trên |

Kit chưa có những thứ sau, cần viết mới:

- Token: `primary-hover`, nhóm `inverse`, `success`, `overlay`, `photo`, `outline-image`, `mark`, bốn tông thương hiệu, `text-title`, `text-heading`, `text-display`, `radius-tile`, `radius-card`, `radius-panel`, `radius-control`.
- Component: nút thêm có trạng thái đã thêm, giá, chấm chọn màu, ô ảnh màu, bộ tăng giảm số lượng, thẻ món, hình loại, thanh mua dính.
- Lớp tiện ích cho hình cắt `--s-*` và góc nút thu lại khi nhấn.

Lưu ý khi chuyển:

- Button của kit dùng `rounded-lg`. Phải trỏ sang `radius-control`, nếu không nút sẽ có góc của ô ảnh.
- Kit cũng dùng Tailwind v4, nên chép `design/src/theme.css` sang là đủ token. Kit tính bo góc từ `--radius`, còn shop dùng thang gốc của Tailwind: bỏ các dòng `--radius-sm` tới `--radius-4xl` của kit.
- Kit dùng phông Inter và có giao diện tối. Đổi phông sang Allo và bỏ khối `.dark`, hoặc thiết kế bản tối trước khi bật.
- Shop không có `card` và `secondary`: trỏ chúng sang `background` và `muted`.
