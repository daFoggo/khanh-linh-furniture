---
version: alpha
name: Khánh Linh
description: Hệ thiết kế cho web bán nội thất Khánh Linh. Nền trắng, chữ mực, một màu xanh để mua, bốn tông nhạt và hình cắt để chọn loại.
colors:
  background: "oklch(1 0 0)"
  foreground: "oklch(0.209 0.015 267)"
  card: "oklch(1 0 0)"
  card-foreground: "{colors.foreground}"
  popover: "oklch(1 0 0)"
  popover-foreground: "{colors.foreground}"
  primary: "oklch(0.473 0.227 266)"
  primary-foreground: "oklch(1 0 0)"
  primary-hover: "oklch(0.401 0.194 266)"
  secondary: "oklch(0.961 0.002 248)"
  secondary-foreground: "{colors.foreground}"
  muted: "oklch(0.961 0.002 248)"
  muted-foreground: "oklch(0.489 0.019 266)"
  accent: "oklch(0.93 0.003 248)"
  accent-foreground: "{colors.foreground}"
  destructive: "oklch(0.501 0.178 29)"
  success: "oklch(0.513 0.118 154)"
  border: "oklch(0.893 0.006 255)"
  input: "oklch(0.636 0.019 264)"
  ring: "{colors.foreground}"
  inverse: "{colors.foreground}"
  inverse-foreground: "oklch(1 0 0)"
  inverse-muted: "oklch(0.75 0.017 266)"
  inverse-hover: "oklch(0.313 0.023 267)"
  inverse-border: "oklch(0.382 0.02 263)"
  overlay: "oklch(0.209 0.015 267 / 0.42)"
  outline-image: "oklch(0 0 0 / 0.1)"
  photo: "oklch(0.754 0.03 81)"
  sky: "oklch(0.92 0.024 243)"
  sky-2: "oklch(0.86 0.045 243)"
  sky-3: "oklch(0.8 0.068 243)"
  blush: "oklch(0.92 0.03 35)"
  blush-2: "oklch(0.86 0.058 35)"
  blush-3: "oklch(0.8 0.088 35)"
  like: "oklch(0.585 0.21 26)"
  butter: "oklch(0.92 0.08 93)"
  butter-2: "oklch(0.86 0.128 93)"
  butter-3: "oklch(0.8 0.154 91)"
  leaf: "oklch(0.92 0.03 133)"
  leaf-2: "oklch(0.86 0.061 133)"
  leaf-3: "oklch(0.8 0.092 133)"
  mark: "oklch(0.82 0.157 90)"
typography:
  display:
    fontFamily: "'Allo', system-ui, sans-serif"
    fontSize: 5.25rem
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: -0.022em
  heading:
    fontFamily: "'Allo', system-ui, sans-serif"
    fontSize: 3.25rem
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: -0.022em
  title:
    fontFamily: "'Allo', system-ui, sans-serif"
    fontSize: 2.125rem
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: -0.022em
  2xl:
    fontFamily: "'Allo', system-ui, sans-serif"
    fontSize: 1.875rem
    fontWeight: 700
    lineHeight: 1.3
  xl:
    fontFamily: "'Allo', system-ui, sans-serif"
    fontSize: 1.5rem
    fontWeight: 600
    lineHeight: 1.3
  lg:
    fontFamily: "'Allo', system-ui, sans-serif"
    fontSize: 1.1875rem
    fontWeight: 600
    lineHeight: 1.3
  base:
    fontFamily: "'Allo', system-ui, sans-serif"
    fontSize: 1.0625rem
    fontWeight: 400
    lineHeight: 1.55
  sm:
    fontFamily: "'Allo', system-ui, sans-serif"
    fontSize: 0.9375rem
    fontWeight: 400
    lineHeight: 1.3
  xs:
    fontFamily: "'Allo', system-ui, sans-serif"
    fontSize: 0.8125rem
    fontWeight: 600
    lineHeight: 1.3
  mobile:
    display:
      fontFamily: "'Allo', system-ui, sans-serif"
      fontSize: 2.5rem
      fontWeight: 600
      lineHeight: 1.1
      letterSpacing: -0.022em
    heading:
      fontFamily: "'Allo', system-ui, sans-serif"
      fontSize: 1.875rem
      fontWeight: 600
      lineHeight: 1.1
      letterSpacing: -0.022em
    title:
      fontFamily: "'Allo', system-ui, sans-serif"
      fontSize: 1.5rem
      fontWeight: 600
      lineHeight: 1.1
      letterSpacing: -0.022em
rounded:
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  2xl: 24px
  3xl: 24px
  4xl: 28px
  control: 24px
  full: 999px
  mobile:
    lg: 12px
    xl: 16px
    2xl: 16px
    4xl: 20px
spacing:
  pad: 40px
  bleed: 32px
  inset: 32px
  inset-sm: 24px
  gap: 16px
  head: 72px
  top: 40px
  sec: 120px
  mobile:
    pad: 16px
    bleed: 8px
    inset: 16px
    inset-sm: 16px
    gap: 12px
    head: 56px
    top: 16px
    sec: 72px
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  press-shape:
    duration: 250ms
    delay: 0ms
    timingFunction: linear(0, 0.053, 0.178, 0.335, 0.496, 0.643, 0.767, 0.866, 0.939, 0.99, 1.022, 1.039, 1.045, 1.045, 1.04, 1.034, 1.026, 1.019, 1.013, 1.008, 1)
  category-shape:
    duration: 250ms
    delay: 0ms
    timingFunction: linear(0, 0.094, 0.309, 0.564, 0.799, 0.98, 1.097, 1.153, 1.162, 1.139, 1.1, 1.059, 1.023, 0.996, 0.981, 0.974, 0.974, 0.979, 0.986, 0.992, 0.998, 1.002, 1.004, 1.004, 1)
  surface-small:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 400ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
components:
  button-buy:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    typography: "{typography.base}"
    rounded: "{rounded.control}"
    height: "48px"
    padding: "4px 24px"
  button-buy-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.primary-foreground}"
  button-large:
    typography: "{typography.base}"
    rounded: "{rounded.control}"
    height: "56px"
    padding: "4px 32px"
  button-ink:
    backgroundColor: "{colors.inverse}"
    textColor: "{colors.inverse-foreground}"
    typography: "{typography.base}"
    rounded: "{rounded.control}"
    height: "48px"
    padding: "4px 24px"
  button-ink-hover:
    backgroundColor: "{colors.inverse-hover}"
    textColor: "{colors.inverse-foreground}"
  button-line:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    typography: "{typography.base}"
    rounded: "{rounded.control}"
    height: "48px"
    padding: "4px 24px"
  button-pressed:
    rounded: "{rounded.sm}"
  button-busy:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.muted-foreground}"
    typography: "{typography.base}"
    rounded: "{rounded.control}"
  icon-button:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.control}"
    size: "48px"
  icon-button-hover:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
  add-button:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
    typography: "{typography.sm}"
    rounded: "{rounded.control}"
    height: "48px"
  add-button-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
  chip:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
    typography: "{typography.sm}"
    rounded: "{rounded.control}"
    height: "44px"
    padding: "0 16px"
  chip-hover:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.foreground}"
  chip-selected:
    backgroundColor: "{colors.inverse}"
    textColor: "{colors.inverse-foreground}"
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    typography: "{typography.base}"
    rounded: "{rounded.md}"
    height: "56px"
    padding: "14px 18px"
    borderColor: "{colors.input}"
  input-focus:
    borderColor: "{colors.ring}"
  input-error:
    textColor: "{colors.destructive}"
    borderColor: "{colors.destructive}"
  search-field:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
    typography: "{typography.base}"
    rounded: "{rounded.control}"
    height: "56px"
  option-card:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    typography: "{typography.base}"
    rounded: "{rounded.lg}"
  option-card-selected:
    backgroundColor: "{colors.sky}"
    textColor: "{colors.foreground}"
  product-tile:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
  price-sale:
    textColor: "{colors.primary}"
    typography: "{typography.lg}"
  sale-badge:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
  sale-block:
    backgroundColor: "{colors.butter}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.4xl}"
    padding: "{spacing.bleed}"
  nav-panel:
    backgroundColor: "{colors.popover}"
    textColor: "{colors.popover-foreground}"
    typography: "{typography.base}"
    rounded: "{rounded.2xl}"
    padding: "20px 24px"
  choice-zone:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.4xl}"
    padding: "{spacing.bleed}"
  dialog:
    backgroundColor: "{colors.popover}"
    textColor: "{colors.popover-foreground}"
    rounded: "{rounded.4xl}"
  toast:
    backgroundColor: "{colors.inverse}"
    textColor: "{colors.inverse-foreground}"
    typography: "{typography.sm}"
    rounded: "{rounded.control}"
    height: "60px"
  footer:
    backgroundColor: "{colors.inverse}"
    textColor: "{colors.inverse-foreground}"
    rounded: "{rounded.4xl}"
---

# Khánh Linh

Tài liệu này đi cùng trang mẫu `@mau.html`, nơi mọi component chạy bằng CSS và hàm thật của web. Giá trị gốc nằm ở `tokens.css`; phần điện thoại (dưới 800px) nằm ở khối `:root` trong `style.css`. Sửa token xong thì chạy `node tools/test-design-md.mjs` để biết tài liệu còn khớp không.

## Overview

Web bán nội thất có sẵn. Khách vào để xem món, xem giá và đặt, nên trang phải sạch, dễ mở và dễ mua. Ảnh món là phần nổi nhất. Vẻ riêng đến từ ba thứ: phông Allo, hình cắt sau mỗi loại hàng, và bốn tông màu nhạt.

Chủ shop đã chốt:

- Phong cách sạch, giống một cửa hàng bình thường và đẹp.
- Dựng bản desktop ở 1440px trước, rồi tối ưu cho điện thoại.
- Chỉ dùng ảnh tĩnh. Không video, không 3D, không công cụ đo hay xếp phòng.
- Không popup tự bật. Hộp thoại chỉ mở khi khách bấm.
- Đầu hộp thoại (tên, nút đóng) đứng ngoài phần cuộn hoặc dính ở đầu. Không đặt nút nổi lên trên vùng cuộn.
- Mép vùng cuộn mờ dần, không kẻ thêm đường.
- Không chớp ảnh, không đổi ảnh khi rê chuột, không cho vật thể bay.
- Giá giảm cùng màu xanh với nút mua.
- Khối chạy hết bề ngang màn hình có cạnh thẳng.

Web chỉ có giao diện sáng.

## Colors

Nền trắng, chữ mực `foreground`. Màu có việc rõ ràng, không dùng để trang trí chung chung.

- **Xanh `primary`** chỉ dành cho mua và giảm giá: nút mua, nút thêm khi rê, giá đã giảm, nhãn phần trăm, số trên giỏ. Mỗi màn chỉ có một nút xanh lớn.
- **Mực `inverse`** cho nút chính không phải mua, chip đang chọn, thông báo và chân trang.
- **Xám `muted`** cho khối để chọn đường (hàng loại, hàng phòng), ô ảnh món và chip. Danh sách món nằm trên nền trắng.
- **Đỏ `destructive`** chỉ cho lỗi. Không dùng cho giá.
- **Đỏ ấm `like`** chỉ cho món đã lưu: trái tim đã bấm và số trên icon Đã lưu. Tim chưa lưu là nét mực.
- **Xanh lá `success`** chỉ cho chấm "Đang mở cửa".
- **Bốn tông `sky`, `blush`, `butter`, `leaf`** gắn với loại hàng, từng bước đặt hàng và khối giảm giá. Bậc nền cho khối lớn, bậc 2 cho hình, bậc 3 khi rê hoặc chọn. Cùng bậc thì cùng độ sáng, nên chữ mực luôn đọc được.

Chữ cần tương phản từ 4,5; viền ô nhập, vòng focus và chấm trạng thái cần từ 3. Trang mẫu đo trực tiếp từng cặp ở `@mau.html#mau-sac`. `border` chỉ để kẻ hàng, không đủ đậm để làm viền ô nhập: ô nhập dùng `input`.

Không để màu làm dấu hiệu duy nhất. Màu đang chọn có thêm vòng và dấu tích hoặc dấu bỏ, giá giảm có giá cũ gạch ngang, lỗi có chữ.

## Typography

Một phông Allo cho mọi chữ. Thứ bậc đến từ cỡ và độ đậm.

`display`, `heading` và `title` co theo bề ngang màn hình bằng `clamp()` trong `tokens.css`. Ở phần đầu tài liệu, mức ngoài cùng là cỡ lớn nhất, nhóm `mobile` là cỡ nhỏ nhất. Sáu cỡ còn lại giữ nguyên ở mọi màn hình.

| Token | Dùng cho |
|---|---|
| `display` | Tên trang ở trang chủ, đặt hàng, hỗ trợ |
| `heading` | Tên khối |
| `title` | Tên món ở trang sản phẩm, tên bước đặt hàng |
| `2xl` | Giá ở khối mua, tên hộp |
| `xl` | Thành tiền, tiêu đề nhỏ |
| `lg` | Tên món và giá trong lưới |
| `base` | Chữ thường, nút |
| `sm` | Chất liệu, gợi ý, chip |
| `xs` | Số trên giỏ, nhãn nhỏ |

Giá, số lượng và ngày dùng số cùng bề rộng (`tabular-nums`). Đoạn văn không dài quá khoảng 68 ký tự. Trang vẫn dùng được khi phóng chữ 200%, nên kích thước ô chữ dùng `min-height`, không dùng `height`.

## Layout

Mọi khối thẳng theo một lề `pad`. Từ 1760px trở lên, lề tự rộng ra để nội dung không quá 1680px. Lề cũng nhường chỗ cho tai thỏ của điện thoại.

Mép trang bằng nhau: khoảng dưới đầu trang và khoảng dưới chân trang đều là `top` (40px, điện thoại 16px), bằng `pad` ở cỡ thường. Đệm của một khối bằng nhau cả bốn phía, mỗi cấp lồng nhau một mức, không đặt số riêng cho từng trang (better-layout, Align to shared edges). Ngoại lệ: dải cuộn ngang, chỗ chừa cho ảnh, vùng an toàn của điện thoại.

Các nút menu cạnh nhau cách 4px để nền của nút đang chọn và nút đang trỏ không dính nhau.

| Token | Dùng cho |
|---|---|
| `pad` | Lề ngoài của mọi khối |
| `inset` | Đệm khối lớn có nền: 32px, điện thoại 16px |
| `inset-sm` | Đệm thẻ, cột hẹp, hộp thoại: 24px, điện thoại 16px |
| `bleed` | Đệm khối chỉ chứa lưới ô: 32px, điện thoại 8px vì mỗi ô đã có đệm riêng |
| `gap` | Khe giữa các ô trong lưới |
| `head` | Chiều cao đầu trang |
| `top` | Khoảng hở dưới đầu trang |
| `sec` | Khoảng giữa hai khối |

- Lưới món có bốn cột ở máy tính, hai cột ở điện thoại. Món rộng như sofa chiếm hai cột.
- Các ô trong một hàng cao bằng nhau, giá nằm cùng một dòng.
- Mốc chính: dưới 800px là điện thoại, dưới 1100px thì đầu trang gọn lại. `head` ở khoảng giữa là 64px.
- Vùng bấm nhỏ nhất là 44px.
- Hàng nút ở đáy hộp: hai nút cùng cao, cách nhau 12px, nút phụ (viền) một phần và nút chính hai phần. Nút phụ không có việc để làm thì ẩn, nút chính rộng hết hàng. Không đặt liên kết chữ sát nút tô nền; cạnh chip thì cách 16px.
- Tên khối trong trang không lớn hơn tên trang.
- Bảng rộng cuộn trong khung của nó. Trang không cuộn ngang, kể cả ở 320px.

### CSS hiện đại

- Mốc màn hình viết dạng khoảng: `(width < 50em)`, `(50em <= width < 75em)`. Không dùng số lẻ kiểu 49.9375em.
- Chiều cao theo màn hình dùng `svh`, không dùng `vh`: thanh địa chỉ điện thoại không che mất nội dung.
- Cỡ chữ co theo màn hình luôn cộng một phần `rem`, để khách phóng chữ thì chữ to lên thật.
- Đoạn văn dùng `text-wrap: pretty`, tiêu đề dùng `balance`.
- Dải vuốt ngang nằm trong khối thì mờ mép ở phía còn nội dung (`.sp-views`, `.sp-tones`). Dải có nền riêng hoặc chạm mép màn hình thì để món kế tiếp ló ra.
- Tính năng chưa phổ biến (`corner-shape`, `sibling-index()`, `field-sizing`, `scroll()`) chỉ làm đẹp thêm: trình duyệt chưa có thì vẫn dùng bình thường.
- Không dùng hiệu ứng chuyển giữa hai trang: đã quay thử, đầu trang nháy trắng 4 đến 5 khung hình.

## Elevation & Depth

Khối phân biệt bằng nền và khoảng trống, không bằng bóng.

- `shadow-lg` chỉ dùng cho thứ nổi trên nội dung đang cuộn: bảng Sản phẩm ở đầu trang và thanh lọc trên điện thoại.
- Hộp thoại nổi nhờ lớp phủ `overlay`.
- Đầu trang và thanh mua dính có một đường `border`.
- Ảnh có viền trong mờ `outline-image` để món màu sáng không chìm vào nền.
- `shadow-sm` có trong token cho khớp kit, web chưa dùng.

## Shapes

Thang bo góc theo Material 3, ghim từng bậc bằng px.

| Token | Dùng cho |
|---|---|
| `sm` | Nút lúc đang nhấn, nhãn nhỏ trên ảnh |
| `md` | Ảnh nhỏ, ô nhập, lời nhắn trong hộp |
| `lg` | Ô ảnh món, ô chọn |
| `xl`, `2xl` | Khung, thẻ lớn |
| `3xl` | Chỉ để khớp tên của kit |
| `4xl` | Hộp thoại, sheet, khối lớn thụt vào lề |
| `control` | Nút, chip, nút icon, ô tìm kiếm |
| `full` | Chấm màu, liên kết bỏ qua |

- Khối chạy hết bề ngang màn hình (dải thông báo, đầu trang) có cạnh thẳng. Chân trang là khối thụt vào lề: mép ngoài ở `--pad`, bo `--radius-4xl` cả bốn góc. Chỉ khối thụt vào lề mới bo góc.
- Sheet dính đáy màn hình chỉ bo hai góc trên.
- Góc lồng nhau: bo ngoài bằng bo trong cộng khoảng đệm, áp dụng khi đệm tới 24px. Đệm lớn hơn thì hai góc độc lập.
- Thẻ có nhiều thông tin không dùng góc lớn.
- Không tự thêm cỡ ngoài thang.
- `control` đủ cho nút cao tới 56px giữ dáng viên thuốc.

Hình cắt (`shapes/shapes.css`) là dấu riêng của shop: sofa là cookie4, ghế là clover, bàn là circle, giường là pentagon, tủ là gem, đèn là flower, bán chạy là sunny, nhãn giảm là cookie12, dấu tích là cookie9. Các hình có cùng số điểm nên biến được sang nhau. Mỗi hình giữ một nghĩa, không dùng để trang trí nền. Xem `@mau.html#hinh`.

Khung lớn có `corner-shape: var(--corner)`: góc cong mềm dần vào cạnh. Nút dáng viên thuốc và chấm tròn giữ góc tròn thường.

## Motion & Micro-interaction

Chuyển động ngắn và chỉ để trả lời thao tác của khách.

| Token | Dùng cho |
|---|---|
| `state-change` | Đổi nền, độ mờ khi rê |
| `press-shape` | Góc nút thu về `sm` khi nhấn, dấu tích hiện ra |
| `category-shape` | Hình của loại hàng biến dạng khi rê |
| `surface-small` | Thông báo, thanh mua, câu hỏi gập mở |
| `surface-enter` | Hộp thoại mở |
| `surface-exit` | Hộp thoại đóng, nhanh hơn lúc mở |

- Ảnh đứng yên khi rê chuột. Đổi ảnh thì ảnh cũ giữ nguyên tới khi ảnh mới tải xong.
- Dấu chờ theo loading indicator của Material 3, dùng cho lần chờ dưới 5 giây: qua năm hình của shop, mỗi hình 650 ms, xoay đều 50° và nảy thêm 90° bằng `--springy`. Chỉ hiện khi quá 400 ms, để lần tải nhanh không bị nháy.
- Thanh tiến độ dạng sóng (`.tien-do`) chỉ dùng khi có con số thật để đo, hiện là mức miễn phí giao trong giỏ. Sóng đứng yên, chỉ dài ra khi số tiền đổi; đủ mức thì duỗi thẳng và có dấu tích. Luôn có câu chữ nói cùng con số. Màu mực, không dùng xanh.
- Nút đang chờ giữ nguyên bề rộng, vẫn nhận focus và không nhận thêm lần bấm.
- Hiệu ứng rê chỉ chạy trên máy có chuột (`hover: hover` và `pointer: fine`).
- Khi khách tắt chuyển động trong máy, hình và hộp thoại đổi ngay.

Khi nào nút đổi hình:

| Loại nút | Khi nhấn | Ví dụ |
|---|---|---|
| Bấm một lần rồi sang việc khác | Góc thu về 8px, nút 56px về 12px | Đặt hàng, Thêm vào giỏ, mở menu, đóng hộp |
| Chọn, bật tắt | Hình hay màu đổi và giữ nguyên khi đang chọn | Loại hàng, màu, bộ lọc, lưu món |
| Bấm liền nhiều lần | Chỉ đổi màu nền, góc đứng yên | Nút − và + số lượng, nút + trên thẻ và trong hộp |

`--bouncy` và `--springy` là đường cong lò xo thật viết bằng `linear()`. `--bouncy` vượt đích khoảng 5%, dùng cho góc thẻ, ô ảnh và hình. Nút tròn đổi góc bằng `--smooth`: góc đã tròn hết cỡ thì phần vượt đích không thấy được, chỉ thấy khựng. `radius-control` bằng đúng nửa chiều cao nút. `--springy` vượt khoảng 16%, chỉ dùng cho hình của loại và dấu chờ.

## Voice & Content Strategy

- **Giọng:** rõ, gần, ngắn. Nói việc và con số, không dùng lời quảng cáo hay dấu chấm than.
- **Viết hoa:** chỉ viết hoa chữ đầu câu và tên riêng.
- **Tên gọi:** dùng "món", "giỏ", "đặt hàng", "đặt cọc", "giao và lắp". Gọi khách là "bạn", gọi mình là "shop".
- **Nút:** động từ nói đúng việc sẽ xảy ra, như "Thêm vào giỏ", "Xem tất cả sản phẩm". Không viết "Khám phá ngay" hay "Gửi".
- **Trống:** một câu nói chỗ này để làm gì, rồi một lối đi tiếp. Ví dụ: "Giỏ đang trống. Món bạn thêm sẽ nằm ở đây."
- **Lỗi:** nói sai ở đâu và cần gì, đặt ngay dưới ô. Ví dụ: "Số di động có 10 chữ số, đang có 6".
- **Đang chờ:** giữ nguyên chữ trên nút.
- **Số và ngày:** `16.900.000 ₫`, `Rộng 50 × sâu 52 × cao 80 cm`, `thứ Hai 28/12`, `2 đến 4 ngày`. Giá viết đủ số, không viết "16,9 triệu".

Giá, địa chỉ, số điện thoại và chính sách trên bản này là dữ liệu mẫu. Thay bằng dữ liệu thật trước khi mở bán.

## Components

Mỗi component có đủ biến thể, trạng thái và trường hợp khó ở trang mẫu:

- Nút và hành động: `@mau.html#nut`
- Ô nhập: `@mau.html#o-nhap`
- Điều hướng: `@mau.html#dieu-huong`
- Thẻ, hàng món, giá: `@mau.html#du-lieu`
- Chờ, tiến độ, trống, lỗi, thông báo: `@mau.html#phan-hoi`
- Giỏ, tìm kiếm, menu, bộ lọc điện thoại, xem nhanh: `@mau.html#lop-phu`

### Quy tắc chung

- Vòng focus dày 2px, màu `ring`, cách phần tử 3px. Trên nền tối thì đổi sang trắng.
- Hộp vừa mở thì con trỏ đứng ở tên hộp (ô tìm kiếm thì ở ô nhập), không ở nút đóng: Safari vẽ vòng focus quanh nút đóng dù khách chỉ chạm.
- Ô nhập có nhãn luôn hiện, gợi ý nằm dưới ô. Lời báo lỗi thay đúng vào dòng gợi ý.
- Đầu trang có tối đa 4 mục ngang: Sản phẩm, Theo phòng, Đang giảm, Hỗ trợ. Các loại hàng nằm trong bảng của mục Sản phẩm. Bảng mở bằng bấm, không chỉ bằng rê chuột, nên dùng được với bàn phím và màn hình cảm ứng.
- Cả thẻ bấm được để xem nhanh, còn tên món là liên kết sang trang sản phẩm.
- Thêm vào giỏ thì nút đổi sang dấu tích, thông báo hiện ở góc và giỏ tăng số. Giỏ không tự mở.
- Bỏ món khỏi giỏ thì hàng đó đổi thành dòng "Hoàn tác".

### Chuyển sang tanstart-kit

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
| `.f input`, `textarea`, `select` | Input, Textarea, NativeSelect | | Cỡ 56px, bo `md` |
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

- Token: `primary-hover`, nhóm `inverse`, `success`, `overlay`, `photo`, `outline-image`, `mark`, bốn tông thương hiệu, `text-title`, `text-heading`, `text-display`, `radius-control`.
- Component: nút thêm có trạng thái đã thêm, giá, chấm chọn màu, ô ảnh màu, bộ tăng giảm số lượng, thẻ món, hình loại, thanh mua dính.
- Lớp tiện ích cho hình cắt `--s-*` và góc nút thu lại khi nhấn.

Lưu ý khi chuyển:

- Button của kit dùng `rounded-lg`. Phải trỏ sang `radius-control`, nếu không nút sẽ có góc của ô ảnh.
- Kit tính bo góc bằng phép nhân từ `--radius`. Thang của shop được ghim từng bậc, nên chép cả các dòng `--radius-*` và nhóm điện thoại.
- Kit dùng phông Inter và có giao diện tối. Đổi phông sang Allo và bỏ khối `.dark`, hoặc thiết kế bản tối trước khi bật.
- `card`, `secondary` và `inverse` có trong token để khớp tên của kit. CSS hiện tại dùng thẳng `background`, `muted` và `foreground`.

## Do's and Don'ts

**Nên**

- Để một nút xanh lớn mỗi màn, cho việc mua.
- Để giá giảm màu xanh, kèm giá cũ gạch ngang và nhãn phần trăm.
- Để khối chạy hết bề ngang có cạnh thẳng, chỉ bo khối thụt vào lề.
- Dùng khối xám cho chỗ chọn đường, nền trắng cho danh sách món.
- Viết lời báo lỗi có cách sửa.
- Dựng ở 1440px trước, rồi xem lại ở 390px và 320px.

**Không nên**

- Thêm mục thứ năm vào đầu trang, hoặc để bảng Sản phẩm chỉ mở khi rê chuột.
- Dùng màu đỏ cho giá hoặc khuyến mãi.
- Bo góc dải thông báo hoặc đầu trang: khối chạy hết bề ngang thì cạnh thẳng.
- Đổi ảnh khi rê chuột, làm ảnh chớp hoặc cho món bay vào giỏ.
- Tự bật popup, thêm video, 3D hoặc công cụ đo.
- Thêm cỡ chữ, cỡ góc hoặc màu ngoài token.
- Dùng góc lớn cho thẻ nhiều thông tin.
- Đổi màu mà không có dấu hiệu nào khác đi kèm.
