# Nghiên cứu: được tìm thấy trên Google và trong câu trả lời của AI, không mất phí

Ngày tra: 2027-01-02. Số trong ngoặc vuông là nguồn ở cuối file.

**Độ mạnh của bằng chứng:** **A** = bên vận hành tự công bố. **B** = nghiên cứu có phương pháp và số liệu, phần lớn chỉ là tương quan. **C** = bài viết lại, hoặc suy luận của người viết file này.

## Tóm tắt

- **SEO cho AI phần lớn vẫn là SEO.** AI Overviews và AI Mode lấy trang từ chỉ mục Google Tìm kiếm. Trang phải được lập chỉ mục và được phép hiện đoạn trích [1]. Cả hai đã mở ở Việt Nam, có tiếng Việt [2][3].
- **Ở Việt Nam, Google là chính:** 94,82% lượt tìm, Cốc Cốc 4,61%, Bing 0,35% (Statcounter, 12/2026) [4]. Bing vẫn đáng làm vì Copilot dùng nó.
- **Trang được AI dẫn nhiều là bài tư vấn, không phải trang bán hàng.** Trong nghiên cứu của SISTRIX, trang có Product schema được AI Overviews dẫn bằng 0,5 lần trang khác cùng web, trang có Article schema 2,0 lần [5]. "Cẩm nang" vì vậy là phần đáng đầu tư nhất.
- **Chặn ở ngoài mã:** lúc tra, `noi-that-khanh-linh.com` đã trỏ về Cloudflare nhưng không có bản ghi A hay AAAA, nên không mở được. Chưa sửa thì mọi việc dưới đây chưa có tác dụng. Vì thế cũng chưa thử được bot nào trên web thật.

## 1. Việc trong mã, xếp theo lợi ích

Đã có, không làm lại: HTML từ máy chủ, canonical, Open Graph, sitemap, robots.txt cho phép tất cả, JSON-LD `Product` và `Article`.

| #   | Làm gì                                                                                                                                                                     | Vì sao                                                                                                                                        | Bằng chứng                                                                                                                                                   | Công |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---- |
| 1   | **Cẩm nang: thêm khối bảng có hàng tiêu đề.** Trình soạn bài nay chỉ có đoạn, H2/H3, danh sách, ảnh, thẻ sản phẩm                                                          | Bảng kích thước, giá, chất liệu là thứ người mua hỏi. Microsoft khuyên dùng bảng và danh sách                                                 | A: [6][7]. B: bảng 1,5 lần, riêng ChatGPT 1,8 lần [5]                                                                                                        | Lớn  |
| 2   | **Cẩm nang: mục lục tự sinh từ H2, có link nhảy.** Hiện khi bài có từ 3 H2                                                                                                 | Dấu hiệu cấu trúc mạnh nhất trong nghiên cứu                                                                                                  | B: 1,7 lần; AI Mode 1,8 lần [5]. Google nói không cần cắt nhỏ nội dung cho AI [1], nên làm vì người đọc                                                      | Nhỏ  |
| 3   | **Cẩm nang: tác giả thật và ngày cập nhật.** Hiện tên, ảnh, một hai câu kinh nghiệm; ngày cập nhật chỉ hiện khi sửa nội dung thật. Thêm `author` kiểu `Person` vào JSON-LD | Cho thấy có người chịu trách nhiệm; nội dung mới được dẫn nhiều hơn                                                                           | A: `author` có trong tài liệu Article [8]. B: hộp tác giả 1,4 lần; ngày cập nhật 1,9 lần ở trang biên tập [5]; trang AI dẫn mới hơn kết quả Google 25,7% [9] | Vừa  |
| 4   | **Title, mô tả, H1 và 2 đến 4 câu mở đầu** cho trang chủ, từng loại, từng phòng. Nay title của loại chỉ là tên loại ("Sofa"); mô tả trang chủ không nhắc Hà Nội, TP.HCM    | Trang danh mục là nơi trả lời "sofa phòng khách nhỏ", "bàn ăn 6 ghế". Câu mở đầu nêu khoảng giá, cỡ, chất liệu, nơi giao, lấy từ dữ liệu thật | A: title và mô tả riêng cho từng trang [10]. B: meta description 1,2 lần [5]. Mức tăng thứ hạng: không ai đo cho shop này                                    | Vừa  |
| 5   | **Trang sản phẩm: một câu sự thật ngay dưới tên** (loại, chất liệu, rộng × sâu × cao, giá, tình trạng, nơi giao) và title có loại món cùng chất liệu                       | AI không đọc dữ kiện chỉ nằm trong JSON-LD, nên chữ phải thấy được. ChatGPT chọn món theo giá, mô tả và nội dung bên thứ ba                   | A: [11]. B: 7 nền tảng đều không trả lời được dữ kiện chỉ có trong FAQPage JSON-LD; mẫu rất nhỏ [12]                                                         | Nhỏ  |
| 6   | **Trang riêng cho từng showroom có thật**: địa chỉ, giờ, chỉ đường, ảnh thật, chỗ gửi xe, món đang trưng bày. JSON-LD `FurnitureStore` cho từng nơi                        | Trả lời "showroom nội thất hà nội"; là trang đích cho Google Business Profile                                                                 | A: mỗi địa điểm một `LocalBusiness`, dùng kiểu con cụ thể nhất [13]. Chỉ 2 trang: trang na ná cho từng quận là "doorway abuse" [14]                          | Vừa  |
| 7   | **Liên kết nội bộ hai chiều**: loại → bài tư vấn, bài → loại và món, món → bài kích thước. Breadcrumb thấy được, kèm `BreadcrumbList`                                      | Giúp Google tìm ra trang và hiểu quan hệ                                                                                                      | A: [10]. B: breadcrumb schema 1,0 lần, tức không giúp AI [5]; làm cho người dùng và Google                                                                   | Vừa  |
| 8   | **Ảnh:** `max-image-preview:large` trong `publicPage`; ảnh trong sitemap; JSON-LD `Product` liệt kê đủ ảnh thay vì một                                                     | Nội thất được tìm bằng mắt, qua Google Hình ảnh và Lens                                                                                       | A: [15][16]. Không khai thì Google dùng cỡ xem trước mặc định [16]                                                                                           | Nhỏ  |
| 9   | **Sitemap có `<lastmod>` đúng ngày sửa thật.** Không thêm `priority`, `changefreq`                                                                                         | Google dùng `lastmod` khi nó đúng một cách nhất quán, và bỏ qua hai trường kia                                                                | A: [17]                                                                                                                                                      | Nhỏ  |
| 10  | **IndexNow** khi đăng, sửa, ẩn món hay bài: một khóa công khai và một lệnh POST, lỗi thì bỏ qua                                                                            | Báo Bing, Yandex, Naver, Seznam, Yep, Amazon ngay. Google và Cốc Cốc không có trong danh sách                                                 | A: [18]. Chỉ là báo tin, không hứa lập chỉ mục                                                                                                               | Nhỏ  |
| 11  | `Organization` ở trang chủ: tên, logo, `sameAs` tới Facebook, YouTube, Zalo OA có thật                                                                                     | Giúp Google phân biệt shop với nơi trùng tên                                                                                                  | A: [19]. Với AI: không thấy tác dụng [20]                                                                                                                    | Nhỏ  |
| 12  | Hỏi đáp thật dạng chữ ở trang loại và cuối bài: H2/H3 là câu hỏi, câu đầu trả lời thẳng                                                                                    | Microsoft khuyên dạng hỏi đáp                                                                                                                 | A: [6][7]. B: câu hỏi làm H2 1,4 lần [5]                                                                                                                     | Nhỏ  |

**Để sau, có điều kiện:**

- **Feed sản phẩm cho Merchant Center.** Chỉ làm khi chủ shop đã mở được tài khoản ở mục 2, bước 6. ChatGPT Shopping chưa mở ở Việt Nam [21].
- **`FAQPage` JSON-LD.** Google bỏ kết quả FAQ từ 7/5/2026 [22]. SISTRIX thấy 1,5 lần, nhưng thử nghiệm có đối chứng của Ahrefs không thấy schema giúp gì [5][20]. Rẻ thì thêm, đừng kỳ vọng.
- **Ngày cập nhật trên trang sản phẩm: đừng làm.** Ở web bán hàng nó đi với ít lượt dẫn hơn (0,7 lần) [5].

**Đọc số của SISTRIX:** 96.418 URL, 17.380 tên miền, Đức, Áo và Thụy Sĩ, quý 2/2026; so trang được dẫn với trang không được dẫn cùng web. Đây là tương quan, chưa có số nào cho tiếng Việt.

## 2. Việc chỉ chủ shop làm được

Thời gian là ước lượng cho một người thao tác.

1. **Trỏ tên miền về web** trong Cloudflare, qua tunnel đã có. 10 phút. Kiểm tra: mở được trang chủ, `/robots.txt` và `/sitemap.xml` bằng 4G.
2. **Cloudflare, Security → Settings, lọc "Bot traffic"**. 5 phút.
   - AI Crawler and Agent access policies: Search, Agents, Training đều để **Allow**. Không muốn bị dùng để huấn luyện thì Training chọn _Disallow_, vẫn được dẫn nguồn. Đừng chọn _Block_ cho Training: nó chặn cả bot vừa tìm kiếm vừa huấn luyện [23].
   - Enable Bot Preference Sync: **tắt**. Bật cùng một chính sách chặn thì Cloudflare chèn lệnh cấm lên đầu robots.txt của web [24].
   - Bot Fight Mode: **tắt**. Nó thử thách bot trên cả tên miền và không tạo ngoại lệ được ở gói Free [25]. Perplexity cũng cảnh báo nó có thể chặn bot của họ [26].
   - AI Crawl Control → Crawlers: không bot nào ở trạng thái Block. Xem lại sau 2 tuần để biết bot nào đã tới.
3. **Google Search Console**: thêm tài sản kiểu Domain, xác minh bằng bản ghi TXT. 15 phút.
   - Gửi `sitemap.xml`; dùng URL Inspection xin lập chỉ mục trang chủ, 5 trang loại và 3 bài tốt nhất.
   - Settings → Search generative AI: giữ **Include**. Đây là mặc định, có từ 31/8/2026 [27].
4. **Google Business Profile cho từng showroom**. 30 phút mỗi nơi, cộng thời gian chờ xác minh.
   - Tên đúng như biển hiệu, không nhồi từ khóa; loại hình chính "Cửa hàng đồ nội thất"; giờ mở cửa, số điện thoại, ảnh thật; link tới trang showroom tương ứng.
   - Văn phòng ảo không đủ điều kiện [28]. Thứ hạng dựa vào độ liên quan, khoảng cách, độ phổ biến; không trả tiền để lên được [29].
   - Xin khách thật đánh giá sau khi giao hàng và trả lời từng cái. Không tặng quà đổi đánh giá, không tự viết.
5. **Bing Webmaster Tools**: nhập từ Search Console. 10 phút. Mục AI Performance cho xem trang nào được Copilot dẫn và cụm từ nào kéo nó tới [7]. Đây là số đo miễn phí trực tiếp nhất về AI.
6. **Google Merchant Center**. 1 đến 2 giờ, rồi chờ duyệt.
   - Việt Nam có trong danh sách hiện sản phẩm miễn phí, cả loại thường lẫn loại tại cửa hàng [30][31].
   - Web không thanh toán hợp với **free local listings**: quy định ghi rõ không cần thanh toán trực tuyến, nhưng phải có cửa hàng thật để khách xem và mua [32].
   - Loại thường thì **chưa chắc**: trang đích cần nút mua, thêm vào giỏ "hoặc cách đặt hàng tương tự" [33]. Nút Zalo có được tính hay không thì tài liệu không nói. Đừng khai như có thanh toán.
   - Cần tồn kho theo từng cửa hàng và phải giữ đúng. Không giữ được thì bỏ bước này.
7. **Cốc Cốc**: gửi trang và sitemap ở help.coccoc.com. 10 phút. Cốc Cốc tự nhận 574 triệu lượt tìm mỗi tháng [34].
8. **ChatGPT Business Hub**: thử nhận hồ sơ cửa hàng. 15 phút. Ngoài Mỹ, một số nơi nhận được bằng số điện thoại hoặc tên miền, tùy phương thức xác minh [35]. Chưa rõ Việt Nam có hay không.
9. **Cẩm nang: mỗi tháng 2 bài, tự viết.** 3 đến 4 giờ mỗi bài. Dùng thứ chỉ shop có: ảnh nhà khách (đã xin phép), số đo thật, lỗi hay gặp, giá thật. Google gọi đây là nội dung "non-commodity" và xếp nó trên mọi mẹo khác trong hướng dẫn [1].
10. **Được nhắc tới ở nơi khác, một cách thật.** 1 giờ mỗi tuần.
    - Tên, địa chỉ, số điện thoại giống hệt nhau trên web, Google, Facebook, Zalo OA.
    - YouTube: quay món thật, cách đo phòng. 18% lượt dẫn của AI Overviews tới trang không có thứ hạng là YouTube [36].
    - Pinterest: xác nhận web (miễn phí), ghim ảnh phòng kèm link [37]. Hiệu quả ở Việt Nam: không tìm được số liệu.
    - Facebook: Peec thấy một luồng nguồn của ChatGPT đưa ra trang Facebook của doanh nghiệp [38]. Zalo: không thấy bằng chứng nó giúp thứ hạng; giữ vai trò kênh chốt đơn.
    - Lượt nhắc thương hiệu đi cùng độ hiện diện trong AI Overviews (0,664), mạnh hơn backlink (0,218). Tương quan trên 75.000 thương hiệu, không phải nhân quả [39].

## 3. Lời khuyên phổ biến nhưng vô ích

| Lời khuyên                                | Sự thật                                                                                                                                                                                       | Nguồn            |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| Tạo `llms.txt`                            | Google bỏ qua nó. 97% file không được đọc lần nào trong tháng 5/2026. Không thấy tác dụng lên lượt dẫn. Trong các công cụ AI, GPTBot và Claude-Code (công cụ lập trình) đọc nhiều nhất        | A [1], B [5][40] |
| Thêm schema để AI dẫn nguồn               | 1.885 trang thêm JSON-LD so với 4.000 trang đối chứng: AI Mode +2,4% và ChatGPT +2,2% (không khác 0), AI Overviews −4,6%. Mọi trang đã được dẫn nhiều từ trước, nên không nói gì về trang mới | B [20]           |
| Cắt nội dung thành mẩu, viết riêng cho AI | Google nói không cần                                                                                                                                                                          | A [1]            |
| Mỗi biến thể từ khóa, mỗi quận một trang  | Vi phạm "scaled content abuse" và "doorway abuse"                                                                                                                                             | A [1][14]        |
| Viết hàng loạt bài bằng AI                | Cùng vi phạm trên khi mục đích là thao túng thứ hạng                                                                                                                                          | A [14]           |
| Mua link, mua lượt nhắc, đánh giá giả     | Link spam; lượt nhắc không thật không giúp như người ta tưởng                                                                                                                                 | A [1][14]        |
| Thẻ `meta keywords`, nhồi từ khóa         | Google không dùng; nhồi từ khóa là spam                                                                                                                                                       | A [10]           |
| Viết cho đủ 1.000 chữ                     | Bài dài được dẫn nhiều hơn chủ yếu vì cấu trúc tốt hơn                                                                                                                                        | B [5]            |
| Gắn "2027" vào title                      | Có tương quan 2,7 lần, nhưng tác giả nói rõ đây không phải mẹo title. Chỉ ghi năm khi bài thật sự được cập nhật                                                                               | B [5]            |
| Lên Bing là lên ChatGPT                   | ChatGPT dùng chỉ mục riêng và ít nhất 8 nguồn khác, gồm Google và Bing                                                                                                                        | B [38]           |

## 4. Từ khóa người Việt gõ thật

Nguồn: gợi ý tự động của Google (`hl=vi`, `gl=vn`), lấy ngày 2027-01-02. Gợi ý cho thấy người ta có gõ, **không cho biết số lượt tìm**. Chỉ dùng từ khớp với món shop có bán. Khi Search Console có số liệu thì thay bảng này.

| Trang trả lời         | Cụm từ                                                                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Trang chủ             | nội thất hà nội · nội thất tphcm · mua nội thất ở đâu                                                                                            |
| Showroom Hà Nội       | showroom nội thất hà nội · mua sofa ở đâu hà nội                                                                                                 |
| Showroom TP.HCM       | showroom nội thất tphcm · mua sofa ở đâu tphcm                                                                                                   |
| Loại: sofa            | sofa phòng khách nhỏ · sofa vải · sofa góc chữ l · sofa gỗ sồi · sofa giường thông minh · giá sofa phòng khách                                   |
| Loại: bàn             | bàn ăn 6 ghế · bàn ăn 4 ghế · bàn ăn tròn · bàn trà phòng khách · bàn làm việc tại nhà                                                           |
| Loại: giường          | giường ngủ gỗ tự nhiên · giường ngủ gỗ sồi · giường ngủ hiện đại                                                                                 |
| Loại: tủ, kệ          | tủ quần áo gỗ công nghiệp · kệ tivi phòng khách · tủ giày gỗ                                                                                     |
| Theo phòng            | nội thất phòng khách chung cư · nội thất phòng ngủ hiện đại đơn giản · nội thất phòng ăn hiện đại                                                |
| Cẩm nang: kích thước  | kích thước sofa tiêu chuẩn · kích thước bàn ăn 6 người · kích thước giường tiêu chuẩn · kích thước bàn trà sofa · kích thước kệ tivi phòng khách |
| Cẩm nang: chất liệu   | gỗ sồi có tốt không · gỗ sồi và gỗ cao su loại nào tốt hơn · gỗ mdf có bền không · gỗ óc chó có tốt không                                        |
| Cẩm nang: chọn và giữ | cách chọn sofa cho phòng khách nhỏ · cách vệ sinh sofa vải tại nhà · cách bảo quản đồ gỗ không bị mốc                                            |

**Ba bài nên viết trước:** kích thước bàn ăn theo số người (có bảng), cách chọn sofa cho phòng khách nhỏ (có bảng cỡ phòng và cỡ sofa), gỗ sồi so với gỗ cao su và MDF (có bảng so sánh).

## 5. Bot và chỉ mục của từng AI

robots.txt hiện tại (`User-agent: *`, `Disallow:` trống) đã cho phép tất cả. **Không cần sửa.** Liệt kê từng bot không thêm quyền gì.

| AI                           | Lấy nguồn từ đâu                        | Bot tìm kiếm                                     | Bot khi người dùng hỏi                          | Bot huấn luyện                                                           | Chạy JavaScript                                     |
| ---------------------------- | --------------------------------------- | ------------------------------------------------ | ----------------------------------------------- | ------------------------------------------------------------------------ | --------------------------------------------------- |
| Google AI Overviews, AI Mode | Chỉ mục Google [1]                      | `Googlebot`                                      |                                                 | `Google-Extended` chỉ là tên trong robots.txt, không phải bot riêng [41] | Có                                                  |
| Gemini                       | Google (C) [42]                         | `Googlebot`                                      |                                                 | `Google-Extended`                                                        | Có [43]                                             |
| ChatGPT                      | Chỉ mục riêng cộng đối tác [11][38][44] | `OAI-SearchBot`                                  | `ChatGPT-User`, có thể không theo robots.txt    | `GPTBot`                                                                 | Không [43]                                          |
| Copilot                      | Bing (C) [42]                           | `Bingbot`                                        |                                                 |                                                                          | Chưa kiểm chứng từ Microsoft                        |
| Perplexity                   | Chỉ mục riêng (C) [42]                  | `PerplexityBot`                                  | `Perplexity-User`, thường không theo robots.txt | Không có [26]                                                            | Không [43]                                          |
| Claude                       | Chủ yếu Brave (C) [42], cộng bot riêng  | `Claude-SearchBot`; Brave: `BraveSearchBot` [45] | `Claude-User`                                   | `ClaudeBot` [46]                                                         | Không đo riêng bot tìm kiếm; `ClaudeBot` không [43] |
| Cốc Cốc                      | Chỉ mục riêng                           | `coccocbot-web` (C) [47]                         |                                                 |                                                                          | Chưa kiểm chứng                                     |

- **Cho phép bot tìm kiếm và chặn bot huấn luyện là hai việc tách rời** ở OpenAI và Anthropic [44][46]. Đề xuất cho shop: cho phép cả hai, vì không có nội dung nào cần giữ kín.
- OpenAI cần khoảng 24 giờ để nhận thay đổi robots.txt [44].
- Số liệu JavaScript là của Vercel, 12/2024, đã cũ. Web này trả HTML từ máy chủ nên không bị ảnh hưởng, miễn là giá, kích thước và hỏi đáp có sẵn trong HTML đó.
- **Mặc định của Cloudflare, hai nguồn nói khác nhau.** Tài liệu Cloudflare (2/11/2026) ghi tên miền mới để Allow cả ba [23]. Nhiều bài báo lại nói từ 15/9/2026 mặc định chặn Agent và Training trên trang có quảng cáo. Tin tài liệu, nhưng vẫn mở ra xem.

**Mua sắm qua AI:** ChatGPT Shopping chỉ chạy ở Mỹ, nộp feed phải xin duyệt [21]. Google: xem mục 2, bước 6. Perplexity và Microsoft: không đọc được trang chính thức, chưa biết cho Việt Nam.

## 6. Bao lâu, và điều không ai hứa được

- Google: thay đổi có thể có tác dụng sau vài giờ hoặc vài tháng; thường nên chờ vài tuần rồi mới đánh giá [10].
- Ahrefs: chỉ 1,74% trang mới vào top 10 trong một năm; lọc còn trang tiếng Anh có nội dung thì 6,11%. 72,9% trang trong top 10 đã hơn 3 tuổi [48].
- Ước lượng cho shop này (C): tên shop sau 1 đến 4 tuần; cụm dài ít cạnh tranh sau 2 đến 6 tháng; "sofa", "nội thất hà nội" có thể trên một năm hoặc không bao giờ. Bản đồ có thể nhanh hơn web.
- **Không ai hứa được:** được lập chỉ mục, một thứ hạng, hay được AI nhắc tên. Google ghi rõ đáp ứng đủ yêu cầu vẫn không bảo đảm được thu thập, lập chỉ mục hay hiển thị [1]. Chỉ 38% trang được AI Overviews dẫn nằm trong top 10 [36].
- **Đo mỗi tháng, miễn phí:** Search Console (lượt hiện, cụm từ, phần AI), Bing AI Performance, AI Crawl Control, và số khách nói "thấy trên Google hoặc ChatGPT" khi nhắn Zalo.

## 7. Nguồn

Ngày là ngày ghi trên trang; "nd" là trang không ghi. Mọi trang được mở ngày 2027-01-02.

**Bên vận hành công bố**

- [1] Google, tối ưu cho AI trong Tìm kiếm, 2026-12-02: https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
- [2] Google, nơi có AI Overviews, nd: https://support.google.com/websearch/answer/14901683
- [3] Google, nơi có AI Mode, nd: https://support.google.com/websearch/answer/16011537
- [6] Microsoft, nội dung cho câu trả lời AI, 2025-10-08: https://about.ads.microsoft.com/en/blog/post/october-2025/optimizing-your-content-for-inclusion-in-ai-search-answers
- [7] Bing, AI Performance, 2026-02: https://blogs.bing.com/webmaster/February-2026/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview
- [8] Google, Article, nd: https://developers.google.com/search/docs/appearance/structured-data/article
- [10] Google, SEO Starter Guide, 2026-12-01: https://developers.google.com/search/docs/fundamentals/seo-starter-guide
- [11] OpenAI, mua sắm trong ChatGPT, khoảng 2026-12: https://help.openai.com/en/articles/11128490-improved-shopping-results-from-chatgpt-search
- [13] Google, LocalBusiness, 2026-09-08: https://developers.google.com/search/docs/appearance/structured-data/local-business
- [14] Google, chính sách spam, 2026-11-23: https://developers.google.com/search/docs/essentials/spam-policies
- [15] Google, SEO ảnh, 2026-03-02: https://developers.google.com/search/docs/appearance/google-images
- [16] Google, thẻ robots, 2026-03-24: https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag
- [17] Google, sitemap, 2026-12-07: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- [18] IndexNow, nơi tham gia và tài liệu, nd: https://www.indexnow.org/searchengines.json · https://www.indexnow.org/documentation
- [19] Google, Organization, 2026-09-08: https://developers.google.com/search/docs/appearance/structured-data/organization
- [21] OpenAI, feed cho người bán, nd: https://chatgpt.com/merchants
- [22] Google, nhật ký tài liệu (bỏ FAQ từ 2026-05-07): https://developers.google.com/search/docs/appearance/structured-data/faqpage
- [23] Cloudflare, chính sách bot AI, 2026-11-02: https://developers.cloudflare.com/bots/additional-configurations/block-ai-bots/
- [24] Cloudflare, robots.txt, 2026-11-02: https://developers.cloudflare.com/bots/additional-configurations/managed-robots-txt/
- [25] Cloudflare, Bot Fight Mode, 2026-08-03: https://developers.cloudflare.com/bots/get-started/bot-fight-mode/
- [26] Perplexity, bot, nd: https://docs.perplexity.ai/guides/bots
- [27] Google, công tắc AI trong Search Console, 2026-08-31: https://support.google.com/webmasters/answer/16908024
- [28] [29] Google Business Profile, quy định và thứ hạng, nd: https://support.google.com/business/answer/3038177 · https://support.google.com/business/answer/7091
- [30] [31] [32] [33] Merchant Center, nước hỗ trợ, tại cửa hàng, quy định tại cửa hàng, trang đích, nd: https://support.google.com/merchants/answer/13427531 · https://support.google.com/merchants/answer/14615117 · https://support.google.com/merchants/answer/3271956 · https://support.google.com/merchants/answer/4752265
- [34] Cốc Cốc, trợ giúp, nd: https://help.coccoc.com/vi/search-engine
- [35] OpenAI, Business Hub, khoảng 2027-01: https://help.openai.com/en/articles/20001635-setting-up-your-business-on-chatgpt
- [37] Pinterest, xác nhận web, nd: https://help.pinterest.com/en/business/article/claim-your-website
- [41] Google, danh sách bot, nd: https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers
- [44] OpenAI, bot, nd: https://developers.openai.com/api/docs/bots · tìm kiếm: https://help.openai.com/en/articles/9237897-chatgpt-search
- [45] Brave, bot, sau 2026-12-30: https://search.brave.com/help/brave-search-crawler
- [46] Anthropic, bot, sau 2026-10-30: https://support.claude.com/en/articles/8896518

**Nghiên cứu và số đo**

- [4] Statcounter, Việt Nam, 2026-12: https://gs.statcounter.com/search-engine-market-share/all/viet-nam
- [5] SISTRIX, 96.418 URL, 2026-10-22, sửa 2026-11-20: https://www.sistrix.de/news/citation-worthiness-studie-2026/
- [9] Ahrefs, 17 triệu lượt dẫn, 2025-07-28: https://ahrefs.com/blog/do-ai-assistants-prefer-to-cite-fresh-content/
- [12] OtterlyAI, thử trên web của chính họ, 12/2025 đến 3/2026: https://otterly.ai/blog/schema-markup-real-impact-ai-search/
- [20] Ahrefs, 1.885 trang thêm schema, 2026-05-11: https://ahrefs.com/blog/schema-ai-citations/
- [36] Ahrefs, AI Overviews và top 10, 2026-03-02: https://ahrefs.com/blog/ai-overview-citations-top-10/
- [38] Peec AI, nguồn của ChatGPT, 2026-09: https://docs.peec.ai/research/chatgpt-search-result-providers.md
- [39] Ahrefs, 75.000 thương hiệu, 2025: https://ahrefs.com/blog/ai-overview-brand-correlation/
- [40] Ahrefs, 137.000 web và llms.txt, 2026-06-15: https://ahrefs.com/blog/llmstxt-study/
- [43] Vercel và MERJ, bot AI và JavaScript, 2024-12: https://vercel.com/blog/the-rise-of-the-ai-crawler
- [48] Ahrefs, bao lâu để lên top, 2025: https://ahrefs.com/blog/how-long-does-it-take-to-rank/

**Bài viết lại, độ tin thấp hơn**

- [42] Giorgio Montaldo, AI nào dùng chỉ mục nào, 2026: https://www.giorgiomontaldo.com/insights/ai-assistants-search-indexes/
- [47] Trafficveil, bot Cốc Cốc, nd: https://trafficveil.com/blog/coccocbot
