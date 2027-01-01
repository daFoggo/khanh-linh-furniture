# Spec: Bản 1 của web Khánh Linh

Status: approved (28/12/2026, "chốt stack hiện tại, triển khai đi"). Source: trao đổi với chủ dự án ngày 28/12/2026. Record: none

## Intent

Repo hiện chỉ có `prototype/`, bản thiết kế mẫu không có máy chủ: muốn đổi một giá phải sửa mã. Bản 1 là web thật, để khách xem hàng rồi hỏi qua Zalo, còn chủ shop và nhân viên tự sửa nội dung trên máy tính mà không cần lập trình viên.

Ràng buộc chủ dự án đã chốt:

- Monorepo fullstack TanStack Start, dựng từ `github.com/daFoggo/tanstart-kit`. Không backend riêng, không CMS làm sẵn.
- Database là PostgreSQL.
- Chạy trên một PC ở nhà, ưu tiên hiệu năng và chất lượng ảnh trên chi phí.
- Chưa thu tiền trên web, nhưng thêm SePay sau này không phải làm lại nền.
- Cả chủ shop và nhân viên cùng sửa nội dung, trên máy tính.
- Có phần bài viết, và ảnh chính của mọi món đều tách nền.

Đổi ngày 31/12/2026 theo yêu cầu của chủ dự án, ghi ở [ui-motion-cart](../2026-12-31-ui-motion-cart/spec.md): có giỏ hàng nằm trong trình duyệt của khách, gửi qua Zalo; giới hạn tải của mục 24 là 230 KB. Mục 1, 3 và 24 dưới đây ghi theo lần đổi đó.

Ngoài phạm vi bản 1: đặt hàng, thanh toán, tài khoản khách, bản nháp cho món hay bài đang hiện, hẹn giờ đăng, thêm loại hàng mới từ trang quản trị, dựng trang kéo thả, tiếng Anh, giao diện tối. Cách đưa web ra internet, sao lưu tự động và cập nhật bản mới trên PC nằm ở spec vận hành riêng. Nhân viên chỉ bắt đầu nhập liệu thật khi spec đó đã xong phần sao lưu.

## Nghiệp vụ

Chủ dự án giao việc chọn cách bán hợp lý (28/12/2026): tham khảo IKEA, Shopify, làm sao cho dễ mở rộng và chỉnh sau này. Căn cứ:

- MOHO, shop nội thất Việt Nam chạy trên nền kiểu Shopify, đọc 50 món đầu ngày 28/12/2026: 42 món có một phiên bản, 8 món có nhiều. Lựa chọn chỉ gồm màu và kích thước. Giường 1m6 và 1m8 lệch nhau 1 triệu; đổi màu thì cùng giá. Mọi món có giá.
- Shopify tách món, lựa chọn và phiên bản; giá và tình trạng hàng nằm ở phiên bản.
- 54 trong 55 giao diện Shopify cho cửa hàng nội thất có ô chọn màu, 54 có xem nhanh.
- Prototype: hàng có sẵn, một món nhiều màu, mỗi màu có ảnh riêng.

Quyết định:

- **Món, màu, cỡ, phiên bản.** Một món có các màu và ít nhất một cỡ. Phiên bản là một màu ở một cỡ, có giá và tình trạng hàng riêng. Cặp màu và cỡ không bán thì không có phiên bản. Chất liệu làm đổi giá, như vải và da, thì ghi thành một màu: "Da nâu".
- **Món đơn giản vẫn đơn giản.** Phần lớn món có một cỡ, một giá. Người sửa chỉ thấy một ô giá; bảng giá theo cỡ và màu chỉ mở ra khi cần.
- **Tình trạng hàng** gồm có sẵn, đặt làm (kèm số ngày từ và đến), tạm hết. Không đếm số lượng, vì chưa bán trên web thì không ai cập nhật nó.
- **Luôn có giá.** Không có món "liên hệ". Món nhận đóng theo kích thước riêng thì bật một dòng mời hỏi Zalo, giá trên web là giá cỡ chuẩn.
- **Thông số tự do.** Ngoài các trường cố định, mỗi món có đoạn mô tả và danh sách dòng "nhãn: giá trị", như "Tải trọng: 120 kg". Thêm loại thông tin mới không phải sửa database.
- **Hỏi qua Zalo là điểm cuối.** Web không lưu ai đã hỏi. Shop ghi đơn như đang làm.
- **Quy mô giả định:** tới 1.000 món, 10 người sửa. Con số để chọn cách làm và đo tốc độ, không phải giới hạn cứng.

## Requirements

### Khách xem web

1. Trang chủ, danh mục, theo phòng, sản phẩm, hỗ trợ và bài viết dựng sẵn từ máy chủ, đọc dữ liệu từ database, theo `prototype/design/DESIGN.md` và `prototype/docs/so-do-trang.md`. Giỏ hàng chỉ gửi qua Zalo, phần thanh toán trong hai tài liệu đó không làm; xem mục 3. Công cụ tìm kiếm được phép lập chỉ mục (kit đang chặn), có sitemap. Proved by: e2e mở từng loại trang khi tắt JavaScript, thấy tên và giá món; so ảnh chụp với prototype ở 1440, 820, 390, 320px, trừ phần nút mua và trang bài viết.
2. Lọc màu, khoảng giá, sắp xếp và tìm kiếm nằm trên đường dẫn; tải lại và Back ra đúng màn hình. Món chỉ hiện khi có một phiên bản khớp cùng lúc mọi bộ lọc: lọc đen và dưới 5 triệu thì chính bản màu đen phải dưới 5 triệu. Proved by: e2e.
3. Trang sản phẩm có mã món dạng `KL-0001`, không đổi và không dùng lại. Khách chọn màu và cỡ; giá, kích thước, tình trạng hàng, ảnh và đường dẫn đổi theo. Cặp không bán thì không chọn được. Trong lưới, món có nhiều giá ghi "Từ" giá thấp nhất trong các phiên bản chưa hết hàng; khi đang lọc màu hay giá thì chỉ tính các phiên bản khớp bộ lọc, để thẻ không ghi giá mà bản đó không có. Món hết mọi phiên bản vẫn hiện, ghi "Tạm hết". Nút chính "Hỏi qua Zalo" màu xanh `primary`, chép tên, mã, màu và cỡ đang chọn, giá và đường dẫn món vào bộ nhớ tạm, báo "Đã chép thông tin món. Dán vào khung chat Zalo nhé." rồi mở `zalo.me/<số>`. Chép thất bại thì vẫn mở Zalo và hiện mã món để khách tự gõ. Cạnh nó có nút phụ "Thêm vào giỏ". Nút này thay nút mua ở trang món, hộp xem nhanh và thanh dính trên điện thoại. Ở trang phòng, "Thêm cả 3 món" thành "Hỏi cả 3 món qua Zalo", chép tên, mã, giá như trong lưới và đường dẫn từng món, không kèm màu; món đã ẩn thì bỏ ra và số trên nút giảm theo. Thẻ món có nút cộng để thêm vào giỏ và nút lưu. Proved by: e2e đọc bộ nhớ tạm ở cả bốn chỗ, và một lượt chặn quyền chép.
4. Món chưa đăng hoặc đã ẩn trả 404 cho khách, và không có trong danh mục, tìm kiếm, sitemap. Proved by: e2e gọi thẳng đường dẫn và server function khi chưa đăng nhập.
5. Khách lưu được món yêu thích trên trình duyệt của mình. Proved by: e2e tải lại trang.
6. Chân trang và trang hỗ trợ hiện tên người bán, địa chỉ, mã số thuế, cách liên hệ, chính sách riêng tư và cách khiếu nại, lấy từ phần cài đặt. Proved by: e2e.

### Người sửa nội dung

7. Bảng sản phẩm ở `/dashboard`: tìm, lọc theo loại và trạng thái, sửa giá ngay trong bảng với món một giá, món nhiều giá thì mở bảng giá của món. Giá là số nguyên đồng, từ 1.000, chia hết cho 1.000. Proved by: e2e sửa giá rồi mở trang khách thấy giá mới ở lần tải kế tiếp.
8. Form món gồm tên, loại, chất liệu, mô tả, thông số tự do, các cỡ (tên, rộng/sâu/cao cm), giá và tình trạng hàng theo từng phiên bản, nhận đóng theo kích thước riêng, bán chạy, ô rộng hai cột, cỡ món trong ô (có sẵn mức theo loại), các màu (tên, mã màu, nhóm lọc), ảnh, gán ảnh vào màu, thứ tự ảnh, chữ thay ảnh, điểm lấy nét. Món mới là nháp; đăng cần ít nhất một phiên bản và ảnh chính đã tách nền. Lưu món đang bán thì hiện ngay; món đang bán luôn phải còn ít nhất một phiên bản và một ảnh chính, nhưng điều kiện đã tách nền chỉ xét lúc đăng, để món mẫu chỉ có ảnh phòng vẫn sửa được. Proved by: e2e tạo món với 6 ảnh, 2 màu, 2 cỡ khác giá, đăng, mở trang khách và đổi cỡ thấy giá đổi; e2e tạo món một cỡ mà không phải mở bảng giá; đăng món thiếu ảnh tách nền thì bị từ chối.
9. Món không xóa được, chỉ ẩn. Đường dẫn món và bài viết cố định từ lần đăng đầu. Phòng, bài viết, câu hỏi, showroom, đợt giảm giá cũng chỉ ẩn được, không xóa; ẩn đợt giảm giá là dừng ngay. Màu, cỡ, phiên bản thì bỏ được khi sửa món; khôi phục bản cũ tạo lại chúng với id mới. Proved by: test của `packages/db`.
10. Tải ảnh JPG, PNG, WebP, AVIF tới 25 MB mỗi tệp, từng ảnh một yêu cầu. Máy chủ kiểm nội dung tệp chứ không tin phần đuôi, xoay đúng chiều, bỏ dữ liệu vị trí, tạo WebP chất lượng 80, rộng 400, 800, 1200, 1600, 2400px (không phóng to, giữ nền trong suốt nếu có), giữ bản gốc ở nơi khách không tải được. HEIC bị từ chối với lời "Ảnh HEIC chưa dùng được. Hãy đổi sang JPG rồi tải lại." Proved by: test với ảnh có EXIF xoay và GPS, tệp giả đuôi `.jpg`, tệp quá cỡ, tệp HEIC.
11. Tách nền: người sửa kéo khung quanh món, bấm "Tách nền", xem kết quả trên nền thật của web rồi chọn dùng, làm lại, hoặc tải PNG đã tách sẵn. Máy không tự dùng kết quả khi chưa ai xem. Khung món đồ tính tự động từ vùng không trong suốt, để mọi món đứng cùng đường nền. Ảnh thêm (trong phòng, cận cảnh) không cần tách. Màn tải ảnh nhắc: "Chụp riêng một món, nền trống, thấy đủ chân." Proved by: test khung tính từ ảnh trong suốt; thử với ảnh mẫu trong `prototype/` (chủ dự án chọn ngày 28/12/2026, thay cho 20 ảnh thật của shop), ghi số ảnh dùng được ngay.
12. Đợt giảm giá: chọn nhiều món, phần trăm 1–90 cho mọi phiên bản của món, ngày bắt đầu, ngày kết thúc (hết 23:59:59 giờ Việt Nam). Giá gốc không bị sửa. Giá bán làm tròn xuống 1.000đ. Món nằm trong hai đợt cùng lúc thì lấy giá thấp hơn. Hết hạn thì giá tự về như cũ, không cần tác vụ chạy nền. Proved by: test giá ở giây trước, đúng lúc và sau hạn; e2e giảm 12 món.
13. Mỗi lần lưu món, đợt giảm giá, phòng, bài viết, câu hỏi, showroom hoặc cài đặt đều ghi lịch sử: ai, lúc nào, bản đầy đủ. Khôi phục là một lần lưu mới nên cũng hoàn tác được. Lịch sử cài đặt chỉ chủ shop xem và khôi phục được. Proved by: test sửa, khôi phục, khôi phục lần khôi phục, gồm màu, ảnh, chữ thay ảnh và điểm lấy nét.
14. Người lưu dựa trên bản cũ bị từ chối với lời "Người khác vừa sửa mục này.", chữ đã gõ vẫn còn, có nút xem bản mới. Áp dụng cho mọi thứ ở mục 13. Proved by: e2e hai trình duyệt với món; test từng loại còn lại.
15. Chủ shop sửa cài đặt có kiểm giá trị: phần trăm cọc, mức miễn phí giao, phí giao, ngày giao, giờ chốt, ngày nghỉ, bảo hành, đổi trả, giờ mở cửa, số Zalo, thông tin người bán. Mọi trang lấy số từ đây. Proved by: e2e đổi số ngày đổi trả, thấy đổi ở trang sản phẩm và hỗ trợ.

### Tài khoản

16. Hai vai trò. Nhân viên: món, ảnh, đợt giảm giá, phòng, bài viết, câu hỏi, showroom, lịch sử và khôi phục của các mục đó. Chủ shop: thêm cài đặt và tài khoản. Khách không tự đăng ký được. Proved by: test gọi mọi server function của dashboard với khách, nhân viên, chủ shop; test đỏ khi một server function hay server route của dashboard thiếu `requireStaff` hoặc `requireOwner`, kể cả khi nó dùng `requireUser` của kit.
17. Khóa tài khoản hoặc đổi vai trò có hiệu lực ngay ở yêu cầu kế tiếp, kể cả khi người đó đang mở trang. Người bị khóa về trang đăng nhập với lời "Phiên đã kết thúc. Hãy đăng nhập lại.", không bị chuyển qua lại giữa hai trang; menu theo vai trò mới. Không khóa hay hạ quyền được chủ shop cuối cùng. Proved by: e2e hai trình duyệt.
18. Mật khẩu từ 12 ký tự, băm bằng `scrypt` của Node. Chủ shop đặt lại mật khẩu cho nhân viên; đặt lại thì mọi phiên của người đó hết hiệu lực. Ai cũng tự đổi được mật khẩu của mình. Chủ shop đầu tiên tạo bằng lệnh trên máy chủ; chạy lại lệnh đó với email đã có thì đặt lại mật khẩu, để chủ shop quên mật khẩu vẫn vào được. Mỗi lần đăng nhập có hạn 7 ngày, không tự gia hạn; đăng xuất thì phiên bị xóa khỏi database, cookie chép trước đó không dùng được. Proved by: test.
19. Đăng nhập sai 5 lần trong 15 phút với cùng email và địa chỉ mạng thì bị chặn 15 phút. Tối đa 2 phép băm chạy cùng lúc, yêu cầu thừa phải chờ hoặc bị từ chối. Lời báo sai không tiết lộ email có tồn tại hay không. Proved by: test.

### Nền

20. Một lệnh nhập dữ liệu mẫu từ `prototype/` vào database trống: món, màu, ảnh, phòng, đợt giảm giá, câu hỏi, showroom, cài đặt. Mỗi món mẫu có một cỡ, mỗi màu một phiên bản cùng giá, hàng có sẵn. Giá gốc là giá cũ của món đang giảm; giá sau giảm có thể lệch vài chục nghìn so với prototype vì phần trăm là số nguyên. Món mẫu chỉ có ảnh phòng vẫn được nhập và hiện. Chạy trên database đã có món thì dừng và không sửa gì. Proved by: test, đếm số món khớp `app.js`.
21. Đổi cấu trúc database bằng tệp SQL được commit, chạy bằng một lệnh riêng trước khi hai app khởi động. Lệnh dừng khi có lỗi và không để lại thay đổi dở dang. Proved by: test chạy hai lần, và một tệp SQL hỏng giữa chừng.
22. Hai app dùng tài khoản database chỉ đọc ghi dữ liệu, không đổi được cấu trúc. Cổng Postgres không mở ra ngoài máy. Proved by: test `CREATE TABLE` bằng tài khoản của app bị từ chối; kiểm cấu hình compose.
23. Postgres ngừng thì trang khách báo dịch vụ tạm gián đoạn với mã 503, và tự chạy lại khi Postgres trở lại, không cần khởi động app. Proved by: e2e tắt rồi bật Postgres.
24. Trang danh mục lần đầu tải không quá 230 KB (230.000 byte) JavaScript và CSS sau nén. Proved by: script đo trên bản production.

### Bài viết

25. Trang `/bai-viet` và `/bai-viet/<đường dẫn>`. Bài gồm tiêu đề, đoạn tóm tắt, ảnh bìa, nội dung, nháp hoặc đã đăng. Trình soạn có tiêu đề nhỏ, đậm, nghiêng, danh sách, liên kết, ảnh và thẻ món. Thẻ món lấy giá hiện tại, món đã ẩn thì không hiện. Bài nháp trả 404 cho khách. Proved by: e2e viết bài có một thẻ món, đăng, đổi giá món, thấy giá mới trong bài.
26. Nội dung bài lưu dạng JSON chỉ gồm các khối ở mục 25; máy chủ từ chối khối lạ và liên kết không phải `https`, `tel`, `mailto` hoặc đường dẫn trong web. Proved by: test với `javascript:` và khối lạ.
27. Trang bài và trang món có tiêu đề, mô tả, ảnh chia sẻ và dữ liệu cấu trúc cho Google. Proved by: e2e đọc thẻ trong HTML.

## Design

**Khung.** Chép cây tệp của kit ở commit `600a377` vào gốc repo, không kèm lịch sử. `prototype/` giữ nguyên và nằm ngoài lint, build, Docker. Tệp trùng tên: giữ bản của kit làm nền và ghép phần của repo này vào `AGENTS.md`, `CLAUDE.md`, `README.md`, `.claude/launch.json`, `.claude/settings.json`; skill trùng thì lấy bản của kit. Không chép hồ sơ cũ trong `docs/sdlc/` của kit, trừ `README.md`, `lessons.md`, `debt.md`. Gỡ `apps/keycloak-theme`, provider Keycloak và FastAPI, backend giả, `API_BASE_URL`, và các trang `projects`, `preferences`, `users`, `account`; e2e đang mở các trang đó chuyển sang trang của mình. Ngôn ngữ chỉ còn tiếng Việt ở `/`. Phần Redis của kit để nguyên, không bật. Đối chiếu component theo `prototype/docs/chuyen-sang-kit.md`.

**Hai app.** `apps/web` cho khách và trang đăng nhập, `apps/dashboard` cho quản trị dưới `/dashboard`. Cả hai chạy trên cùng một máy và cùng nối vào một Postgres.

**`packages/db`** là gói mới: bảng, tệp SQL, kết nối, và các hàm đọc ghi dùng chung. Dùng PostgreSQL 18 (image `postgres:18.7-alpine`), `drizzle-orm` 0.45.4 và `pg` 8.23.1, đều là bản ổn định. Mỗi app có một nhóm tối đa 10 kết nối, có hạn chờ cho kết nối và câu truy vấn. Postgres chạy bằng `compose.yaml` ở cả máy phát triển, CI và máy chạy thật; test dùng Postgres thật, mỗi tệp test một database riêng.

Ràng buộc quan trọng nằm trong database chứ không chỉ trong mã: khóa ngoại, mã món và đường dẫn không trùng, màu và cỡ của phiên bản phải thuộc đúng món đó, giá từ 1.000 và chia hết cho 1.000, hàng đặt làm phải có số ngày, phần trăm giảm 1–90, ngày kết thúc không trước ngày bắt đầu. Tiền là `integer` (đồng), thời điểm là `timestamptz`, ngày của đợt giảm giá là `date` theo giờ Việt Nam, dữ liệu JSON là `jsonb`. Tìm kiếm không dấu dùng tiện ích `unaccent` có sẵn của Postgres.

| Bảng                             | Cột chính                                                                                                                                                                                  |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `category`                       | tên, đường dẫn, vị trí, hình và màu theo prototype; có loại "Khác" không nằm ở hàng hình                                                                                                   |
| `product`                        | đường dẫn, tên, loại, chất liệu, mô tả, thông số tự do (JSON), nhận đóng riêng, bán chạy, ô rộng, treo, cỡ trong ô, vị trí, `published_at`, `hidden_at`, `version`; mã `KL-0001` suy từ id |
| `colour`                         | món, tên, mã màu, nhóm lọc, vị trí                                                                                                                                                         |
| `size`                           | món, tên, rộng/sâu/cao, vị trí                                                                                                                                                             |
| `variant`                        | món, màu (có thể trống), cỡ, giá, tình trạng hàng, số ngày đặt làm                                                                                                                         |
| `photo`                          | mã băm nội dung, rộng, cao, có nền trong suốt hay không                                                                                                                                    |
| `product_photo`                  | món, màu (có thể trống), ảnh, vai trò, vị trí, chữ thay ảnh, điểm lấy nét, khung món đồ                                                                                                    |
| `room`, `room_product`           | ảnh phòng, chữ thay ảnh, điểm lấy nét, `hidden_at`, `version`; món, vị trí, có trong ảnh hay là gợi ý                                                                                      |
| `promotion`, `promotion_product` | phần trăm, bắt đầu, kết thúc, `hidden_at`, `version`; món                                                                                                                                  |
| `post`                           | đường dẫn, tiêu đề, tóm tắt, ảnh bìa, nội dung JSON, `published_at`, `hidden_at`, `version`                                                                                                |
| `faq`, `showroom`                | nội dung, vị trí, `hidden_at`, `version`                                                                                                                                                   |
| `setting`                        | khóa, giá trị JSON qua Zod, `version`                                                                                                                                                      |
| `revision`                       | loại, mã, `version`, bản JSON đầy đủ, người sửa, thời điểm                                                                                                                                 |
| `user`, `session`                | email, tên, vai trò, mật khẩu băm, `disabled_at`; mã phiên băm, hạn                                                                                                                        |

**Lưu.** Một transaction: cập nhật với điều kiện `version` khớp, cập nhật màu, cỡ, phiên bản theo id (không xóa rồi tạo lại, để ảnh, và sau này là đơn hàng, trỏ được vào id ổn định), ghi `revision`. Giá bán tính ở một hàm duy nhất trong `packages/db`, cả danh sách, trang món và lọc giá đều dùng. Lọc giá xét mọi phiên bản của món; sắp xếp theo giá bán thấp nhất.

**Ảnh.** Thư mục `DATA_DIR` chứa ảnh gốc và các cỡ; database chỉ giữ mã ảnh, không giữ đường dẫn. Đường dẫn ảnh ghép từ biến `PHOTO_BASE_URL`, mặc định là `/anh` do `web` phục vụ với cache vĩnh viễn. Spec vận hành có thể trỏ sang kho ảnh ngoài mà không sửa dữ liệu; CSP cho phép đúng địa chỉ đó. Hai container dùng chung một volume: `dashboard` ghi, `web` chỉ đọc. Bản 1 không tự xóa tệp ảnh, vì lịch sử có thể còn dùng. Thư viện thêm mới: `sharp`.

**Tách nền.** Một hàm nhận ảnh và khung, trả ảnh trong suốt. Cách làm chọn ở chặng 5 trên ảnh mẫu của prototype, theo thứ tự: BiRefNet qua Cloudflare Images, rồi mô hình chạy trên PC. Tải PNG tách sẵn luôn dùng được, nên không cách nào đạt thì shop vẫn đăng được món.

**Bài viết.** Trình soạn dùng Tiptap, chỉ tải ở dashboard. Trang khách tự dựng HTML từ JSON theo danh sách khối cho phép, không chèn HTML thô. Trang bài viết chưa có trong prototype nên cần thiết kế ở chặng 7.

**Đăng nhập.** `packages/auth/src/auth.server.ts` thay phần đăng nhập Keycloak của kit; cookie giữ một mã phiên ngẫu nhiên, database chỉ giữ bản băm (`packages/db/src/sessions.server.ts`). Hai lớp kiểm mới `requireStaff` và `requireOwner` tra phiên và tài khoản trong database ở mỗi lần gọi; không hợp lệ thì xóa cookie rồi mới chuyển về đăng nhập. Khung dashboard và trang đăng nhập cũng đọc người dùng theo cách này, không đọc từ cookie. Dashboard không dùng `requireRole` của kit. Bài kiểm lớp quyền có sẵn ở `tooling/__tests__/server-functions.test.ts` đang chấp nhận cả `requireUser`, là lớp tin cookie, và không xét server route; với dashboard, sửa để chỉ nhận hai lớp mới và xét cả server route. Lời "Phiên đã kết thúc" sửa ở câu có sẵn trong `apps/web/messages/vi.json`. Địa chỉ mạng của khách đọc từ một header khai trong cấu hình; không khai thì chỉ giới hạn theo email.

**Lệnh máy chủ.** `Dockerfile` thêm một đích `ops` chứa lệnh đổi cấu trúc database và tạo chủ shop. Lệnh nhập dữ liệu mẫu chỉ chạy từ mã nguồn trên máy phát triển.

**Sẵn cho SePay.** Giá là số nguyên, mã món cố định, món không bị xóa, database có transaction, server route đọc được thân yêu cầu nguyên bản. Dòng đơn hàng sau này chép lại tên, mã, giá lúc mua và trỏ tới `variant`; phiên bản bị bỏ thì con trỏ thành trống, đơn vẫn đủ nghĩa. Số lượng tồn là một cột thêm vào `variant` khi cần. Bảng đơn hàng và thanh toán chỉ thêm khi làm phần đó.

**Các chặng.** Mỗi chặng chạy được và có plan, review riêng:

1. Đưa nguyên kit vào, `packages/db`, xử lý ảnh bằng `sharp`, nhập dữ liệu mẫu.
   - Nền giao diện, làm song song và xong trước chặng 3: dựng design system của `prototype/` thành `packages/ui`. Chủ dự án thêm ngày 28/12/2026: giao diện của prototype là đích, nhưng phải nghiên cứu cách dựng để mở rộng được và nhẹ nhất. Spec riêng ở `docs/sdlc/2026-12-28-nen-giao-dien/`.
2. Đăng nhập, vai trò, tài khoản. Gỡ Keycloak, FastAPI, backend giả và các trang ví dụ ở chặng này, vì chúng chỉ bỏ được khi đã có đăng nhập thay thế.
3. Trang cho khách, trừ bài viết. Bỏ tiếng Anh ở chặng này.
4. Bảng món, form món, tải ảnh, lịch sử.
5. Tách nền.
6. Đợt giảm giá, cài đặt, câu hỏi, showroom, phòng.
7. Bài viết.

## Approaches considered

- **Màu và cỡ là hai trục cố định (chọn)** so với lựa chọn tự đặt tên như Shopify: hai trục phủ hết các món đã xem, và mỗi trục có việc riêng (màu đổi ảnh và lọc được, cỡ đổi kích thước). Thêm trục thứ ba sau này là một cột trong `variant`.
- **Mỗi cỡ là một món riêng**: bảng đơn giản hơn, nhưng khách phải mở hai trang để so 1m6 với 1m8, và người sửa phải sửa hai lần.

- **PostgreSQL (chủ dự án chọn).** Thư viện ổn định, nhiều người ghi cùng lúc, tách sang máy khác được khi cần. Thêm một dịch vụ phải vận hành.
- **SQLite.** Ít thứ phải trông hơn và đủ tải cho quy mô này, nhưng `node:sqlite` và Drizzle đi kèm còn là release candidate, và khó mở rộng sang nhiều máy.
- **Hai app của kit, chung `packages/db` (chọn).** Khung quản trị và đăng nhập chung có sẵn, khóa được cả nhánh `/dashboard`, dễ theo bản mới của kit. Tốn thêm khoảng 80 MB RAM.
- **Một app có `/admin`.** Ít tiến trình hơn, nhưng phải chuyển khung quản trị sang và server function của quản trị nằm chung địa chỉ với của khách.
- **CMS làm sẵn (Payload, Directus).** Ít mã hơn. Bản Payload cho TanStack Start còn beta; Directus bản miễn phí giới hạn tài khoản và dịch tiếng Việt chưa đủ. Chủ dự án đã chọn không dùng.

## Safe because

- Lưu bản cũ bị từ chối, khôi phục lại được, khóa tài khoản mất quyền ngay: mới chạy trên bản thử SQLite ngoài kit. Trên Postgres: proved, `products.test.ts`, `posts.test.ts` và `session.test.ts`; trên trang: `stale.spec.ts` và `accounts.spec.ts`.
- Hai người lưu cùng lúc trên Postgres chỉ một người thắng: proved, test hai kết nối trong `packages/db`.
- Server function của kit đọc được database trong bản production: đã chạy với SQLite, trang 24 món trả 200. Với `pg`: proved, e2e chạy trên bản production với Postgres.
- Server function của dashboard nằm dưới `/dashboard`: proved ở chặng 2.
- `sharp` chạy trong image Docker của kit (Alpine, Node 26): proved, `tooling/check-image.sh` trong CI.
- Tách nền tự động đủ tốt: `unproven`, chờ chủ dự án bật dịch vụ tách nền và ảnh thật của shop. Thử ở chặng 5 với ảnh mẫu: 5 trên 20 ảnh dùng được ngay. Người sửa vẫn tải được PNG đã tách sẵn. Đã thử 6 ảnh phòng trong prototype: cả hai mô hình đều giữ lại đồ đứng cạnh, một ảnh mất nửa chiếc sofa. Vì vậy mới có bước kéo khung và ảnh chụp riêng từng món.
- Ai có thể lạm dụng: người lạ dò mật khẩu (mục 19), nhân viên cũ (17), nhân viên gọi thẳng hàm của chủ shop (16), tệp tải lên độc hại (10), nội dung bài chèn mã (26).

## Areas of concern

- Postgres là dịch vụ phải cập nhật bản vá, và nâng phiên bản lớn cần chuyển dữ liệu. Sao lưu, bộ nhớ và cách nâng cấp nằm ở spec vận hành.
- RAM của Postgres trên máy này chưa đo, vì Docker đang tắt.
- Trang gần như trống của kit đã nặng 191 KB JS và CSS sau nén, nên mục 24 có thể phải bớt mã của kit.
- Địa chỉ mạng ở mục 19 lấy từ `CF-Connecting-IP` khi chạy sau Cloudflare. Chỉ tin được khi không ai tới thẳng được app; spec vận hành phải bảo đảm điều đó.
- Kit bỏ qua lỗi khi đăng xuất lúc database ngừng: người dùng thấy đã thoát nhưng phiên còn tới khi hết 7 ngày. Chấp nhận ở bản 1, có ghi log.
- Mô hình tách nền chạy trên PC cần 1,7 GB RAM (IS-Net) hoặc 12 GB (BiRefNet lite) lúc xử lý, đo trên máy phát triển. Giấy phép bộ trọng số IS-Net chưa rõ; BiRefNet là MIT.
- Chưa rõ gói miễn phí của Cloudflare có cho dùng tính năng tách nền không.
- Các quy định về web bán hàng mới đọc từ bản không chính thức. Mục 6 cần người có chuyên môn xem lại trước khi mở web.
- Ảnh, giá, chính sách trong `prototype/` là mẫu. Phải thay trước khi mở bán.

## Fresh read

Understood as: web bán nội thất dựng từ kit, một app cho khách và một app quản trị chung Postgres; khách lưu món và hỏi qua Zalo, không có giỏ. Points: 12, used: 12.

Different from what the owner asked: nothing. Added: phiên bản theo màu và cỡ, tình trạng hàng, thông số tự do, ẩn thay cho xóa, hai vai trò và quyền của từng vai, mã món `KL-0001`, nút Zalo màu xanh, hạn đăng nhập 7 ngày, chặn đăng món khi ảnh chính chưa tách nền. Lượt đọc thứ hai, sau khi thêm bài viết, tách nền và Nghiệp vụ. Understood as: web xem hàng rồi hỏi Zalo, mỗi món có màu và cỡ, mỗi cặp là một phiên bản có giá và tình trạng hàng riêng, hai app chung một Postgres, bảy chặng. Points: 12, used: 12.

## Open questions carried forward

- Thông tin người bán thật, số Zalo và tên miền: cần trước khi mở web, không cản việc viết mã.
