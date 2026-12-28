# Sơ đồ trang

Web có 6 loại trang, nằm trong `design/`.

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
- Đầu trang gom tám hình loại vào nút "Sản phẩm", mở bảng nhỏ có shape. Trang đang xem được đánh dấu.

## Chung
- Shape: rê chuột ở trang chủ thì biến hình rồi mở trang danh mục; ở trang danh mục, chọn loại thì biến hình tại chỗ, lưới đổi mà không tải lại trang.
- **Không chớp:** ảnh giải mã xong mới thay, không mờ đi rồi hiện lại, không tự đổi ảnh khi rê chuột, chuyển trang không nháy trắng hay nhảy bố cục.
- Đầu trang, chân trang, giỏ, menu, tìm kiếm phải giống hệt nhau trên mọi trang. Bản gốc nằm ở `index.html`.
- Chính sách lấy từ `RULE` trong `app.js`, không gõ lại số.
- Mỗi trang có một việc chính và một nút xanh chính. Trang nào cũng về được trang chủ và danh mục.

## Chính sách mẫu
Con số khai báo một chỗ: `RULE` trong `design/app.js` (cọc, phí giao, ngày giao, bảo hành, đổi trả, ngày nghỉ). Đây là số liệu mẫu, thay trước khi mở bán. Phần không phải con số:

- Cọc áp dụng cho mọi đơn, trả nốt khi nhận. Hủy trước khi hàng rời kho thì hoàn đủ cọc.
- Nội thành Hà Nội, TP.HCM: phí giao đã gồm lắp. Nơi khác báo phí trước khi giao.
- Đổi trả khi hàng lỗi hoặc không đúng mẫu, shop chịu phí chở.
- Giường chưa gồm nệm; ghi cỡ nệm hợp với khung theo kích thước của món.
