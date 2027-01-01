# Spec: Thống kê khách ngay trong dashboard

Status: approved (chủ dự án, 01/01/2027, trong chat: "duyệt"). Source: chủ dự án, 01/01/2027. Record: none.

## Intent

> https://seline.com/
>
> ngoài ra m nghiên cứu xem mình có tự implement được những cái dịch vụ y hệt như seline vào dự án được không

> https://seline.com/docs/overview

Chủ dự án, trong chat ngày 01/01/2027.

Seline đóng mã nguồn, không tự cài được, từ 9 USD một tháng. Shop hôm nay không biết có bao nhiêu khách, khách từ đâu tới và món nào được hỏi nhiều. Sau thay đổi này, chủ shop và nhân viên mở mục "Thống kê" trong dashboard là thấy, không thêm dịch vụ, tài khoản hay cookie nào.

Yêu cầu nói "y hệt". Spec này cố ý làm ít hơn: bỏ doanh thu, hồ sơ người dùng và phân tích khách rời bỏ (web không bán trực tiếp, khách không có tài khoản), quả địa cầu, chat AI, MCP, API công khai, nhiều trang web, chế độ cookie, phễu tự dựng. **Hành trình từng khách** là đợt 2; dữ liệu của đợt 1 đã đủ cho nó.

## Requirements

1. Mỗi lần khách mở một trang, kể cả chuyển trang không tải lại, ghi một lượt xem. Chỉ tính khi đường dẫn trước dấu `?` đổi: lọc, sắp xếp, tìm lại và nhảy tới mục trong trang không tính. Trang tải trước khi khách bấm không được tính. Mở xem nhanh một món ghi một lượt `quick`: tính là đã xem món, không tính là lượt xem trang. Proved by: e2e cho từng câu trên.
2. Mỗi lần khách bấm một nút hoặc liên kết mở Zalo, ghi **một** lượt hỏi kèm danh sách món mà tin nhắn nhắc tới: một món ở trang món và xem nhanh, các món của phòng, các món trong giỏ, không món nào ở đầu và chân trang. Tổng lượt hỏi đếm theo lần bấm; bảng món đếm mỗi món trong danh sách một lần. Proved by: e2e bấm ở từng nơi đó.
3. Khách đếm theo ngày bằng `hash(địa chỉ, trình duyệt, muối của ngày)`. Muối là số ngẫu nhiên, đổi theo ngày Việt Nam; lượt đầu tiên của ngày mới tạo muối mới và xóa mọi muối cũ, lượt dọn hằng đêm cũng xóa. Muối không bao giờ nằm trong bản sao lưu. Không đặt cookie, không ghi địa chỉ IP hay chuỗi trình duyệt ở đâu cả. Proved by: test đọc lại mọi cột đã ghi; cùng một khách ở hai ngày ra hai mã; `tooling/check-deploy.sh` tìm muối trong bản sao lưu.
4. Mỗi dòng có: lúc, mã khách, loại (`view`, `quick`, `zalo`), đường dẫn không có phần sau `?`, danh sách món, loại thiết bị. Riêng lượt đầu sau khi tải trang có thêm tên miền nguồn, `utm_source`, `utm_campaign`; tên miền của chính shop không phải nguồn. Nguồn đếm theo khách, lấy lượt đầu tiên trong ngày; không có gì thì là "Vào thẳng". Proved by: test.
5. Người đang đăng nhập dashboard, bot tự khai trong chuỗi trình duyệt, và trình duyệt do máy điều khiển không được tính. App không có công tắc nào để bỏ qua luật này; e2e tự giấu dấu hiệu trong trình duyệt của mình. Proved by: test; e2e của yêu cầu 1, và một e2e không giấu thì không có dòng nào.
6. Trang "Thống kê" có bốn khoảng: hôm nay, 7 ngày, 30 ngày, 12 tháng. Trên cùng: số khách, lượt xem, lượt hỏi Zalo, kèm phần trăm so với khoảng liền trước; hôm nay so với hôm qua **tới cùng giờ này**; 12 tháng không có phần trăm. Dưới là biểu đồ theo giờ, ngày hoặc tháng, trang xem nhiều, món được xem và được hỏi nhiều, nguồn khách, thiết bị. Giờ là giờ Việt Nam. Proved by: test với dữ liệu biết trước ở hai bên nửa đêm; e2e.
7. Phễu cố định cho khoảng đang chọn: khách vào web → khách xem ít nhất một món (trang món hoặc xem nhanh) → khách hỏi Zalo sau đó. Đếm theo khách của từng ngày. Proved by: test.
8. "Đang xem": số khách có lượt xem trong 5 phút qua, tự cập nhật mỗi 30 giây khi trang mở. Proved by: e2e.
9. Chủ shop và nhân viên đều xem được; người chưa đăng nhập thì không. Tài khoản database của app chỉ thêm và đọc được `visit`; ở `visit_salt` thêm, đọc và xóa. Proved by: test quyền.
10. Người lạ không làm đầy được database, làm chậm web hay tắt được thống kê: thân tối đa 2 KB; mỗi địa chỉ 60 dòng mỗi phút và 2.000 dòng mỗi ngày, IPv6 tính theo khối /64; cả web 50.000 dòng mỗi ngày. Quá thì bỏ qua im lặng với khách, còn trang Thống kê ghi rõ "Hôm nay đã chạm giới hạn, số liệu thiếu". Gửi thống kê hỏng không bao giờ ảnh hưởng tới khách. Proved by: test giới hạn; e2e với đường gửi bị chặn.
11. Lượt sao lưu `daily` xóa dòng cũ hơn 13 tháng, sau khi bản sao trên máy đã xong và trước khi đẩy lên R2, nên R2 hỏng vẫn dọn được. Lượt `deploy` không dọn. Dọn hỏng thì lượt sao lưu báo hỏng nhưng bản sao vẫn còn. Proved by: `tooling/check-deploy.sh`.
12. Mục chính sách riêng tư ở trang hỗ trợ có một câu cố định trong mã, đứng sau phần chủ shop tự viết: web đếm lượt xem ẩn danh, không dùng cookie. Chủ shop duyệt câu chữ trước khi merge. Proved by: e2e, cả khi phần tự viết bị để trống.

## Design

- Gửi: một đoạn nhỏ trong web nghe router và gọi `navigator.sendBeacon` tới một đường của chính web. Không có tệp script riêng, không tên miền khác, nên CSP giữ nguyên và ít bị trình chặn quảng cáo chặn.
- Nhận: theo mẫu của `createBrowserErrorHandler` (`packages/core/src/request/browser-errors.server.ts`): kiểm `Sec-Fetch-Site`, `readBody` có giới hạn, schema bằng zod.
- Lưu: ba bảng mới trong `packages/db`: `visit` (chỉ thêm), `visit_salt` (một dòng mỗi ngày) và `visit_day` (tổng của từng ngày đã hết, chỉ thêm). Migration chỉ thêm, nên bản trước vẫn chạy.
- Đọc: ngày đã hết được cộng một lần vào bảng `visit_day`, lúc có người mở trang; hôm nay cộng thẳng trên `visit`. `visit` có chỉ mục theo thời gian.
- Dọn dòng cũ cần quyền của tài khoản quản trị: một script mới trong image `ops`, `backup.sh daily` gọi. `pg_dump` thêm `--exclude-table-data=visit_salt`. `grants` trong `packages/db/src/migrate.server.ts` có ba dòng mới.
- Giao diện: `packages/ui` hiện có; biểu đồ cột vẽ bằng SVG, không thêm thư viện. Theo skill `ui-flow`; `prototype/` không có trang này nên chủ dự án đã giao quyền chọn hình.
- Định nghĩa theo Seline cho quen: khách là mã của một ngày, một khoảng nhiều ngày là tổng khách của từng ngày. Trang nói rõ điều đó dưới con số.

## Approaches considered

- **Tự làm phần shop cần (chọn).** Một đường nhận, hai bảng, một trang. Tiếng Việt, cùng đăng nhập, nối được với món hàng thật.
- Cài Umami (MIT, dùng Postgres): có phễu, hành trình và nhiều hơn thế. Nhưng thêm một ứng dụng Next.js với đăng nhập riêng trên máy 2 GB; từ v3.3.0 đến v3.5.1 bản nào cũng có vá bảo mật, gồm một lỗi chạy mã từ xa nghiêm trọng ở v3.4.1. Chưa đo RAM.
- Cloudflare Web Analytics: không tốn RAM, chỉ có số liệu cơ bản, không nối được với món hàng. Chưa xác nhận có đếm được lượt bấm hay không.
- Seline: 9 USD một tháng, trái với ràng buộc miễn phí.

## Safe because

- Đường nhận chỉ thêm dòng, không đọc ra gì, và web bỏ qua mọi lỗi của nó.
- Người lạ gửi được số giả trong giới hạn của yêu cầu 10, và phải dùng ít nhất 25 địa chỉ mới làm đầy một ngày: số liệu để tham khảo, không để tính tiền.
- Giữ được bản sao lưu cũng không thử ngược ra địa chỉ IP, vì muối không có trong đó.
- Một ngày đủ 50.000 dòng cộng mất 35 ms trên Postgres giới hạn 384 MB (đo 02/01/2027 với 18 triệu dòng, 2 GB; bản đã làm đếm khách theo sáu cách nên mất 0,7 đến 1,9 giây, một lần cho mỗi ngày). Cộng thẳng 30 ngày mất 2,3 giây và 12 tháng mất 18,6 giây, nên phải có bảng `visit_day`.

## Areas of concern

- Nhiều khách sau một địa chỉ với cùng loại máy được đếm là một; một khách đổi từ Wi-Fi sang 4G được đếm là hai. Mọi cách không dùng cookie đều vậy.
- Mã theo ngày vẫn có thể bị coi là dữ liệu cá nhân theo luật Việt Nam. Chưa hỏi người làm luật; yêu cầu 12 là mức tối thiểu.
- Bản sao lưu lớn dần theo bảng này.

## Fresh read

Understood as: web tự gửi mỗi lượt xem và lượt bấm Zalo về một đường nhận của mình, lưu ẩn danh trong Postgres, và dashboard có một trang Thống kê với phễu cố định. Points: 12, used: 12. Khác với yêu cầu: không "y hệt" Seline, phần bỏ được nêu ở Intent. Thêm: danh sách món trong mỗi lượt hỏi Zalo, câu về quyền riêng tư.

## Open questions carried forward
