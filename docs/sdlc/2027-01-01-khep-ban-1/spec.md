# Spec: Khép Bản 1

Status: approved (owner delegated stage specs on 2026-12-28). Source: [Bản 1](../2026-12-28-ban-1/spec.md) và lời chủ dự án ngày 01/01/2027. Record: none.

## Intent

> Kiểm từng mục `## Requirements` của Bản 1 trên `main` (PASS/FAIL/NOT RUN có bằng chứng), mục `unproven` ở `## Safe because`, `docs/sdlc/debt.md`; sửa hết FAIL.

> cứ làm trước hết toàn bộ những công việc có thể làm, ko để chờ làm gì, t muốn hoàn thiện triệt để dự án

> làm tới bản hoàn thiện full luôn ấy

> chưa có navigation bài viết ở header hay drawer, (có thể đặt tên khác hay và tự nhiên hơn)

(01/01/2027, sau vòng soát đầu; thêm mục 10.)

Đối chiếu 27 mục và 6 điều chưa chứng minh của Bản 1 với mã và test: 16 mục chỉ được chứng minh một phần. Nhánh này thêm phần chứng minh còn thiếu, sửa lỗi lộ ra khi viết nó, và trả món nợ làm được ngay.

Ngoài phạm vi: bật dịch vụ tách nền và chấm chất lượng (cần tài khoản và ảnh thật của shop); đếm lần đăng nhập sai trong Postgres (chỉ cần khi chạy nhiều máy chủ); so ảnh tự động với `prototype/` (so bằng mắt ở mỗi chặng).

## Requirements

1. Mục 1, 2, 3, 4, 6, 27 của Bản 1 có e2e cho từng lời hứa còn thiếu: tên và giá khi tắt JavaScript, `robots.txt`, bộ lọc và chữ tìm sau khi tải lại hay bấm Back, giá trên thẻ theo bộ lọc giá, kích thước theo cỡ, món nháp và món ẩn khi gọi thẳng server function, thông tin trên `/ho-tro`. Proved by: `ban-1-storefront.spec.ts`, `ban-1-room-help.spec.ts`.
2. Mục 7, 8, 9, 10, 14, 15, 19, 20 có test cho phần còn thiếu. Proved by: `settings.spec.ts`, `stale.spec.ts`, `products.spec.ts` và test của `packages/db`.
3. Giá gõ thẳng trong bảng món dựa trên bản cũ thì bị từ chối, chữ còn nguyên và xem được bản mới; món rời khỏi danh sách đang lọc thì giá đã gõ vẫn hiện kèm đường sửa. Proved by: `products.spec.ts`.
4. Bản mới hơn của một món, một bài viết hay một phòng cho thấy mọi trường mà lần lưu sẽ ghi đè, kể cả ảnh đã thay. Proved by: `products.spec.ts`, `posts.spec.ts`, `stale.spec.ts`.
5. Mỗi nhóm trường trong form có tên cho trình đọc màn hình, kể cả nhóm lặp lại theo màu, cỡ, phiên bản, ảnh và thông số. Proved by: `groups.spec.ts`, `products.spec.ts`.
6. `packages/ui` không tự mang chữ: nhãn là thuộc tính bắt buộc. Proved by: luật lint `no-own-text` và `lint-markup.test.ts`.
7. Món nháp đã ẩn không có nút "Đăng lên web" trong form, như ở danh sách. Proved by: `products.spec.ts`.
8. Từ lúc lưu một món mới tới khi trang riêng của nó mở, form vẫn khóa, để chữ gõ thêm không mất lặng lẽ. Proved by: `products.spec.ts`.
9. Spec Bản 1 ghi đúng những gì chủ dự án đã đổi (giỏ hàng, 230 KB) và kết quả của các điều chưa chứng minh.
10. Phần bài viết có mục "Cẩm nang" ở header, drawer và chân trang, cùng tên với trang; mục sáng lên ở danh sách và ở từng bài; header máy tính vẫn một dòng từ 1024 px. Đường dẫn `/bai-viet` giữ nguyên, dashboard vẫn gọi là "Bài viết". Proved by: `shell.spec.ts`, `articles.spec.ts`.

## Safe because

- Trang sản phẩm vẫn dưới 230.000 byte khi có thêm tên nhóm trường: đúng, đo bằng `weight.spec.ts`; số đo ở `review.md`.

## Areas of concern

- Bảng món và form món cũng đổi ở chặng 7; hai phần được gộp bằng tay và chạy lại cả hai bộ test.

## Fresh read

Points: 0, used: 0. Không gửi người đọc riêng: các mục lấy thẳng từ Bản 1, đã được duyệt và đọc.
