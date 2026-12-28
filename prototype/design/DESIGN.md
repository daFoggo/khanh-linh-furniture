---
version: alpha
name: Khánh Linh
description: Hệ thiết kế cho web bán nội thất Khánh Linh. Nền trắng, chữ mực, một màu xanh để mua, bốn tông nhạt và hình cắt để chọn loại.
---

# Khánh Linh

Tài liệu này nói **vì sao** và **khi nào**. Phần còn lại mỗi thứ có một chỗ:

- Giá trị của token, gồm cả bản điện thoại: `@src/theme.css`. Ở đây chỉ gọi tên.
- Component có sẵn và cách viết: `@COMPONENTS.md`.
- Component chạy thật, đủ trạng thái: `@mau.html`.

Mọi giá trị lấy từ thang mặc định của Tailwind v4. Thiếu một cỡ thì chọn bậc gần nhất, không viết số riêng. Vài giá trị Tailwind không có (mốc `xs`, mốc chiều cao, đường cong lò xo) nằm trong `@src/theme.css`, mỗi giá trị kèm lý do.

Sửa trong `src/`, rồi chạy `node tools/build.mjs` và `node tools/test-design.mjs`.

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

Nền trắng `background`, chữ mực `foreground`, chữ phụ `muted-foreground`. Mọi màu là một bậc trong bảng màu Tailwind: xám lấy từ `zinc`, xanh từ `blue`. Màu có việc rõ ràng, không dùng để trang trí chung chung.

- **Xanh `primary`** (rê chuột: `primary-hover`, nhấn: `primary-active`, chữ trên nền xanh: `primary-foreground`) chỉ dành cho mua và giảm giá: nút mua, nút thêm khi rê, giá đã giảm, nhãn phần trăm, số trên giỏ. Mỗi màn chỉ có một nút xanh lớn.
- **Mực `inverse`** cho nút chính không phải mua, chip đang chọn, thông báo và chân trang. Trên nền này, chữ phụ là `inverse-muted`, nền khi rê là `inverse-hover`, đường kẻ là `inverse-border`.
- **Xám `muted`** cho khối để chọn đường (hàng loại, hàng phòng), ô ảnh món và chip. Danh sách món nằm trên nền trắng. Nền đậm hơn một bậc khi rê là `accent`.
- **Nền nổi `popover`** cho hộp thoại và bảng Sản phẩm.
- **`photo`** là nền chờ dưới ảnh căn phòng, **`mark`** là hình vàng trong logo. Không dùng ở chỗ khác.
- **Đỏ `destructive`** chỉ cho lỗi. Không dùng cho giá.
- **Đỏ ấm `like`** chỉ cho món đã lưu: trái tim đã bấm và số trên icon Đã lưu. Tim chưa lưu là nét mực.
- **Xanh lá `success`** chỉ cho chấm "Đang mở cửa".
- **Bốn tông `sky`, `blush`, `butter`, `leaf`** gắn với loại hàng, từng bước đặt hàng và khối giảm giá. Bậc nền cho khối lớn, bậc 2 cho hình, bậc 3 khi rê hoặc chọn. Chữ trên cả bốn tông luôn là chữ mực. `butter` còn là nền của lời nhắn cho khách (không phải lỗi).

Chữ cần tương phản từ 4,5; viền ô nhập, vòng focus và chấm trạng thái cần từ 3. Trang mẫu đo trực tiếp từng cặp ở `@mau.html#mau-sac`. `border` chỉ để kẻ hàng, không đủ đậm để làm viền ô nhập: ô nhập dùng `input`.

Không để màu làm dấu hiệu duy nhất. Màu đang chọn có thêm vòng và dấu tích hoặc dấu bỏ, giá giảm có giá cũ gạch ngang, lỗi có chữ.

## Typography

Một phông Allo cho mọi chữ. Thứ bậc đến từ cỡ và độ đậm.

Token cỡ chữ tên là `text-*`. `display`, `heading` và `title` là vai trò: mỗi mốc màn hình trỏ sang một bậc khác của Tailwind. Các cỡ còn lại giữ nguyên. Ba cỡ lớn đi với `leading-tight`, chữ ngắn với `leading-snug`, đoạn văn với `leading-normal`.

| Token | Dùng cho |
|---|---|
| `display` | Tên trang ở trang chủ, đặt hàng, hỗ trợ |
| `heading` | Tên khối |
| `title` | Tên món ở trang sản phẩm, tên bước đặt hàng |
| `3xl` | Giá ở khối mua, tên hộp |
| `2xl` | Thành tiền, tiêu đề nhỏ |
| `lg` | Tên món và giá trong lưới |
| `base` | Chữ thường, nút |
| `sm` | Chất liệu, gợi ý, chip |
| `xs` | Nhãn nhỏ |

Giá, số lượng và ngày dùng số cùng bề rộng (`tabular-nums`). Đoạn văn dài tối đa 65 ký tự (`max-w-prose`). Trang vẫn dùng được khi phóng chữ 200%, nên kích thước ô chữ dùng `min-height`, không dùng `height`.

## Layout

Mọi khối thẳng theo một lề `pad`. Màn hình rất rộng thì lề tự rộng ra để nội dung không rộng quá mốc `2xl`. Lề cũng nhường chỗ cho tai thỏ của điện thoại.

Mép trang bằng nhau: khoảng dưới đầu trang và khoảng dưới chân trang đều là `top`, bằng `pad` ở cỡ thường. Đệm của một khối bằng nhau cả bốn phía, mỗi cấp lồng nhau một mức, không đặt số riêng cho từng trang. Ngoại lệ: dải cuộn ngang, chỗ chừa cho ảnh, vùng an toàn của điện thoại.

Các nút menu cạnh nhau cách `gap-1` để nền của nút đang chọn và nút đang trỏ không dính nhau.

| Token | Dùng cho |
|---|---|
| `pad` | Lề ngoài của mọi khối |
| `inset` | Đệm khối lớn có nền |
| `inset-sm` | Đệm thẻ, cột hẹp, hộp thoại |
| `bleed` | Đệm khối chỉ chứa lưới ô. Ở điện thoại nhỏ hơn `inset`, vì mỗi ô đã có đệm riêng |
| `gap` | Khe giữa các ô trong lưới |
| `head` | Chiều cao đầu trang |
| `top` | Khoảng hở dưới đầu trang |
| `sec` | Khoảng giữa hai khối |

- Lưới món có bốn cột ở máy tính, hai cột ở điện thoại. Món rộng như sofa chiếm hai cột.
- Các ô trong một hàng cao bằng nhau, giá nằm cùng một dòng.
- Mốc màn hình là mốc của Tailwind. Dưới `md` là điện thoại, dưới `xl` thì đầu trang gọn lại. Token viết cho điện thoại trước rồi tăng từ `md`; component viết cho máy tính, thu gọn bằng `(width < theme(--breakpoint-md))`.
- Vùng bấm nhỏ nhất là 44px (`size-11`).
- Hàng nút ở đáy hộp: hai nút cùng cao, cách nhau `gap-3`, nút phụ (viền) một phần và nút chính hai phần. Nút phụ không có việc để làm thì ẩn, nút chính rộng hết hàng. Không đặt liên kết chữ sát nút tô nền; cạnh chip thì cách `gap-4`.
- Tên khối trong trang không lớn hơn tên trang.
- Bảng rộng cuộn trong khung của nó. Trang không cuộn ngang, kể cả ở 320px.

### CSS hiện đại

- Khoảng cách viết `--spacing(4)`, cỡ chữ `var(--text-sm)`, góc `var(--radius-card)`. Số `px` chỉ dành cho nét 1, 2, 4px của viền và vòng focus.
- Mốc màn hình viết `(width >= theme(--breakpoint-md))`. Trong HTML thì dùng tiền tố `md:`.
- Chiều cao theo màn hình dùng `svh`, không dùng `vh`: thanh địa chỉ điện thoại không che mất nội dung.
- Cỡ chữ tính bằng `rem`, bậc khoảng cách tính bằng px. Khách phóng chữ 200% thì chữ to lên, lề và ảnh giữ nguyên, trang không tràn. Tên hiệu và số trên icon là hình, nên đo bằng `--spacing()`; nhãn phần trăm đo bằng `em` để hình to theo chữ.
- Đoạn văn dùng `text-wrap: pretty`, tiêu đề dùng `balance`.
- Dải vuốt ngang nằm trong khối thì mờ mép ở phía còn nội dung (`.sp-views`, `.sp-tones`). Dải có nền riêng hoặc chạm mép màn hình thì để món kế tiếp ló ra.
- Tính năng chưa phổ biến (`corner-shape`, `sibling-index()`, `field-sizing`, `scroll()`) chỉ làm đẹp thêm: trình duyệt chưa có thì vẫn dùng bình thường.
- Không dùng hiệu ứng chuyển giữa hai trang: đã quay thử, đầu trang nháy trắng 4 đến 5 khung hình.

## Elevation & Depth

Khối phân biệt bằng nền và khoảng trống, không bằng bóng.

- `shadow-2xl` chỉ dùng cho thứ nổi trên nội dung đang cuộn: bảng Sản phẩm ở đầu trang và thanh lọc trên điện thoại.
- Hộp thoại nổi nhờ lớp phủ `overlay`.
- Đầu trang và thanh mua dính có một đường `border`.
- Ảnh có viền trong mờ `outline-image` để món màu sáng không chìm vào nền.

## Shapes

Token góc bo tên là `radius-*`. Bốn vai trò dưới đây trỏ sang bậc của Tailwind; điện thoại nhỏ hơn một bậc, trừ nút.

| Token | Dùng cho |
|---|---|
| `lg` | Nút lúc đang nhấn, nhãn nhỏ trên ảnh |
| `xl` | Ảnh nhỏ, ô nhập, lời nhắn trong hộp |
| `radius-tile` | Ô ảnh món, ô chọn |
| `radius-card` | Khung, thẻ lớn |
| `radius-panel` | Hộp thoại, sheet, khối lớn thụt vào lề |
| `radius-control` | Nút, chip, nút icon, ô tìm kiếm |
| `radius-full` | Chấm màu, liên kết bỏ qua |

- Khối chạy hết bề ngang màn hình (dải thông báo, đầu trang) có cạnh thẳng. Chân trang là khối thụt vào lề: mép ngoài ở `--pad`, bo `radius-panel` cả bốn góc. Chỉ khối thụt vào lề mới bo góc.
- Sheet dính đáy màn hình chỉ bo hai góc trên.
- Góc lồng nhau: bo ngoài bằng bo trong cộng khoảng đệm, áp dụng khi đệm tới `p-6`. Đệm lớn hơn thì hai góc độc lập.
- Thẻ có nhiều thông tin không dùng góc lớn.
- Không tự thêm cỡ ngoài thang.
- `radius-control` bằng nửa chiều cao nút 48px (`h-12`), nên nút giữ dáng viên thuốc.

Hình cắt (`shapes/shapes.css`) là dấu riêng của shop: sofa là cookie4, ghế là clover, bàn là circle, giường là pentagon, tủ là gem, đèn là flower, bán chạy là sunny, nhãn góc ảnh (giảm giá, Mới) là cookie12, dấu tích là cookie9. Các hình có cùng số điểm nên biến được sang nhau. Mỗi hình giữ một nghĩa, không dùng để trang trí nền. Xem `@mau.html#hinh`.

Khung lớn dùng `corner` cho `corner-shape`: góc cong mềm dần vào cạnh. Nút dáng viên thuốc và chấm tròn giữ góc tròn thường.

Nét icon dày 2, icon từ 16px trở xuống dày 3 để không bị mảnh.

## Motion & Micro-interaction

Chuyển động ngắn và chỉ để trả lời thao tác của khách.

| Việc | Thời lượng | Đường cong |
|---|---|---|
| Đổi nền, độ mờ khi rê | `duration-fast` | `ease-out` |
| Góc nút thu về `radius-lg` khi nhấn | `duration-base` | `ease-out` |
| Dấu tích hiện ra | `duration-slow` | `ease-bouncy` |
| Hình của loại hàng biến dạng khi rê | `duration-slow` | `ease-springy` |
| Thông báo, thanh mua, câu hỏi gập mở | `duration-base` | `ease-out` |
| Hộp thoại mở | `duration-slow` | `ease-out` |
| Hộp thoại đóng, nhanh hơn lúc mở | `duration-exit` | `ease-out` |

- Ảnh đứng yên khi rê chuột. Đổi ảnh thì ảnh cũ giữ nguyên tới khi ảnh mới tải xong.
- Ảnh phòng ở trang chủ kéo ngang được: dải chạy trễ theo tay, ảnh trôi ngược 35% trong khung (`drift`). Đứng yên thì ảnh đúng chỗ cũ. Chỉ dùng cho ảnh phòng, không dùng cho lưới món hay ảnh ở trang món, vì khách cần nhìn món đứng yên để so.
- Dấu chờ theo loading indicator của Material 3, dùng cho lần chờ dưới 5 giây: qua năm hình của shop, mỗi hình 650 ms, xoay đều 50° và nảy thêm 90° bằng `ease-springy`. Chỉ hiện khi quá 400 ms, để lần tải nhanh không bị nháy.
- Thanh tiến độ dạng sóng (`.tien-do`) chỉ dùng khi có con số thật để đo, hiện là mức miễn phí giao trong giỏ. Sóng đứng yên, chỉ dài ra khi số tiền đổi; đủ mức thì duỗi thẳng và có dấu tích. Luôn có câu chữ nói cùng con số. Màu mực, không dùng xanh.
- Nút đang chờ: có icon thì dấu chờ thay đúng chỗ icon, không có thì đứng trước chữ. Cả hai cách `gap-2` với chữ, đệm hai bên bằng nhau, bề rộng và chiều cao đứng yên, nút vẫn nhận focus và không nhận thêm lần bấm.
- Hiệu ứng rê chỉ chạy trên máy có chuột (`hover: hover` và `pointer: fine`).
- Khi khách tắt chuyển động trong máy, hình và hộp thoại đổi ngay.

Khi nào nút đổi hình:

| Loại nút | Khi nhấn | Ví dụ |
|---|---|---|
| Bấm một lần rồi sang việc khác | Góc thu về `radius-lg`, nút lớn về `radius-xl` | Đặt hàng, Thêm vào giỏ, mở menu, đóng hộp |
| Chọn, bật tắt | Hình hay màu đổi và giữ nguyên khi đang chọn | Loại hàng, màu, bộ lọc, lưu món |
| Bấm liền nhiều lần | Chỉ đổi màu nền, góc đứng yên | Nút − và + số lượng, nút + trên thẻ và trong hộp |

`ease-bouncy` và `ease-springy` là đường cong lò xo thật viết bằng `linear()`. `ease-bouncy` vượt đích khoảng 5%, dùng cho góc thẻ, ô ảnh và hình. Nút tròn đổi góc bằng `ease-out`: góc đã tròn hết cỡ thì phần vượt đích không thấy được, chỉ thấy khựng. `ease-springy` vượt khoảng 16%, chỉ dùng cho hình của loại và dấu chờ.

## Voice & Content Strategy

- **Giọng:** rõ, gần, ngắn. Nói việc và con số, không dùng lời quảng cáo hay dấu chấm than.
- **Viết hoa:** chỉ viết hoa chữ đầu câu và tên riêng.
- **Tên gọi:** dùng "món", "giỏ", "đặt hàng", "đặt cọc", "giao và lắp". Gọi khách là "bạn", gọi mình là "shop".
- **Nút:** động từ nói đúng việc sẽ xảy ra, như "Thêm vào giỏ", "Xem tất cả sản phẩm". Không viết "Khám phá ngay" hay "Gửi".
- **Trống:** một câu nói chỗ này để làm gì, rồi một lối đi tiếp. Ví dụ: "Giỏ đang trống. Món bạn thêm sẽ nằm ở đây."
- **Lỗi:** nói sai ở đâu và cần gì, đặt ngay dưới ô. Ví dụ: "Số di động có 10 chữ số, đang có 6".
- **Đang chờ:** giữ nguyên chữ trên nút. Trình đọc màn hình nghe một câu báo, như "Đang gửi đơn".
- **Số và ngày:** `16.900.000 ₫`, `Rộng 50 × sâu 52 × cao 80 cm`, `thứ Hai 28/12`, `2 đến 4 ngày`. Giá viết đủ số, không viết "16,9 triệu".

Giá, địa chỉ, số điện thoại và chính sách trên bản này là dữ liệu mẫu. Thay bằng dữ liệu thật trước khi mở bán.

## Components

Danh sách, cách viết và khi nào dùng: `@COMPONENTS.md`.

### Quy tắc chung

- Vòng focus dày 2px, màu `ring`, cách phần tử 2px. Trên nền tối thì đổi sang trắng.
- Hộp vừa mở thì con trỏ đứng ở tên hộp (ô tìm kiếm thì ở ô nhập), không ở nút đóng: Safari vẽ vòng focus quanh nút đóng dù khách chỉ chạm.
- Ô nhập có nhãn luôn hiện, gợi ý nằm dưới ô. Lời báo lỗi thay đúng vào dòng gợi ý.
- Đầu trang có tối đa 4 mục ngang: Sản phẩm, Theo phòng, Đang giảm, Hỗ trợ. Các loại hàng nằm trong bảng của mục Sản phẩm. Bảng mở bằng bấm, không chỉ bằng rê chuột, nên dùng được với bàn phím và màn hình cảm ứng.
- Cả thẻ bấm được để xem nhanh, còn tên món là liên kết sang trang sản phẩm.
- Thêm vào giỏ thì nút đổi sang dấu tích, thông báo hiện ở góc và giỏ tăng số. Giỏ không tự mở.
- Bỏ món khỏi giỏ thì hàng đó đổi thành dòng "Hoàn tác".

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
- Viết số riêng cho cỡ chữ, góc, khoảng cách, màu hoặc thời lượng. Chỉ dùng bậc của Tailwind.
- Gọi thẳng màu của bảng Tailwind (`blue-700`, `bg-red-100`) trong component. Gọi vai trò: `var(--primary)`, `bg-primary`.
- Dùng góc lớn cho thẻ nhiều thông tin.
- Đổi màu mà không có dấu hiệu nào khác đi kèm.
