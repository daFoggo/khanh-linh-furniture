# Spec: Được tìm thấy, và đẹp khi được gửi đi

Status: draft (người viết chính duyệt sau lượt đọc mới, theo quyền chủ dự án đã giao trong `CLAUDE.md`). Source: chủ dự án, 02/01/2027. Record: none.

## Intent

> à đúng rồi nhắc mới nhớ còn cả việc xây tất cả những cái liên quan đến seo sủng các kiểu cho đẹp mắt nhất, đầy đủ background, favicon, preview link,..., rồi tất cả các loại seo mọi thứ phải được đo tối ưu và seo tốt nhất triệt để cho t. cài đặt tất cả các skills cần thiết thông qua find skills

> thông tin shop thật cứ kệ chưa có cứ all prod đi

> mở đi ko sao cả

> t muốn tất cả seo sugnr hay mọi task là phải chất lượng nhất và tối ưu nhất, ko dừng mức cơ bản gì cả. làm triệt để vào, ko cauar thả

> làm sao để kích seo trang trên cả google seo và ai seo mà ko mất phí thế? m thực hiện nghiên cứu kĩ lưỡng đi, đặc biệt hiện nay có quan trọng phần ai seo nữa chứ ko chỉ seo thường, nghiên cứu kĩ để còn ra optimize và chất lượng cao nhất cho web

Chủ dự án, trong chat ngày 02/01/2027. Câu thứ hai và thứ ba quyết định: web mở ở địa chỉ chính và được lập chỉ mục ngay, dù thông tin shop còn là mẫu.

Hôm nay một link của shop gửi qua Zalo hay Facebook thường không có ảnh, title của trang loại chỉ là "Sofa", biểu tượng trên tab không phải của shop, và cả demo đang bị một header chặn khỏi Google. Sau thay đổi này mọi trang gửi đi đều có ảnh đẹp của shop, mỗi trang nói rõ nó có gì cho người, Google và AI, và CI báo khi một trang mất những thứ đó.

"Background" được hiểu là **nền của ảnh xem trước**: màu nhạt và hình khối của loại món, đúng hệ thiết kế đang có. Không đổi nền của web.

Ràng buộc: gói miễn phí; máy chủ 2 CPU, 2 GB; repo công khai; không viền, không bóng; không bịa đánh giá, điểm, địa chỉ.

Ngoài phạm vi: trang riêng cho từng showroom (chờ địa chỉ và ảnh thật, xem "Để sau"), feed Merchant Center, viết thêm bài Cẩm nang.

Bằng chứng về AI và từ khóa: [nghien-cuu.md](nghien-cuu.md). Hình đã dựng thử: [xem-truoc.jpg](xem-truoc.jpg).

## Đã đo

Trên demo, 02/01/2027, chỉ đọc. Lighthouse 13.9.1, mobile; máy đo đang bận nên điểm Performance chỉ để tham khảo.

| Điều đo                                        | Hiện nay                                                                                     |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Header `X-Robots-Tag`                          | `noindex, nofollow` trên mọi trang đã xem và trên `/anh/*`; không có trong repo              |
| Lighthouse SEO                                 | 69 ở cả 7 loại trang, lỗi duy nhất là header trên                                            |
| Accessibility, Best practices                  | 100 ở cả 7 loại trang                                                                        |
| Trang không có `og:image`                      | trang chủ, danh mục, từng loại, hỗ trợ, danh sách bài                                        |
| Title                                          | "Khánh Linh", "Sofa", "Hỗ trợ", "Cẩm nang"; chỉ trang món có tên shop                        |
| Link tới trang món dùng đúng địa chỉ canonical | 0 trên 117; tất cả mang `?mau=`                                                              |
| JSON-LD                                        | chỉ `Product` (một giá, một ảnh) và `Article` (không tác giả)                                |
| Sitemap                                        | không `lastmod`, không ảnh                                                                   |
| Biểu tượng                                     | một `favicon.ico`; các tệp `apple-touch-icon.png`, `favicon.svg`, `site.webmanifest` đều 404 |
| LCP                                            | trang chủ 1,5 s, loại 1,9 s, món 1,8 s, bài 2,5 s, phòng 2,5–3,0 s (4 lần)                   |
| TBT                                            | danh mục 40 ms, loại 240, món 360, hỗ trợ 340–1300 (4 lần), phòng 500–1840 (4 lần)           |
| CLS                                            | 0–0,001                                                                                      |
| Tổng tải                                       | 413–699 KiB                                                                                  |

## Requirements

Xếp theo cái được.

**Được vào Google**

1. Ở địa chỉ chính, trang công khai trả 200, không có header `X-Robots-Tag: noindex`; demo chuyển hướng 301 hoặc 308 tới cùng đường dẫn ở địa chỉ chính. Canonical, `og:url`, sitemap và robots.txt chỉ dùng địa chỉ chính. `/dashboard`, đăng nhập, tìm kiếm, đã lưu, 404 vẫn noindex. Người viết chính làm phần máy chủ. Proved by: `curl -I` sau khi phát hành cho một trang mỗi loại và một ảnh, ghi vào `review.md`; phần địa chỉ và noindex có e2e của mục 15.
2. Mỗi trang công khai có title và mô tả riêng đúng bảng ở Design, title tối đa 60 ký tự khi dữ liệu mẫu, không lặp lại trên toàn sitemap. Tên dài do nhân viên gõ không bị cắt. Proved by: e2e đọc mọi địa chỉ trong sitemap.
3. Link tới trang món dùng địa chỉ không có `?mau=` khi màu đang hiện là màu mặc định; màu khác vẫn giữ `?mau=`. Proved by: e2e trang chủ, danh mục, một phòng; khi lọc theo màu thì bấm thẻ vẫn mở đúng màu đó.
4. Sitemap có `lastmod` là lần sửa cuối thật của món, phòng, bài (giờ kèm múi); trang danh sách không có `lastmod`. Có `image:image` với `image:loc` cho ảnh món (mọi màu), ảnh phòng, ảnh bìa bài. Không `priority`, không `changefreq`. Proved by: e2e đọc sitemap, sửa một món trong dashboard, đọc lại: chỉ `lastmod` của món đó đổi.
5. IndexNow: sau khi đăng, sửa, ẩn hoặc khôi phục món, bài, phòng đang hoặc vừa công khai, dashboard báo địa chỉ đó. Bản nháp không bao giờ được báo. Việc báo chạy sau khi đã lưu, không được chờ, tối đa 5 giây; lỗi chỉ vào log. Chỉ gửi khi `APP_URL` là `https`. Proved by: test hàm của dashboard với máy chủ HTTP giả: đúng địa chỉ, không gửi bản nháp, máy chủ treo hoặc trả 500 thì lần lưu vẫn thành công và không chậm đi; e2e tải được tệp khóa.

**Đẹp khi gửi link**

6. Mọi trang công khai có `og:image` là JPEG 1200×630, dưới 300 KB, kèm rộng, cao, `alt`; thêm `og:site_name` và `twitter:card = summary_large_image`. Món có nền và hình khối của loại; phòng, bài, món có ảnh đục dùng ảnh thật cắt theo điểm lấy nét; trang chủ, hỗ trợ, danh sách bài dùng ảnh tĩnh. Ảnh không có chữ giá. Proved by: e2e tải ảnh của từng loại trang, đọc kích thước bằng sharp; người soát xem ảnh thật của ít nhất 2 món mỗi loại.
7. Đường làm ảnh không thể bị dùng để làm nghẽn máy: sai tên 404, có dấu hỏi 404, sai phiên bản thì chuyển 302 sang phiên bản đúng mà không dựng ảnh, mỗi lúc dựng một ảnh, tối đa 4 yêu cầu chờ, quá thì 503 `no-store`. Nhiều yêu cầu cùng một ảnh dùng chung một lần dựng. Proved by: test đường ảnh cho từng nhánh; đo thời gian và RAM ở container web giới hạn như `compose.yaml`.
8. Bộ biểu tượng của shop: chữ "K" trên hình hoa vàng, phẳng, không viền, không bóng; gồm các tệp ở Design. Cùng `favicon.ico` cho dashboard. Proved by: e2e: mọi tệp được khai trong HTML và manifest trả 200, đúng loại, đúng kích thước; xem bằng mắt ở 16 px.

**Cho người, Google và AI hiểu trang**

9. Trang món: ngay dưới tên có một câu sự thật nhìn thấy được, dựng từ dữ liệu (mẫu ở Design). Thiếu dữ kiện nào thì bỏ cụm đó. Proved by: e2e không JavaScript đọc được câu này; test cho món thiếu từng dữ kiện.
10. Trang loại có phần chữ dưới danh sách: một câu tính từ dữ liệu, một câu hỏi làm tiêu đề H2 và câu trả lời. Chỉ ở trang đầu không lọc. Trang chủ và phòng có đoạn mở đầu. Proved by: e2e từng loại; trang 2 và trang đã lọc không có phần này.
11. Liên kết nội bộ: món → phòng có món đó và bài có thẻ món đó; loại → tối đa 3 bài có món của loại. Không có thì không hiện khối. Proved by: e2e bấm đi được; món không thuộc phòng nào thì không có tiêu đề trống.
12. JSON-LD đúng bảng ở Design, chỉ nêu điều trang đang cho thấy. Giá trị mẫu **không bao giờ** xuất hiện trong JSON-LD; nhân viên thay bằng giá trị thật thì phần đó tự có. Proved by: e2e với dữ liệu mẫu không thấy giá trị mẫu; đổi điện thoại và địa chỉ showroom trong dashboard thì `FurnitureStore` xuất hiện ở trang hỗ trợ.

**Cẩm nang**

13. Bài có từ 3 H2 hiện mục lục với link nhảy tới từng H2. Trình soạn thêm được bảng có hàng tiêu đề, dán bảng từ Word hay Google Docs giữ được hàng và cột, tối đa 6 cột, 50 hàng. Bảng rộng cuộn ngang trong khung của nó ở 360 px, khung nhận được bàn phím. Bài cũ đọc y như trước. Proved by: e2e soạn, đăng, xem; test schema cho bài cũ, bảng lệch cột, quá cỡ.
14. Bài có ô "Người viết" và "Giới thiệu ngắn", không bắt buộc; trống thì ghi "Khánh Linh". "Cập nhật ngày …" chỉ hiện khi có lần lưu nội dung sau ngày đăng; ẩn, hiện lại không tính. Proved by: e2e sửa bài thấy ngày mới, ẩn rồi hiện lại không đổi ngày; migration được chạy với bản web trước đó.

**Giữ được lâu dài**

15. CI đỏ khi một loại trang mất title, mô tả, canonical, ảnh xem trước hoặc JSON-LD hợp lệ. Proved by: một bảng test trong `seo.spec.ts` chạy qua mọi loại trang; thử bỏ từng thứ một, thấy đỏ từng lần.
16. CI chạy Lighthouse cho 7 loại trang, đòi SEO, Accessibility, Best practices đều 100. **Không** chặn theo điểm Performance: cùng một trang phòng cho 70, 80, 81 trong ba lần. Cân nặng và CLS đã có `weight.spec.ts` và `layout-shift.spec.ts` chặn. Proved by: chạy 3 lần liên tiếp đều xanh; thêm `noindex` vào một trang thì đỏ.
17. Mức phải đạt khi phát hành, Lighthouse mobile, trung vị 5 lần, máy rảnh, từng loại trang: LCP ≤ 2,5 s, CLS ≤ 0,05, TBT ≤ 300 ms, tổng tải ≤ 700 KiB, JS và CSS dưới mức 230 000 byte đang có. INP thật (≤ 200 ms) chỉ có khi đủ khách, xem ở Search Console. Phòng và hỗ trợ là hai trang phải sửa: đo trước xem gì chiếm luồng chính rồi mới sửa. Hết việc hợp lý mà chưa đạt thì ghi số và báo, không giữ bản phát hành. Proved by: bảng trước và sau trong `review.md`.
18. Hướng dẫn cho chủ shop có danh sách "Việc chỉ chủ shop làm được" ở cuối spec. Proved by: người soát mở từng link.

## Design

### Title và mô tả

Mọi title trừ trang chủ kết thúc bằng " | Khánh Linh". Số đếm lấy từ dữ liệu. Không ghi giá trong mô tả: bản xem trước được Facebook giữ lại và sẽ cũ. Cột số là số ký tự của title, của mô tả.

| Trang         | Title                                                 | Mô tả                                                                                                                                            | Dài     |
| ------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| Trang chủ     | Nội thất Khánh Linh: sofa, bàn ghế, giường, tủ, đèn   | Sofa, bàn ghế, giường, tủ và đèn có sẵn. Xem giá, màu, kích thước từng món, rồi hỏi shop qua Zalo. Giao và lắp tận nhà ở Hà Nội, TP.HCM.         | 51, 136 |
| Tất cả        | Tất cả nội thất: sofa, bàn ghế, giường, tủ, đèn       | 44 mẫu nội thất có ảnh, giá và kích thước. Lọc theo màu, theo giá, rồi hỏi shop qua Zalo.                                                        | 60, 89  |
| Trang n       | {title của trang 1, phần trước dấu hai chấm}, trang 2 | {mô tả của trang 1} Trang 2.                                                                                                                     | 37      |
| Bán chạy      | Nội thất bán chạy                                     | 12 món khách mua nhiều nhất ở Khánh Linh. Xem ảnh, giá, kích thước và hỏi shop qua Zalo.                                                         | 30, 88  |
| Giảm giá      | Nội thất đang giảm giá                                | 6 món đang giảm giá ở Khánh Linh. Xem giá cũ, giá mới, kích thước và hỏi shop qua Zalo.                                                          | 35, 87  |
| Sofa          | Sofa phòng khách, căn hộ nhỏ và nhà phố               | 8 mẫu sofa có ảnh, giá, màu và kích thước từng mẫu. Lọc theo màu, theo giá, rồi hỏi shop qua Zalo.                                               | 52, 98  |
| Ghế           | Ghế ăn, ghế bành, ghế làm việc                        | như sofa, thay tên loại                                                                                                                          | 43      |
| Bàn           | Bàn ăn, bàn trà, bàn làm việc                         | như trên                                                                                                                                         | 42      |
| Giường        | Giường ngủ cho phòng ngủ gia đình                     | như trên                                                                                                                                         | 46      |
| Tủ            | Tủ thấp, tủ ngăn kéo, tủ đầu giường                   | như trên                                                                                                                                         | 48      |
| Đèn           | Đèn bàn, đèn thả, đèn chùm                            | như trên                                                                                                                                         | 39      |
| Khác          | Đồ nội thất khác                                      | {n} món nội thất khác có ảnh, giá và kích thước. Hỏi shop qua Zalo.                                                                              | 29      |
| Món           | Sofa Mây 3 chỗ, vải, chân gỗ                          | Mô tả của món nếu có; không thì: Sofa Mây 3 chỗ: vải, chân gỗ, rộng 210 × sâu 90 × cao 82 cm, 3 màu. Xem ảnh, giá từng màu và hỏi shop qua Zalo. | 41, 111 |
| Phòng         | Nội thất phòng khách: chọn món theo ảnh               | Phòng khách bày sẵn 4 món: bấm vào món trong ảnh để xem tên, giá và tổng tiền cả phòng, rồi hỏi shop qua Zalo.                                   | 52, 110 |
| Hỗ trợ        | Giao hàng, bảo hành, đổi trả và showroom              | Phí và ngày giao, lắp đặt, bảo hành, đổi trả, câu hỏi thường gặp và địa chỉ showroom Khánh Linh.                                                 | 53, 96  |
| Danh sách bài | Cẩm nang chọn và giữ đồ nội thất                      | Cách đo phòng, chọn kích thước, chọn chất liệu và giữ đồ gỗ, sofa, nệm bền hơn. Bài do shop Khánh Linh viết.                                     | 45, 108 |
| Bài           | {tên bài}                                             | {tóm tắt}                                                                                                                                        |         |

Loại nào hết món thuộc nhóm đã nêu trong title thì người sửa chữ ở `vi.json`; không đưa các chữ này vào dashboard. Tìm kiếm và đã lưu giữ title cũ.

Các thẻ chung: `robots` thành `index, follow, max-image-preview:large`; `og:site_name` "Nội thất Khánh Linh"; `theme-color` `#ffffff`. H1 giữ nguyên.

### Ảnh xem trước

Ảnh món cắt thẳng về 1200×630 mất chân sofa và nửa cái đèn (đã thử), nên phải dựng.

- Địa chỉ: `/anh/chia-se/<san-pham|danh-muc|theo-phong|bai-viet>/<slug>-<v>.jpg`. `v` là 8 ký tự đầu SHA-256 của mã ảnh, điểm lấy nét, màu, hình và số phiên bản bố cục. Đổi ảnh là đổi địa chỉ, vì Facebook nhớ theo địa chỉ ảnh.
- Món: nền là màu nhạt của loại, ở giữa là hình khối của loại cỡ 600 px, trên là ảnh đã tách nền đặt vừa 1000×530. Cắt theo `box` đã lưu, không dò lại. JPEG 82. Đã thử: 17–33 KB, 320–585 ms trên PC.

| Màu loại | Nền       | Hình      |
| -------- | --------- | --------- |
| sky      | `#dff2fe` | `#b8e6fe` |
| blush    | `#ffe2e2` | `#ffc9c9` |
| leaf     | `#dcfce7` | `#b9f8cf` |
| butter   | `#fef3c6` | `#fee685` |
| không có | `#f4f4f5` | `#e4e4e7` |

- Loại: như món, dùng ảnh đại diện của loại. Loại không có ảnh, "Tất cả", bán chạy, giảm giá: ảnh tĩnh.
- Ảnh tĩnh `/chia-se-v1.jpg`: nửa trái nền `#f4f4f5`, chữ "Khánh Linh" như logo, dòng "Nội thất có sẵn, giao và lắp tận nhà"; nửa phải là ảnh phòng khách.
- Trả `Cache-Control: public, max-age=31536000, immutable`; Cloudflare giữ. Không lưu vào R2, không phải dựng lại dữ liệu cũ. Món bị ẩn thì 404.
- `sharp` đã có trong repo; web cần khai `external` và `traceDeps` như `apps/dashboard/vite.config.ts`. Giữ `concurrency(2)` và tắt cache như `photos.server.ts`.
- Một ảnh cho một món, không theo màu trong `?mau=`.

### Biểu tượng

Nguồn là [mark.svg](mark.svg): chữ K của Allo đã thành đường nét, mực `#18181b` trên `#ffb900`, hình `cookie4` của logo.

| Tệp trong `apps/web/public/`                          | Cỡ                                                                           | Nền      |
| ----------------------------------------------------- | ---------------------------------------------------------------------------- | -------- |
| `favicon.ico`                                         | 16, 32, 48                                                                   | trong    |
| `icon.svg`                                            |                                                                              | trong    |
| `icon-96.png`, `icon-192.png`, `icon-512.png`         | theo tên                                                                     | trong    |
| `icon-maskable-512.png`, `apple-touch-icon.png` (180) | theo tên                                                                     | vàng kín |
| `site.webmanifest`                                    | tên "Nội thất Khánh Linh", ngắn "Khánh Linh", `display: browser`, `lang: vi` |          |

Google không liệt kê SVG trong các định dạng favicon nó nhận, nên vẫn cần ICO và PNG. Sinh các tệp bằng sharp một lần rồi commit; không thêm bước build.

### Chữ trên trang

Câu sự thật của món: "Sofa vải, chân gỗ, rộng 210 × sâu 90 × cao 82 cm, 3 màu, giá từ 12.900.000đ. Có sẵn, giao và lắp tận nhà." Tình trạng theo dữ liệu (có sẵn, đặt làm, hết hàng). Thêm tên thành phố chỉ khi lấy được từ danh sách showroom.

Câu tính của loại: "8 mẫu sofa, giá từ {thấp nhất} đến {cao nhất}." Tiếp theo:

| Loại   | Câu hỏi (H2)                      | Trả lời                                                                                                               |
| ------ | --------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Sofa   | Chọn sofa thế nào cho vừa phòng?  | Đo bức tường sẽ kê, rồi đo cửa, thang máy và khúc cua mà sofa phải đi qua. Vải thoáng và có nhiều màu, da dễ lau hơn. |
| Ghế    | Ghế cao bao nhiêu thì vừa bàn?    | Mặt ghế nên thấp hơn mặt bàn 25–30 cm. Ghế có tay vịn thì đo thêm chiều cao tay vịn để đẩy lọt gầm bàn.               |
| Bàn    | Chọn bàn cỡ nào cho đủ người?     | Mỗi người cần khoảng 60 cm cạnh bàn, và nên chừa 80 cm sau ghế để kéo ra. Bàn trà nên cao gần bằng mặt ngồi của sofa. |
| Giường | Kê giường cần chừa bao nhiêu chỗ? | Chọn khung theo đúng cỡ nệm, rồi chừa khoảng 60 cm ở bên lên xuống để đi lại.                                         |
| Tủ     | Cần đo gì trước khi mua tủ?       | Đo rộng, sâu, cao của chỗ kê, cộng khoảng trống để mở cánh hoặc kéo ngăn. Tủ cao nên bắt vào tường.                   |
| Đèn    | Treo đèn thả cao bao nhiêu?       | Trên bàn ăn, đáy đèn nên cách mặt bàn 70–80 cm để đủ sáng mà không chắn tầm nhìn.                                     |
| Khác   | không có                          |                                                                                                                       |

Mở đầu trang chủ, dưới phần đầu trang: "Khánh Linh bán sofa, bàn ghế, giường, tủ và đèn. Mỗi món có ảnh, giá, màu và kích thước; chọn xong thì hỏi shop qua Zalo." Mở đầu phòng: "{Phòng} này có {n} món, tổng {giá}. Bấm vào từng món để xem kích thước và màu." Bỏ tổng khi trang đã hiện đúng số đó ngay cạnh.

Các chữ này ở `messages/vi.json`. Chỉ người viết và giới thiệu ngắn của bài vào dashboard, vì chỉ hai thứ đó đổi theo từng bài.

### JSON-LD

| Trang       | Kiểu                                                                                              | Ghi chú                                                                                          |
| ----------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Trang chủ   | `WebSite`, `Organization`                                                                         | tên "Nội thất Khánh Linh", tên khác "Khánh Linh"; logo `icon-512.png`; điện thoại khi là số thật |
| Hỗ trợ      | một `FurnitureStore` mỗi showroom                                                                 | chỉ khi địa chỉ và điện thoại đều thật; điện thoại dạng `+84…`; giờ mở cửa đi cùng               |
| Món         | `Product`, hoặc `ProductGroup` có `hasVariant` và `variesBy` khi nhiều lựa chọn; `BreadcrumbList` | mỗi biến thể có giá, tình trạng, ảnh, địa chỉ `?mau=`; `productGroupID` là mã món; mọi ảnh       |
| Bài         | `Article`, `BreadcrumbList`                                                                       | `Person` khi có tên người viết, không thì `Organization`; `dateModified` là ngày đang hiện       |
| Loại, phòng | `BreadcrumbList`                                                                                  | theo nút quay lại đang có; không thêm breadcrumb nhìn thấy                                       |

Giá trị mẫu là: `0900000000`; e-mail kết thúc `.example`; chữ bắt đầu "Bản mẫu"; hai địa chỉ showroom trong `import-sample.ts` (so sau khi gộp khoảng trắng, vì nguồn có dấu cách cứng). Để một chỗ, `packages/db/src/sample-values.ts`; `import-sample.ts` cũng lấy từ đó nên hai bên không lệch nhau.

### Dữ liệu và bài viết

- `lastmod`: lần ghi mới nhất trong `revision` của món và phòng, `post.updatedAt` của bài. Đổi khuyến mãi không đổi `lastmod`.
- Ngày cập nhật của bài: lần `saved` hoặc `restored` mới nhất trong `revision` sau `publishedAt`, khác ngày theo giờ Việt Nam.
- Migration chỉ thêm hai cột được phép trống `author_name`, `author_note`; bản web cũ không đọc chúng. Trường mới trong `postSchema` là tùy chọn, để bản lưu cũ trong lịch sử vẫn khôi phục được.
- Bảng: `@tiptap/extension-table` đúng phiên bản 3.35.3. Đây là phụ thuộc mới duy nhất: tự viết chọn ô, thêm hàng và dán bảng là nhiều mã hơn hẳn. Chỉ dashboard tải nó. Ô chỉ chứa đoạn chữ; không gộp ô; hàng đầu là `th scope="col"`.
- Khóa IndexNow là chuỗi công khai theo thiết kế, nằm ở `apps/web/public/<khóa>.txt` và một hằng trong `packages/core`; không phải bí mật.

### Hiệu năng

Thêm `fetchpriority=high` cho preload ảnh LCP ở trang món và trang loại (phòng, trang chủ đã có). Sửa `sizes` ở nơi Lighthouse báo ảnh thừa 32–141 KiB. Chưa biết vì sao phòng và hỗ trợ nặng; đo trước.

## Approaches considered

- **Ảnh xem trước.** Dùng thẳng ảnh món: rẻ nhất, nhưng cắt mất món. Dựng lúc tải ảnh lên: nhanh khi xem, nhưng phải chạy lại cho ảnh cũ và khi đổi bố cục. Dựng khi có người hỏi rồi để Cloudflare giữ: **chọn**, không có kho thứ hai để giữ đồng bộ. Satori hoặc trình duyệt: thêm phụ thuộc mà ảnh không có chữ.
- **Trang đã lọc.** Giữ canonical về trang không lọc. Chặn bằng robots.txt thì link đã lọc gửi lên Facebook mất ảnh, và số địa chỉ (khoảng 500) chưa đáng lo.
- **Biểu tượng.** Chữ "i" có chấm hoa giống logo hơn nhưng không đọc được ở 16 px. Chọn "K".
- **Lighthouse.** `pnpm dlx lighthouse@13.9.1` với Chromium của Playwright, không thêm phụ thuộc. Lighthouse CI có máy chủ riêng, không cần.

### Bỏ ra vì nguồn gốc nói không có tác dụng

| Lời khuyên                                                 | Vì sao bỏ                                               |
| ---------------------------------------------------------- | ------------------------------------------------------- |
| `meta keywords`, `priority`, `changefreq`, `rel=next/prev` | Google không dùng                                       |
| `FAQPage`, `HowTo`, ô tìm kiếm trong kết quả               | Google đã bỏ; FAQ từ 07/05/2026                         |
| `ItemList` cho danh sách món                               | băng chuyền của Google không nhận loại này              |
| Chính sách giao, đổi trong JSON-LD, giá gạch               | chỉ cho trang mua được ngay trên web; shop bán qua Zalo |
| `llms.txt`, viết riêng cho AI, cắt nhỏ nội dung            | Google nói không cần                                    |
| Trang cho từng quận, bài viết hàng loạt                    | bị coi là spam                                          |
| Ngày cập nhật ở trang món                                  | đi cùng ít lượt dẫn hơn                                 |
| `hreflang`                                                 | web có một thứ tiếng                                    |

Nguồn: tài liệu Google Search Central, đọc ngày 02/01/2027, và các mục 1 và 3 của `nghien-cuu.md`.

## Safe because

Mọi dữ liệu mới gửi ra chỉ lấy từ những gì khách đã xem được, và không có đường ghi nào từ phía khách. Đường làm ảnh là chỗ duy nhất khách khiến máy chủ tính nhiều; nó chỉ nhận tên có thật, mỗi món một địa chỉ, và có giới hạn ở mục 7. Cách dựng ảnh đã chạy thử bằng sharp với ảnh thật của demo.

- Thời gian và RAM dựng ảnh trên VPS: `unproven`, đo trong container giới hạn ở mục 7, rồi đo một lần sau phát hành.
- `sharp` chạy trong bản build của web: `unproven`, mục 6 chạy trên bản build. Dashboard đã chạy theo cách này.
- Zalo đọc thẻ nào, cỡ ảnh nào, giữ bao lâu: `unproven`, không tìm được tài liệu. Chọn JPEG cho chắc. Dán 5 link vào Zalo sau khi phát hành.
- Cloudflare có giữ `/anh/chia-se/*`: `unproven`, gọi hai lần sau phát hành và đọc `cf-cache-status`.
- Google có lập chỉ mục và xếp hạng ra sao: không ai hứa được.

## Areas of concern

1. **44 món giá mẫu và 13 bài mẫu sẽ lên Google như thật.** Chủ dự án đã chọn mở. Giá mẫu không có dấu hiệu nhận ra nên vẫn nằm trong JSON-LD. Khi có hàng thật, hãy ẩn món mẫu thay vì sửa nó thành món khác.
2. Số 0900 000 000 vẫn nhìn thấy trên trang; spec chỉ giữ nó khỏi JSON-LD. Khách thật sẽ bấm Zalo vào số đó.
3. Giờ mở cửa, phí giao, bảo hành, "Hà Nội, TP.HCM" cũng là mẫu mà không có dấu hiệu.
4. Ảnh mẫu từ `prototype/` chưa rõ quyền dùng công khai. Ảnh tĩnh và ảnh xem trước dùng chính các ảnh đó.
5. Chữ tư vấn ở trang loại là kiến thức chung, chủ shop nên đọc lại.
6. Một bản web cũ hơn không biết khối bảng. Nếu phải quay lui sau khi đã đăng bài có bảng, bài đó có thể lỗi. Cần thử với bản trước; nếu lỗi thì phát hành phần đọc trước phần soạn.
7. Zalo có thể cắt ảnh vuông ở giữa; sofa sẽ mất hai đầu.
8. Mục 13 và 14 tốn công nhất. Hết giờ thì cắt bảng trước, rồi người viết; mục lục giữ lại.

## Fresh read

not run yet

## Chia việc

Ba người, không ai sửa tệp của người khác. **Bước 0 do A làm một mình rồi commit**, vì nó chạm các tệp chung; B và C bắt đầu từ commit đó:

- toàn bộ chữ mới trong `apps/web/messages/vi.json`, lấy từ spec này;
- chữ ký mới của `publicPage` (nhiều khối JSON-LD) và hàm trả địa chỉ ảnh xem trước;
- chuyển `describeProduct`, title và mô tả của món sang `features/product/facts.ts`;
- các dòng `exports` cho tệp mới trong `packages/*/package.json`; chuyển `listSitemap` sang `packages/db/src/sitemap.server.ts`; `sample-values.ts`.

|     | A: đầu trang, ảnh, biểu tượng                                                                                                                                                                                                                                                                                                       | B: Cẩm nang và dashboard                                                                                                                                                                                                                                                                                     | C: nội dung trang và tốc độ                                                                                                                                                                    |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mục | 2, 4, 6, 7, 8, 12, 15                                                                                                                                                                                                                                                                                                               | 5, 13, 14                                                                                                                                                                                                                                                                                                    | 3, 9, 10, 11, 16, 17                                                                                                                                                                           |
| Mã  | `apps/web/src/lib/**`, `src/routes/**`, `public/**` (trừ khóa IndexNow), `vite.config.ts`, `features/product/facts.ts`, `features/help/facts.ts`, `features/catalogue/titles.ts`, `features/rooms/head.ts`; `packages/db/src/{sitemap.server,sample-values}.ts`, `packages/db/scripts/import-sample.ts`; `apps/dashboard/public/**` | `apps/dashboard/src/**`, `apps/dashboard/messages/vi.json`, `apps/dashboard/package.json`, `pnpm-lock.yaml`; `packages/db/src/{post,posts.server,schema.server,shop.server}.ts`, migration; `packages/core` phần IndexNow; `apps/web/public/<khóa>.txt`; `apps/web/src/features/articles/**` kể cả `head.ts` | `apps/web/src/features/{home,product,catalogue,rooms,help,shell}/**` trừ các tệp của A; `packages/db/src/links.server.ts` (mới: phòng, bài, khoảng giá); `tooling/` và `ci.yml` cho Lighthouse |
| E2e | `seo.spec.ts`, `share-image.spec.ts` (mới), `ban-1-storefront.spec.ts`                                                                                                                                                                                                                                                              | `articles.spec.ts`, `posts.spec.ts`                                                                                                                                                                                                                                                                          | `product`, `catalogue`, `home`, `rooms`, `help`, `no-script`, `weight`, `layout-shift`                                                                                                         |

`fetchpriority` của preload nằm ở route nên A làm. A cũng đổi danh sách title đang được test cũ đọc. C đo phòng và hỗ trợ trước khi sửa. Người viết chính giữ mục 1, 18, đo cuối của mục 17, và ghép ba nhánh theo thứ tự A, B, C.

## Việc chỉ chủ shop làm được

Chép vào hướng dẫn. Chi tiết và link ở mục 2 của `nghien-cuu.md`.

1. Trong dashboard, thay số điện thoại, Zalo, e-mail, địa chỉ showroom, giờ mở cửa, chính sách và chữ pháp lý bằng thông tin thật. Việc này lợi nhất.
2. Ẩn món và bài mẫu khi có hàng thật; đưa ảnh thật của shop lên.
3. Cloudflare: tắt Bot Fight Mode, cho phép bot tìm kiếm và bot AI, tắt Bot Preference Sync.
4. Google Search Console: thêm tên miền bằng bản ghi TXT, gửi `sitemap.xml`, xin lập chỉ mục trang chủ và các trang loại.
5. Google Business Profile cho từng showroom có thật, tên đúng như biển hiệu.
6. Bing Webmaster Tools (nhập từ Search Console) và Cốc Cốc.
7. Tên, địa chỉ, điện thoại giống hệt nhau ở web, Google, Facebook, Zalo.
8. Mỗi tháng hai bài tự viết, có ảnh và số đo thật. Ba bài đầu: kích thước bàn ăn theo số người; chọn sofa cho phòng khách nhỏ; gỗ sồi, gỗ cao su và MDF.
9. Xin khách thật đánh giá trên Google sau khi giao. Không tự viết, không đổi quà.

## Open questions carried forward

- Để sau: trang cho từng showroom khi có địa chỉ và ảnh thật; feed cửa hàng của Merchant Center khi giữ được tồn kho đúng.
- Zalo hiện link của shop ra sao: dán thử sau khi phát hành.
