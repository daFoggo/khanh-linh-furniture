# Sơ đồ trang

Trang chủ thôi gom hết mọi thứ. Có 6 loại trang, nằm trong `design/`, chung phong cách trang chủ đã duyệt.

| Trang | Đường dẫn | Có gì |
|---|---|---|
| Trang chủ | `index.html` | Ảnh mở đầu, hàng danh mục shape (là liên kết), 8 món bán chạy, 3 món giảm giá, mua theo phòng, một dải ngắn về giao hàng và showroom |
| Danh mục | `danh-muc.html?loai=sofa` | Hàng shape ở trên, lọc màu và giá, sắp xếp, lưới. Một mẫu cho mọi loại |
| Theo phòng | `phong.html?phong=khach` | `khach`, `an`, `ngu`, `lam-viec`. Ảnh phòng và các món trong đó |
| Sản phẩm | `san-pham.html?mon=<mã>` | Ảnh, giá, màu, kích thước, ngày giao, cọc, bảo hành, nút mua, hỏi Zalo |
| Thanh toán | `thanh-toan.html` | Một trang. Giỏ vẫn trượt ra từ cạnh |
| Hỗ trợ và showroom | `ho-tro.html#giao-hang`, `#bao-hanh`, `#doi-tra`, `#hoi-dap`, `#showroom` | Chính sách đầy đủ, hỏi đáp, hai showroom, Zalo |

Chưa làm: blog, so sánh, tài khoản, trang giới thiệu.

## Đường dẫn danh mục
- `?loai=` nhận khóa trong `CATS`, thêm `tat-ca`, `giam`, `da-luu`. `?tim=<chữ>` là kết quả tìm kiếm.
- Màu, khoảng giá, cách sắp xếp cũng nằm trên đường dẫn (`mau`, `gia`, `xep`). Tải lại, gửi link và nút Back phải ra đúng màn hình đó, đúng chỗ đang cuộn.
- Đầu trang gom sáu loại vào nút "Sản phẩm", mở bảng nhỏ có shape. Trang đang xem được đánh dấu.

## Chung
- Shape: rê chuột ở trang chủ thì biến hình rồi mở trang danh mục; ở trang danh mục, chọn loại thì biến hình tại chỗ, lưới đổi mà không tải lại trang.
- **Không chớp:** ảnh giải mã xong mới thay, không mờ đi rồi hiện lại, không tự đổi ảnh khi rê chuột, chuyển trang không nháy trắng hay nhảy bố cục.
- Đầu trang, chân trang, giỏ, menu, tìm kiếm phải giống hệt nhau trên mọi trang. Bản gốc nằm ở `index.html`.
- Chính sách lấy từ `RULE` trong `app.js`, không gõ lại số.
- Mỗi trang có một việc chính và một nút xanh chính. Trang nào cũng về được trang chủ và danh mục.

## Chính sách mẫu
Khai báo một chỗ: `RULE` trong `design/app.js`. Đây là số liệu mẫu, thay trước khi mở bán.

| Việc | Giá trị mẫu |
|---|---|
| Cọc | 30% mọi đơn, trả nốt khi nhận. Hủy trước khi hàng rời kho: hoàn đủ cọc |
| Giao và lắp nội thành Hà Nội, TP.HCM | Miễn phí từ 5.000.000 ₫; dưới mức đó 200.000 ₫ mỗi đơn, đã gồm lắp |
| Nơi khác | 5 đến 8 ngày làm việc, báo phí trước khi giao |
| Ngày nhận nội thành | 2 đến 4 ngày làm việc. Giao thứ Hai đến thứ Bảy. Đặt sau 16:00 tính từ ngày hôm sau |
| Ngày nghỉ | Chủ nhật, 1/1, Tết 3/2 đến 11/2/2027, 30/4, 1/5, 2/9 |
| Bảo hành | Khung và gỗ 24 tháng; vải, da, nệm, đèn 12 tháng |
| Đổi trả | 7 ngày nếu hàng lỗi hoặc không đúng mẫu, shop chịu phí chở |
| Giường | Chưa gồm nệm; ghi cỡ nệm hợp với khung theo kích thước của món |
