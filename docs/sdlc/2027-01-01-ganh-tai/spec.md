# Spec: Gánh tải

Status: approved (chủ dự án đã giao việc duyệt spec của từng chặng cho người viết, xem `CLAUDE.md`; "xử lí đi", 01/01/2027). Source: chủ dự án, 01/01/2027. Record: none.

## Intent

> dự án về cơ bản đã optimize hiệu năng ở mặt kiểu loading web các thứ thông qua các best practices trong dự án, tuy nhiên chắc hiện tại chưa có thiết kế, test gì liên quan khả năng gánh tải hay tất cả những thứ liên quan mặt hiệu năng phi chức năng, bảo mật đúng không nhỉ [...]

> nghiên cứu kĩ các best practices và các điểm ưu tiên optimize, vá để giải quyết hữu ích, quan trọng để xử lí đi [...] theo quy trính sldc, ponytail, superpower [...]

Chủ dự án, trong chat ngày 01/01/2027. Phần bảo mật là [spec riêng](../2027-01-01-va-bao-mat/spec.md).

Chưa ai biết web chịu được bao nhiêu khách, và mỗi lượt xem đều đọc lại cùng một dữ liệu từ đầu. Sau thay đổi này có một bài đo chạy lại được, một mức đã đạt, và các chỗ tốn nhất được sửa theo số đo.

Ràng buộc: chỉ gói miễn phí; một máy chủ 2 CPU, 2 GB của người khác, nên không đo nặng trên đó; không nới CSP.

Ngoài phạm vi: máy chủ thứ hai, chạy hai tiến trình web, cho Cloudflare giữ HTML.

## Requirements

1. `tooling/load/` có một bài đo chạy bằng một lệnh: dựng ba image bằng `deploy/compose.yaml` qua `deploy/compose.sh` như một project riêng, theo cách `tooling/check-deploy.sh` đang làm, ba dịch vụ cùng bị ghim vào 2 CPU; nạp dữ liệu mẫu từ checkout; rồi cho khách giả vào bằng k6 (image Docker, không thêm phụ thuộc). In p95 từng loại trang, số lỗi, CPU và RAM của từng container. Mỗi lượt xem là một lần tải HTML đầy đủ cộng ảnh đầu trang, không tải script và style. Tỉ lệ: trang chủ 25 %, danh mục và các loại 25 %, trang món 25 %, gợi ý tìm kiếm 10 %, `/tim-kiem` 5 %, phòng 5 %, bài viết và hỗ trợ 5 %, món và từ khóa đổi liên tục. Proved by: chạy trước khi sửa, số ghi vào `review.md`. Bốn cảnh:
   - **A** 50 khách xem theo tỉ lệ trên, nghỉ 3–8 giây giữa hai trang, 5 phút.
   - **B** 50 lượt trang chủ cùng một lúc, rồi 50 lượt theo tỉ lệ.
   - **C** tăng dần số lượt mỗi giây tới khi p95 quá 1 giây.
   - **D** 20 lượt `/tim-kiem` với từ khóa khác nhau mỗi giây trong lúc A chạy.
2. Mức phải đạt ở cảnh A: p95 dưới 1 giây, không lỗi 5xx, không container nào chết. B và D: không container nào chết, và web trả lời bình thường trong 10 giây sau khi hết tải. Proved by: cùng bài đo, sau khi sửa.
3. Dữ liệu của khung trang, trang chủ và sitemap được giữ trong bộ nhớ của web 15 giây; nhiều lượt hỏi cùng lúc dùng chung một lần đọc; lần đọc hỏng không được giữ. Không giữ phòng, món hay kết quả tìm kiếm. Hàm đọc chạy ngoài ngữ cảnh của yêu cầu, nên gọi tới cookie hay phiên trong đó thì lỗi ngay. Proved by: test của hàm giữ: gộp, hết hạn, lỗi, và một hàm đọc gọi `getRequest()` bị từ chối; test đếm câu hỏi database của lượt thứ hai.
4. Ô tìm kiếm chỉ hỏi máy chủ sau khi ngừng gõ 250 ms. Proved by: e2e gõ "sofa góc" liền tay và đếm yêu cầu.
5. Địa chỉ ảnh `/anh/*` có dấu hỏi thì trả 404, không đọc R2. Proved by: test của đường ảnh.
6. Sau ba mục trên đo lại. Chưa đạt mục 2 thì sửa tiếp theo thứ tự số đo chỉ ra, trong các việc ở mục Design. Đạt rồi thì dừng. Làm hết mà p95 cảnh A vẫn quá 1 giây thì vẫn phát hành phần đã sửa nếu không có gì chậm đi, ghi mức đạt được và nói với chủ dự án. Container chết thì không phát hành. Proved by: bảng trước và sau trong `review.md`.
7. Cloudflare: bật Smart Tiered Cache. Proved by: đọc lại cài đặt; một ảnh vẫn trả `HIT` ở lượt thứ hai.
8. `docs/operations.md` ghi cách chạy bài đo, mức đã đạt, và việc cần làm khi bị dội tải: bật Under Attack rồi tắt lại. Proved by: người soát làm theo đúng lệnh trong tài liệu; `docs-links.test.ts` cho các đường dẫn.

## Design

Số đo ở demo, từng lượt một: trang chủ khoảng 230 ms và 28 câu hỏi database; danh mục 155 ms và 12; tìm kiếm 120 ms và 11 đến 15; trang 404 60 ms và 7. Khung trang chiếm 7 câu ở **mọi** trang.

- 3: một hàm nhỏ trong `packages/core/src/request/`, hoặc `defineCachedFunction` của Nitro nếu nó làm đủ mục 3; plan chọn. Ra ngoài ngữ cảnh bằng `AsyncLocalStorage.snapshot()` lấy lúc khởi động. 15 giây vì nhân viên sửa giá rồi mở web xem. Mặc định là bật; biến `SHARED_DATA_SECONDS=0` tắt nó, và chỉ các server của e2e đặt biến này, gồm cả `apps/web/e2e/helpers/own-shop.ts`. Dashboard không dùng.
- 5: trong `servePhoto`, trước khi đọc kho.
- 6: các việc chờ số đo, theo thứ tự dự đoán: chữ `class` lặp lại chiếm 253 trong 379 KB của trang danh mục; từ chối nhanh bằng 503 khi quá nhiều lượt tìm cùng lúc; số kết nối database; giữ kết nối rảnh lâu hơn 10 giây; chờ lâu hơn trước khi tải sẵn trang lúc rê chuột.
- 7: luật giới hạn số yêu cầu không làm: [spec bảo mật](../2027-01-01-va-bao-mat/spec.md) đã loại nó vì đăng nhập, giỏ hàng và tìm kiếm chung một đường `/_serverFn/`, dễ chặn nhầm nhiều khách chung mạng. Nó là việc làm tay khi đang bị dội, cùng chỗ với Under Attack.

## Approaches considered

- **Giữ dữ liệu chung vài giây trong tiến trình web (chọn).** Ít mã, không đổi CSP, không thêm dịch vụ.
- Cho Cloudflare giữ HTML: nhanh nhất, nhưng mỗi trang có mã CSP dùng một lần; thay mã sau khi giữ có thể cấp phép cho cả đoạn mã bị chèn.
- Redis: đáng dùng khi web có từ hai tiến trình; với một tiến trình nó chỉ thêm một dịch vụ.

## Safe because

- Dữ liệu được giữ là thứ mọi khách đều thấy giống nhau, và hàm đọc không với tới được yêu cầu của ai: `unproven` cho tới test ở mục 3.
- Giá ở trang món, trang phòng và trong tin Zalo không qua bộ giữ này, nên khách luôn hỏi với giá mới nhất.
- CPU là thứ hết trước: `unproven`, mục 1 sẽ cho biết. Nếu sai thì mục 3 vẫn giảm việc cho database, và mục 6 đi theo số đo.

## Areas of concern

- Trong tối đa 15 giây, trang chủ có thể còn giá cũ trong khi trang món đã có giá mới; đợt giảm giá cũng bắt đầu và kết thúc trễ chừng đó ở trang chủ. Số Zalo và mức miễn phí giao hàng của khung trang cũng vậy.
- Máy đo không phải máy chủ thật: cùng số CPU nhưng nhanh hơn. Số đo dùng để so trước và sau; mức thật trên máy chủ chỉ ước lượng, và được kiểm bằng một lượt nhẹ.
- Nhiều từ khóa khác nhau không giữ tạm được: cảnh D cho biết một người lạ làm web chậm tới đâu.

## Fresh read

Understood as: một bài đo tải, mức 50 khách, bốn chỗ sửa, đo lại rồi mới sửa tiếp. Points: 9, used: 9. Khác với yêu cầu: chỉ phần gánh tải, phần bảo mật có spec riêng. Thêm: việc cần làm khi bị dội tải.

## Open questions carried forward

Không có.
