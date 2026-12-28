# Mục lục component

Tìm ở đây trước khi viết HTML hoặc CSS mới. Có sẵn thì dùng lại; thiếu một kiểu thì thêm biến thể vào component gần nhất, đừng dựng cái thứ hai.

- **Viết bằng:** hàm thì gọi hàm (trong `app.js`, trừ khi ghi khác), đừng chép HTML của nó. Class nằm ở `src/style.css`. Component ghi thêm một tệp `src/<trang>.css` thì trang phải nạp `css/<trang>.css`.
- **Chỉnh nhẹ một chỗ:** thêm tiện ích Tailwind vào `class`, như `mt-4`, `max-w-prose`. Lặp lại ở nơi thứ hai thì đưa vào component.
- **Mẫu:** mở `mau.html` để thấy đủ trạng thái. Trang đó hiện lại chính các dòng dưới đây.
- Thêm, đổi tên hoặc bỏ component thì sửa bảng này. `node tools/test-design.mjs` báo khi thiếu class của `src/style.css`. Class trong `src/<trang>.css` thì tự ghi vào đây.

`p` là một món trong `P`, `t` là một màu lấy từ `tones(p)`.

## Nút và hành động

| Component | Viết bằng | Dùng khi | Mẫu |
|---|---|---|---|
| Nút mua | `.btn.buy` | Việc mua. Mỗi màn chỉ một nút lớn. Cao 48px, thêm `.big` thành 56px | `@mau.html#c-nut-chu` |
| Nút thêm vào giỏ, lớn | `buyBtn(p, t)` `.btn.two` | Khối mua. Tự đổi sang "Đã thêm" | `@mau.html#c-nut-chu` |
| Nút đen | `.btn.ink` | Việc chính của màn nhưng không phải mua | `@mau.html#c-nut-chu` |
| Nút viền | `.btn.line` | Việc phụ | `@mau.html#c-nut-chu` |
| Nút đang chờ | `busy(btn, on)` | Đang gửi. Gọi hàm, đừng đặt `disabled`: nút phải giữ bề rộng và focus | `@mau.html#c-nut-chu` |
| Hàng nút | `.acts` | Vài nút đứng cạnh nhau trong nội dung | `@mau.html#c-nut-chu` |
| Nút thêm, nhỏ | `addBtn(p, text, t, loud)` `.add` | Trên thẻ và trong hàng món. Có trạng thái `.done` | `@mau.html#c-nut-nho` |
| Nút icon | `.icon` `.count` `.like-btn` `.cart-btn` | Việc quen thuộc chỉ cần icon. Bắt buộc có `aria-label`. `.count` là số nhỏ ở góc | `@mau.html#c-nut-nho` |
| Chip | `.chip` | Bật tắt bằng `aria-pressed`, hoặc từ gợi ý. Cao 44px | `@mau.html#c-nut-nho` |
| Chip bỏ lọc | `.on .chip` ở `src/danh-muc.css` | Điều kiện đang lọc, bấm để bỏ | `@mau.html#c-nut-nho` |
| Liên kết | `.link` | Việc nhẹ trong dòng chữ. Không đặt sát nút tô nền | `@mau.html#c-nut-nho` |
| Lưu món | `.like` | Trái tim trên ô ảnh, đi kèm `data-like` | `@mau.html#c-nut-nho` |

## Ô nhập

| Component | Viết bằng | Dùng khi | Mẫu |
|---|---|---|---|
| Ô điền | `.f` `.hint` ở `src/thanh-toan.css` | Mọi ô nhập, chọn, ghi chú. Lỗi thì đặt `aria-invalid` và thay chữ trong `.hint` | `@mau.html#c-o-dien` |
| Ô chọn một | `.opt` ở `src/thanh-toan.css` | Vài lựa chọn cần kèm giải thích | `@mau.html#c-o-chon` |
| Ngày giao | `.day` `.disc` ở `src/thanh-toan.css` | Chọn ngày nhận | `@mau.html#c-ngay` |
| Nút mở tìm kiếm | `.search-btn` | Ở đầu trang, mở hộp tìm | `@mau.html#c-o-nho` |
| Ô tìm kiếm | `.search-form` `.q-all` | Trong hộp tìm. `.q-all` là lối sang trang kết quả đầy đủ | `@mau.html#c-o-nho` |
| Sắp xếp | `.sort` ở `src/danh-muc.css` | Chọn thứ tự lưới | `@mau.html#c-o-nho` |
| Số lượng | `.qty` | Trong giỏ và khối mua | `@mau.html#c-o-nho` |
| Chấm lọc màu | `.hue` | Lọc theo nhóm màu trong `HUE` | `@mau.html#c-chon-mau` |
| Chấm chọn màu | `.tones` `.sw` | Chọn màu của một món. `.sw` là chấm chỉ để xem | `@mau.html#c-chon-mau` |
| Ô ảnh màu | `.sp-tones` ở `src/san-pham.css` | Chọn màu ở trang sản phẩm, có ảnh thật | `@mau.html#c-chon-mau` |

## Điều hướng

| Component | Viết bằng | Dùng khi | Mẫu |
|---|---|---|---|
| Đầu trang | `.head` `.nav` `.prod` `.logo` `.zalo-link` `.only-l` `.only-s` | Mọi trang, chép nguyên từ `index.html`. Trang thanh toán dùng bản rút gọn | `@mau.html#c-dau-trang` |
| Dải thông báo | `.notice` `.nojs` | Trên đầu trang | `@mau.html#c-dau-trang` |
| Quay lại | `.back` | Về một cấp | `@mau.html#c-dau-trang` |
| Chân trang | `.foot` `.foot-top` `.foot-rows` `.foot-links` `.foot-end` `.call` `.tel` `.small` | Mọi trang, chép nguyên từ `index.html` | `@mau.html#c-dau-trang` |
| Hình loại | `fig(c, sizes)` `.fig` `.shape` `.lab` | Hình cắt của một loại trong `CATS` | `@mau.html#c-hinh-loai` |
| Hàng loại | `.tabs` | Trang chủ. Trang danh mục dùng `.loai` ở `src/danh-muc.css` | `@mau.html#c-hinh-loai` |
| Tên phòng | `.room-tabs` | Đổi phòng tại chỗ, ở trang chủ | `@mau.html#c-dau-trang` |
| Chọn phòng | `.phongs` ở `src/phong.css` | Sang phòng khác, ở trang phòng | `@mau.html#c-chon-phong` |
| Mục lục hỗ trợ | `.muc` ở `src/ho-tro.css` | Đầu trang hỗ trợ | `@mau.html#c-muc-luc` |
| Câu hỏi gập mở | `.cau` ở `src/ho-tro.css` | Hỏi đáp, bằng `details` | `@mau.html#c-cau-hoi` |

## Hiển thị món

| Component | Viết bằng | Dùng khi | Mẫu |
|---|---|---|---|
| Lưới món | `.grid` `.more` | Bọc các thẻ. `.more` là nút xem thêm dưới lưới | `@mau.html#c-the` |
| Thẻ món | `card(p, t)` `.card` `.tile` `.see` `.saved` | Món trong lưới | `@mau.html#c-the` |
| Ảnh món | `cut(p, style)` `scene(p, cls, sizes)` `crop(p, sizes)` `.cut` | Đặt món đúng khung thật. Đừng tự viết thẻ `img` cho món | `@mau.html#c-the-kieu` |
| Khối giảm giá | `.sale` `.sale-say` `.sale-cards` `.burst` `.dep` | Trang chủ, một khối | `@mau.html#c-the-giam` |
| Hàng món | `row(p, end, mat, t)` `thumb(p, t)` `.rows` `.thumb` `.times` `.undo` | Giỏ, kết quả tìm, món trong phòng | `@mau.html#c-hang` |
| Giá | `price(p)` `.price` | Mọi chỗ có giá. Tự kèm giá cũ | `@mau.html#c-gia` |
| Nhãn giảm | `off(p)` `.off` | Góc trên trái ô ảnh khi món có giá cũ. Nhãn khác (như "Mới") dựng thành biến thể của `.off`, nền `--inverse`, và nhường chỗ khi món đang giảm: bốn góc ô ảnh đã có nhãn, tim, chấm màu, nút thêm | `@mau.html#c-gia` |
| Chấm màu có sẵn | `dots(p)` `.dots` | Góc ô ảnh khi món nhiều màu | `@mau.html#c-gia` |
| Chất liệu | `.mat` | Dòng chữ phụ dưới tên món | `@mau.html#c-gia` |
| Tổng tiền | `.sums` `.dep` | Giỏ và đơn đặt | `@mau.html#c-tong` |

## Phản hồi

| Component | Viết bằng | Dùng khi | Mẫu |
|---|---|---|---|
| Thanh tiến độ | `.tien-do` | Có con số thật để đo | `@mau.html#c-tien-do` |
| Dấu chờ | `.loader` `.spinner` `.loading` | Chờ quá 0,4 giây. Đổi ảnh thì gọi `swap(box, html)`, hàm tự hiện dấu chờ | `@mau.html#c-cho` |
| Ảnh hỏng | `.no-img` | `app.js` tự gắn, không gắn tay | `@mau.html#c-cho` |
| Trống | `empty(icon, text, more)` `.empty` `.blob` `.says` | Danh sách không có gì: một câu và một lối đi | `@mau.html#c-trong` |
| Thông báo | `say(text)` `.toast` | Việc vừa xong, tự ẩn. Lỗi thì không dùng | `@mau.html#c-bao` |
| Nói cho trình đọc màn hình | `tell(t)` `.sr` | Thay đổi chỉ thấy bằng mắt | `@mau.html#c-bao` |
| Lỗi gửi đơn | `.loi` ở `src/thanh-toan.css` | Ngay trên nút vừa bấm | `@mau.html#c-bao` |
| Dấu bước | `.mark` ở `src/thanh-toan.css` | Bước đặt hàng, chưa xong và đã xong | `@mau.html#c-bao` |
| Thanh mua dính | `.sp-bar` ở `src/san-pham.css` | Nút mua chính đã khuất | `@mau.html#c-bao` |

## Lớp phủ

Mở bằng `data-open="<id>"` trên nút, đóng bằng `data-close`. `app.js` lo focus, phím Esc và bấm ra ngoài.

| Component | Viết bằng | Dùng khi | Mẫu |
|---|---|---|---|
| Tấm trượt cạnh | `.drawer` `.d-head` `.d-foot` | Giỏ bên phải, menu bên trái | `@mau.html#lop-phu` |
| Ruột menu | `.menu-list` `.menu-sub` `.menu-help` | Menu điện thoại | `@mau.html#lop-phu` |
| Hộp tìm kiếm | `.sheet` | Neo ở đỉnh màn hình | `@mau.html#lop-phu` |
| Xem nhanh | `openQv(k, n)` `.qv` `.qv-stage` `.qv-pics` `.pic` `.qv-thumbs` `.qv-info` `.qv-facts` `.qv-buy` | Bấm ảnh món. Nút chỉ cần `data-qv="<mã món>"` | `@mau.html#lop-phu` |
| Bộ lọc điện thoại | `.loc` `.loc-foot` ở `src/danh-muc.css` | Tấm dính đáy, dưới mốc `md`. Ruột cuộn là `.loc-body` | `@mau.html#lop-phu` |

## Khối chỉ dùng ở một nơi

Không có ở trang mẫu. Xem thẳng trang ghi bên cạnh.

| Khối | Viết bằng | Nơi dùng |
|---|---|---|
| Ảnh mở đầu | `.hero` `.strip` `.panel` | `index.html` |
| Mua theo phòng | `.rooms-body` `.room-photo` `.room-track` `.room-cell` `.room-side` | `index.html` |
| Trước khi bạn đặt | `facts()` `.facts-say` `.helps` `.badge` (hình sau icon, không phải nhãn trên món) `.wait` `.in` | Cuối trang chủ, danh mục |
| Dải ảnh sản phẩm | `.sp-views` | `san-pham.html` |
| Tóm tắt đơn dính | `.sum` | `thanh-toan.html` |
| Thanh lọc nổi | `.dock` | `danh-muc.html`, điện thoại |
| Bỏ qua tới nội dung | `.skip` | Mọi trang |

## Khung HTML

Dành cho component không có hàm vẽ. Thêm ô ở trang đặt hàng thì thêm khóa trùng `id` vào `CHECK` trong `thanh-toan.js`, nếu không ô đó không được kiểm; thêm cả vào danh sách của bước đó trong `render()`, nếu không bước vẫn hiện dấu xong khi ô đang sai. Muốn hiện ở màn xác nhận thì sửa `drawDone`.

```html
<!-- Ô điền. Khi lỗi: thêm aria-invalid="true" vào input và đổi chữ trong .hint -->
<div class="f">
  <label for="sdt">Số điện thoại</label>
  <input id="sdt" name="sdt" type="tel" inputmode="tel" autocomplete="tel" required aria-describedby="sdt-h">
  <p class="hint" id="sdt-h">Để đội giao gọi khi đến</p>
</div>

<!-- Ô chọn một -->
<label class="opt"><input type="radio" name="muc" value="coc" checked><b>Đặt cọc 30%</b><strong>5.070.000 ₫</strong><span>Khi nhận trả nốt 11.830.000 ₫</span></label>

<!-- Nút icon -->
<button class="icon" data-open="search" aria-label="Tìm kiếm"><svg aria-hidden="true"><use href="#i-search"/></svg></button>

<!-- Tấm lọc: con trỏ đứng ở tên hộp; hai nút theo tỉ lệ 1:2 -->
<dialog id="loc" class="loc" closedby="any" aria-labelledby="h-loc">
  <div class="d-head"><h2 id="h-loc" tabindex="-1" autofocus>Lọc</h2><button class="icon" data-close aria-label="Đóng bộ lọc"><svg aria-hidden="true"><use href="#i-x"/></svg></button></div>
  <div class="loc-body"></div>
  <div class="loc-foot"><button class="btn line big" data-clear disabled>Bỏ hết</button><button class="btn ink big" data-close>Xem 6 món</button></div>
</dialog>
```
