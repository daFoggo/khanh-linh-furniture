# Spec: Chặng 1, database, ảnh và dữ liệu mẫu

Status: approved (28/12/2026, chủ dự án giao quyền tự duyệt spec từng chặng). Source: chặng 1 của [bản 1](../2026-12-28-ban-1/spec.md). Record: none

## Intent

Các chặng sau đều đọc và ghi cùng một nơi. Chặng này dựng nơi đó: gói `packages/db` với bảng, cách lưu có lịch sử, một cách tính giá, kho ảnh, và dữ liệu mẫu lấy từ `prototype/`. Khách và người sửa chưa thấy gì mới.

Kit đã được đưa vào, có [hồ sơ riêng](../2026-12-28-nhap-kit/review.md).

## Requirements

1. `pnpm --filter @workspace/db migrate` tạo hoặc nâng cấu trúc từ các tệp SQL được commit. Chạy lại thì không đổi gì. Một tệp hỏng thì cả lượt không để lại gì. Proved by: test chạy hai lần; test với một tệp đúng rồi một tệp hỏng, bảng của tệp đúng cũng không có.
2. App dùng một tài khoản database riêng do lệnh trên tạo: đọc ghi được, không tạo hay sửa bảng, không xóa được món, ảnh, lịch sử, không sửa được lịch sử. Proved by: test `CREATE TABLE`, `DELETE FROM product`, `UPDATE revision` bằng tài khoản đó đều bị từ chối.
3. Mọi cổng trong `compose.yaml` chỉ mở ở `127.0.0.1`. Proved by: test đọc `compose.yaml`.
4. Database tự từ chối dữ liệu sai: giá dưới 1.000 hoặc không chia hết cho 1.000, phần trăm ngoài 1–90, ngày kết thúc trước ngày bắt đầu, đường dẫn trùng, hai màu trùng tên trong một món. Proved by: test ghi thẳng từng trường hợp.
5. Lưu món dựa trên bản cũ bị từ chối và không đổi gì. Hai người lưu cùng lúc thì đúng một người thắng. Proved by: test hai kết nối lưu cùng lúc, lặp 20 lần.
6. Mỗi lần tạo và lưu món ghi một bản lịch sử đầy đủ: thông tin, màu, ảnh, chữ thay ảnh, điểm lấy nét, khung. Khôi phục là một lần lưu mới, khôi phục lại được. Proved by: test sửa, khôi phục, khôi phục lần khôi phục, so từng trường.
7. Đường dẫn món đổi được khi còn nháp, cố định từ lần đăng đầu, kể cả khi khôi phục bản cũ có đường dẫn khác. Mã `KL-0001` suy từ số thứ tự của món, không bao giờ dùng lại. Proved by: test.
8. Giá bán: phần trăm cao nhất trong các đợt đang chạy, làm tròn xuống 1.000đ, không thấp hơn 1.000đ. Đợt chạy từ 0 giờ ngày bắt đầu đến hết 23:59:59 ngày kết thúc, giờ Việt Nam. Proved by: test ở giây trước khi bắt đầu, giây đầu, giây cuối, giây sau; hai đợt chồng nhau; món 2.000đ giảm 90%.
9. Nhận ảnh JPG, PNG, WebP, AVIF tới 25 MB và 100 triệu điểm ảnh. Xét nội dung tệp, không xét tên. Xoay đúng chiều, bỏ mọi thông tin kèm ảnh khỏi bản cho khách. Tạo WebP chất lượng 80 ở các bề rộng 400, 800, 1200, 1600, 2400 nhỏ hơn ảnh gốc, cộng một bản bằng đúng ảnh gốc khi gốc không quá 2400. Giữ nền trong suốt. Bản gốc nằm ở thư mục khách không tải được. Cùng một tệp tải hai lần thì chỉ có một ảnh. Proved by: test với ảnh có EXIF xoay và GPS, ảnh trong suốt, ảnh nhỏ, tệp văn bản đổi đuôi, SVG, ảnh hỏng giữa chừng, tệp quá cỡ, HEIC.
10. Lệnh nhập dữ liệu mẫu đọc `prototype/` và ghi loại, món, màu, ảnh, phòng, đợt giảm giá, câu hỏi, showroom, cài đặt. Chạy khi đã có món thì dừng và không đổi gì. Proved by: test trên database trống, số món và số màu khớp `app.js` và `anh-mon.js`; chạy lần hai bị từ chối.
11. Kết nối tự hồi phục khi Postgres ngắt, tiến trình không chết. Proved by: test ngắt mọi kết nối từ phía Postgres rồi truy vấn lại.
12. Bản production của app đọc được Postgres qua `pg` và xử lý được ảnh bằng `sharp` trong image Docker của kit. Proved by: image tạm có một route thử, chạy cạnh Postgres, ghi lại kết quả; route thử không được commit.

## Design

**Gói `packages/db`.** Mỗi tệp một việc, app nhập đúng tệp cần:

| Tệp                    | Việc                                                                                 |
| ---------------------- | ------------------------------------------------------------------------------------ |
| `schema.server.ts`     | bảng và ràng buộc                                                                    |
| `client.server.ts`     | `createDb(url)`: tối đa 10 kết nối, chờ kết nối 5 giây, câu truy vấn 10 giây         |
| `migrate.server.ts`    | chạy tệp SQL rồi cấp quyền cho tài khoản của app                                     |
| `products.server.ts`   | `createProduct`, `saveProduct`, `restoreProduct`, `readProduct`                      |
| `product.ts`           | khuôn Zod của món và `productCode`; trình duyệt dùng được                            |
| `sale-price.server.ts` | giá bán và phần trăm đang giảm, là biểu thức SQL để lọc và sắp xếp được theo giá bán |
| `photos.server.ts`     | `storePhoto`                                                                         |
| `photo-sizes.ts`       | các bề rộng có sẵn của một ảnh và tên tệp, dùng chung cho nơi ghi và nơi hiện        |
| `settings.ts`          | khuôn Zod của cài đặt                                                                |
| `scripts/`             | lệnh `migrate`, `import-sample`                                                      |

**Bảng của chặng này:** `category`, `product`, `colour`, `photo`, `product_photo`, `room`, `room_product`, `promotion`, `promotion_product`, `faq`, `showroom`, `setting`, `revision`, `user`. `session` vào ở chặng 2, `post` ở chặng 7, `unaccent` ở chặng 3 khi có tìm kiếm.

**Quyền.** Danh sách quyền nằm cạnh lệnh migrate và cấp lại ở mỗi lần chạy. Chỉ cấp xóa ở `colour`, `product_photo`, `room_product`, `promotion_product`, là các bảng con được ghi lại khi lưu. Lịch sử chỉ thêm và đọc.

**Lưu món.** Một transaction: `UPDATE … WHERE id AND version`, không có dòng nào thì trả `"stale"`; ghi lại màu và ảnh của món từ bản vừa lưu; thêm lịch sử. Trong bản lưu, ảnh trỏ tới màu bằng tên màu chứ không bằng id, nên bản lịch sử tự đủ nghĩa.

**Ảnh.** Mã ảnh là 32 ký tự đầu của SHA-256 tệp gốc. `DATA_DIR/originals/<mã>` giữ tệp gốc, `DATA_DIR/photos/<mã>-<rộng>.webp` là bản cho khách. Ghi ra tên tạm rồi đổi tên, ghi xong tệp mới ghi dòng database, nên không có dòng nào trỏ tới tệp thiếu. Loại tệp xét bằng các byte đầu, trước khi `sharp` đọc.

**Lịch sử của phòng, đợt giảm giá, câu hỏi, showroom, cài đặt** làm ở chặng 6 cùng màn sửa của chúng. Trước đó chưa ai sửa được chúng, và dữ liệu mẫu nhập lại được từ đầu.

**Dữ liệu mẫu.** Đọc phần dữ liệu đầu `app.js`, `anh-mon.js`, `phong.js` trong `node:vm`, kiểm bằng Zod; câu hỏi và showroom đọc từ `ho-tro.html`. Số lấy từ cài đặt trong câu trả lời giữ dạng `{coc}`, `{xa}`. Món đang giảm được gom theo phần trăm, mỗi mức một đợt, chạy 30 ngày từ ngày nhập để trang giảm giá luôn có hàng khi thử. Nhãn ảnh như "Mặt sau" vào chữ thay ảnh.

**Test** chạy trên Postgres thật từ `compose.yaml`, mỗi tệp test một database riêng, xóa khi xong. `pnpm test` cần `docker compose up -d --wait postgres` trước; CI cũng vậy.

**Dockerfile** thêm đích `ops` chứa lệnh migrate; đích mặc định vẫn là app.

## Approaches considered

- **Tài khoản và quyền do lệnh migrate cấp (chọn)** so với script khởi tạo của image Postgres: script đó chỉ chạy khi ổ dữ liệu còn trống, nên bảng thêm sau không có quyền đúng.
- **Ghi lại màu và ảnh từ bản lưu (chọn)** so với cập nhật theo id: ngắn hơn, và khôi phục một màu đã xóa không cần id cũ. Không bảng nào khác trỏ tới id của màu.
- **Ngày kiểu `date` theo giờ Việt Nam (chọn)** so với thời điểm: người sửa chọn ngày, không có chỗ nào phải đổi múi giờ sai.
- **`drizzle-kit generate` sinh SQL (chọn)** so với viết tay: khuôn TypeScript và SQL không lệch nhau.

## Safe because

- Một câu `UPDATE` có điều kiện `version` khóa dòng, người đến sau xét lại điều kiện rồi không thấy dòng nào: `unproven`, kiểm bằng test ở mục 5.
- `pg` đọc được database trong bản production của kit: `unproven`, kiểm bằng mục 12.
- `sharp` chạy trong image Alpine, Node 26: `unproven`, kiểm bằng mục 12.
- `drizzle-orm` gói mọi tệp SQL đang chờ vào một transaction: `unproven`, kiểm bằng mục 1.
- Ai có thể lạm dụng: chưa có đường nào từ ngoài vào gói này. Tệp ảnh độc hại là đầu vào không tin được đầu tiên, chặn ở mục 9 bằng loại tệp, dung lượng và số điểm ảnh.

## Areas of concern

- Từ chặng này `pnpm test` cần Docker. Máy không bật Docker thì test của `packages/db` báo lỗi kết nối.
- Ảnh gốc giữ cả vị trí GPS. Thư mục đó không được phục vụ cho ai.
- Ảnh tách nền của prototype chỉ rộng 1000px và đã nén một lần; nhập vào sẽ nén thêm lần nữa. Chỉ là ảnh mẫu.
- Hai món dùng chung một tệp ảnh thì chung một dòng `photo`; chữ thay ảnh và điểm lấy nét nằm ở `product_photo` nên không lẫn.

## Fresh read

`not run` ở chặng này: spec bản 1 đã được đọc riêng một lần, và R1 đọc spec này cùng với mã.

Different from what the owner asked: nothing. Khác spec bản 1: mã món suy từ số thứ tự thay vì một cột riêng; ngày giảm giá là kiểu `date` thay vì `timestamptz`, và cho phép đợt một ngày; màu được ghi lại mỗi lần lưu thay vì cập nhật theo id; phòng có thêm danh sách món gợi ý ngoài ảnh, vì trang phòng của prototype có.
