# Spec: Chặng 1, database, ảnh và dữ liệu mẫu

Status: approved (28/12/2026, chủ dự án giao quyền tự duyệt spec từng chặng). Source: chặng 1 của [bản 1](../2026-12-28-ban-1/spec.md). Record: none

## Intent

Các chặng sau đều đọc và ghi cùng một nơi. Chặng này dựng nơi đó: gói `packages/db` với bảng, cách lưu có lịch sử, một cách tính giá, kho ảnh, và dữ liệu mẫu lấy từ `prototype/`. Khách và người sửa chưa thấy gì mới.

Kit đã được đưa vào, có [hồ sơ riêng](../2026-12-28-nhap-kit/review.md).

## Requirements

1. `pnpm --filter @workspace/db migrate` tạo hoặc nâng cấu trúc từ các tệp SQL được commit. Chạy lại thì không đổi gì. Một tệp hỏng thì cả lượt không để lại gì. Proved by: test chạy hai lần; test với một tệp đúng rồi một tệp hỏng, bảng của tệp đúng cũng không có.
2. App dùng một tài khoản database riêng do lệnh trên tạo: đọc ghi được, không tạo hay sửa bảng, không xóa được món, ảnh, lịch sử, không sửa được lịch sử. Proved by: test `CREATE TABLE`, `DELETE FROM product`, `UPDATE revision` bằng tài khoản đó đều bị từ chối.
3. Mọi cổng trong `compose.yaml` chỉ mở ở `127.0.0.1`. Proved by: test đọc `compose.yaml`.
4. Database tự từ chối dữ liệu sai: phiên bản hay ảnh trỏ tới màu, cỡ của món khác, hàng đặt làm thiếu số ngày, giá dưới 1.000 hoặc không chia hết cho 1.000, phần trăm ngoài 1–90, ngày kết thúc trước ngày bắt đầu, đường dẫn trùng, hai màu hay hai cỡ trùng tên trong một món, hai phiên bản trùng cặp màu và cỡ. Proved by: test ghi thẳng từng trường hợp.
5. Lưu món dựa trên bản cũ bị từ chối và không đổi gì. Hai người lưu cùng lúc thì đúng một người thắng. Proved by: test hai kết nối lưu cùng lúc, lặp 20 lần.
6. Mỗi lần tạo và lưu món ghi một bản lịch sử đầy đủ: thông tin, màu, cỡ, phiên bản, ảnh, chữ thay ảnh, điểm lấy nét, khung. Khôi phục là một lần lưu mới, khôi phục lại được. Proved by: test sửa, khôi phục, khôi phục lần khôi phục, so từng trường. Màu, cỡ, phiên bản còn lại sau khi sửa giữ nguyên id, kể cả khi đổi tên hay đổi giá; bản đã bỏ được tạo lại khi khôi phục.
7. Đường dẫn món đổi được khi còn nháp, cố định từ lần đăng đầu. Khôi phục bản cũ luôn giữ đường dẫn món đang có, kể cả với món nháp. Lưu hay tạo với đường dẫn của món khác thì trả `"slug-taken"` và không đổi gì. Món đã đăng mà không còn ảnh chính thì trả `"no-main-photo"` và không đổi gì; món nháp thì được. Mã `KL-0001` suy từ số thứ tự của món, không bao giờ dùng lại. Proved by: test.
8. Giá bán của từng phiên bản: phần trăm cao nhất trong các đợt đang chạy và không bị ẩn, làm tròn xuống 1.000đ, không thấp hơn 1.000đ. Đợt chạy từ 0 giờ ngày bắt đầu đến hết 23:59:59 ngày kết thúc, giờ Việt Nam. Proved by: test ở giây trước khi bắt đầu, giây đầu, giây cuối, giây sau; hai đợt chồng nhau; món 2.000đ giảm 90%.
9. Nhận ảnh JPG, PNG, WebP, AVIF tới 25 MB và 100 triệu điểm ảnh. Xét nội dung tệp, không xét tên. Xoay đúng chiều, bỏ mọi thông tin kèm ảnh khỏi bản cho khách. Tạo WebP chất lượng 80 ở các bề rộng 400, 800, 1200, 1600, 2400 nhỏ hơn ảnh gốc, cộng một bản bằng đúng ảnh gốc khi gốc không quá 2400. Giữ nền trong suốt. Bản gốc nằm ở thư mục khách không tải được. Cùng một tệp tải hai lần thì chỉ có một ảnh. Proved by: test với ảnh có EXIF xoay và GPS, ảnh trong suốt, ảnh nhỏ, tệp văn bản đổi đuôi, SVG, ảnh hỏng giữa chừng, tệp quá cỡ, HEIC.
10. Lệnh nhập dữ liệu mẫu đọc `prototype/` và ghi loại, món, màu, ảnh, phòng, đợt giảm giá, câu hỏi, showroom, cài đặt. Chạy khi đã có món thì dừng và không đổi gì. Proved by: test trên database trống, số món, màu, phiên bản khớp `app.js` và `anh-mon.js`; chạy lần hai bị từ chối.
11. Kết nối tự hồi phục khi Postgres ngắt, tiến trình không chết. Lượt lưu đang dở thì báo lỗi và không để lại gì. Proved by: test ngắt mọi kết nối từ phía Postgres, cả lúc rảnh lẫn giữa một transaction, rồi truy vấn lại.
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

**Bảng của chặng này:** `category`, `product`, `colour`, `size`, `variant`, `photo`, `product_photo`, `room`, `room_product`, `promotion`, `promotion_product`, `faq`, `showroom`, `setting`, `revision`, `user`. `session` vào ở chặng 2, `post` ở chặng 7, `unaccent` ở chặng 3 khi có tìm kiếm.

**Quyền.** Danh sách quyền nằm cạnh lệnh migrate và cấp lại ở mỗi lần chạy. Chỉ cấp xóa ở `colour`, `size`, `variant`, `product_photo`, `room_product`, `promotion_product`, là các bảng con của món, phòng và đợt giảm giá. Lịch sử chỉ thêm và đọc.

**Lưu món.** Một transaction: `SELECT … WHERE id AND version FOR UPDATE`, không có dòng nào thì trả `"stale"`; dòng đã khóa cho biết món đăng chưa; cập nhật màu và cỡ theo id, thêm dòng mới, bỏ dòng không còn; phiên bản nhận ra nhau bằng cặp màu và cỡ; ảnh thì ghi lại cả danh sách vì không gì trỏ tới dòng đó. Trong bản lưu, phiên bản và ảnh trỏ tới màu, cỡ bằng tên, nên bản lịch sử tự đủ nghĩa kể cả khi id cũ đã mất.

**Ảnh.** Mã ảnh là 32 ký tự đầu của SHA-256 tệp gốc. `DATA_DIR/originals/<mã>` giữ tệp gốc, `DATA_DIR/photos/<mã>-<rộng>.webp` là bản cho khách. Ghi ra tên tạm rồi đổi tên, ghi xong tệp mới ghi dòng database, nên không có dòng nào trỏ tới tệp thiếu. Loại tệp xét bằng các byte đầu, trước khi `sharp` đọc.

**Lịch sử của phòng, đợt giảm giá, câu hỏi, showroom, cài đặt** làm ở chặng 6 cùng màn sửa của chúng. Trước đó chưa ai sửa được chúng, và dữ liệu mẫu nhập lại được từ đầu.

**Dữ liệu mẫu.** Đọc phần dữ liệu đầu `app.js`, `anh-mon.js`, `phong.js` trong `node:vm`, kiểm bằng Zod; câu hỏi và showroom đọc từ `ho-tro.html`. Số lấy từ cài đặt trong câu trả lời giữ dạng dấu: `{coc}` là `policy.depositPercent` kèm "%", `{xa}` là `policy.farDays` viết thành "5 đến 8". Trang nào hiện câu trả lời thì thay hai dấu này. Món đang giảm được gom theo phần trăm, mỗi mức một đợt, chạy 30 ngày từ ngày nhập để trang giảm giá luôn có hàng khi thử. Nhãn ảnh như "Mặt sau" vào chữ thay ảnh.

**Test** chạy trên Postgres thật từ `compose.yaml`, mỗi tệp test một database riêng, xóa khi xong. `pnpm test` cần `docker compose up -d --wait postgres` trước; CI cũng vậy.

**Dockerfile** thêm đích `ops` chứa lệnh migrate; đích mặc định vẫn là app.

## Approaches considered

- **Tài khoản và quyền do lệnh migrate cấp (chọn)** so với script khởi tạo của image Postgres: script đó chỉ chạy khi ổ dữ liệu còn trống, nên bảng thêm sau không có quyền đúng.
- **Giữ id của màu, cỡ, phiên bản khi lưu (chọn)** so với xóa rồi tạo lại: dài hơn, nhưng đơn hàng và tồn kho sau này cần id ổn định.
- **Ngày kiểu `date` theo giờ Việt Nam (chọn)** so với thời điểm: người sửa chọn ngày, không có chỗ nào phải đổi múi giờ sai.
- **`drizzle-kit generate` sinh SQL (chọn)** so với viết tay: khuôn TypeScript và SQL không lệch nhau.

## Safe because

- Câu `SELECT … FOR UPDATE` có điều kiện `version` khóa dòng, người đến sau xét lại điều kiện rồi không thấy dòng nào. Đã chạy: hai lượt lưu cùng lúc, lặp 20 lần, mỗi lần đúng một người thắng (`products.test.ts`).
- `pg` đọc được database trong bản production của kit. Đã chạy trong image, đọc được Postgres 18.7.
- `sharp` chạy trong image Alpine, Node 26, khi app để `sharp` ngoài bundle (`docs/database.md`); không cấu hình thì image không nạp được. App đầu tiên dùng ảnh phải mang cấu hình này theo.
- `drizzle-orm` gói mọi tệp SQL đang chờ vào một transaction. Đã chạy: tệp sau hỏng thì bảng của tệp trước cũng không có (`migrate.test.ts`).
- Ai có thể lạm dụng: chưa có đường nào từ ngoài vào gói này. Tệp ảnh độc hại là đầu vào không tin được đầu tiên, chặn ở mục 9 bằng loại tệp, dung lượng và số điểm ảnh.

## Areas of concern

- Từ chặng này `pnpm test` cần Docker. Máy không bật Docker thì test của `packages/db` báo lỗi kết nối.
- Ảnh gốc giữ cả vị trí GPS. Thư mục đó không được phục vụ cho ai.
- Ảnh tách nền của prototype chỉ rộng 1000px và đã nén một lần; nhập vào sẽ nén thêm lần nữa. Chỉ là ảnh mẫu.
- Hai món dùng chung một tệp ảnh thì chung một dòng `photo`; chữ thay ảnh và điểm lấy nét nằm ở `product_photo` nên không lẫn.

## Fresh read

Spec bản 1 đã được đọc riêng lượt hai cùng ngày, và lượt đó so cả spec này: nó bắt được chỗ spec này còn một món một giá. Đã sửa. Lượt đọc riêng spec này chạy cùng lúc với R1.

Understood as: gói `packages/db` là nền cho mọi chặng sau, gồm bảng, cách lưu món có lịch sử và chống ghi đè, giá sau giảm, kho ảnh và dữ liệu mẫu; chưa có màn hình nào.

Points: 4, used: 4. Mất kết nối giữa transaction làm chết tiến trình (trùng R1); món đã đăng mất hết ảnh chính; khôi phục món nháp có đường dẫn đã bị món khác lấy; spec chưa nói `{coc}` và `{xa}` là gì.

Different from what the owner asked: nothing. Đợt giảm giá được phép dài một ngày.
