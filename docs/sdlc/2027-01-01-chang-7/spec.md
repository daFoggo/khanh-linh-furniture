# Spec: Chặng 7 — Bài viết

Status: approved (owner delegated stage specs on 2026-12-28). Source: [Bản 1](../2026-12-28-ban-1/spec.md), Chặng 7, và lời chủ dự án ngày 01/01/2027. Record: none.

## Intent

> **Mục 25.** Trang `/bai-viet` và `/bai-viet/<đường dẫn>`. Bài gồm tiêu đề, đoạn tóm tắt, ảnh bìa, nội dung, nháp hoặc đã đăng. Trình soạn có tiêu đề nhỏ, đậm, nghiêng, danh sách, liên kết, ảnh và thẻ món. Thẻ món lấy giá hiện tại, món đã ẩn thì không hiện. Bài nháp trả 404 cho khách. Proved by: e2e viết bài có một thẻ món, đăng, đổi giá món, thấy giá mới trong bài.

> **Mục 26.** Nội dung bài lưu dạng JSON chỉ gồm các khối ở mục 25; máy chủ từ chối khối lạ và liên kết không phải `https`, `tel`, `mailto` hoặc đường dẫn trong web. Proved by: test với `javascript:` và khối lạ.

> **Mục 27.** Trang bài và trang món có tiêu đề, mô tả, ảnh chia sẻ và dữ liệu cấu trúc cho Google. Proved by: e2e đọc thẻ trong HTML.

> Migration SQL thêm bảng `post` và mở rộng constraint `revision_entity_known` thêm `'post'`.
> Schema JSON chặt trong `packages/db/src/post.ts` (chặn block lạ và link `javascript:`/`data:`).
> `packages/db/src/posts.server.ts` kèm hydrate thẻ sản phẩm theo giá/trạng thái thực tế (ẩn sản phẩm nháp/ẩn, cập nhật giá trực tiếp).
> Trình soạn thảo **Tiptap chỉ nằm trong `apps/dashboard`** (quản lý bài viết, chọn ảnh, nhúng thẻ sản phẩm, xuất bản/ẩn/lịch sử).
> Render phía server tại `/bai-viet` và `/bai-viet/$slug` trong `apps/web` (không `dangerouslySetInnerHTML`, 404 với bài nháp/ẩn, SEO + JSON-LD `Article` + sitemap, đảm bảo ngân sách dung lượng trang mục 24).

> UI lỗi tùm lum

> **Yêu cầu mới của tôi: tăng chiều rộng mặc định của bài viết trên desktop, vẫn responsive.** 672px hiện tại quá hẹp. Đề xuất bắt đầu từ `lg:max-w-4xl` (896px), so ảnh ở 1280, 1440, 1920 rồi chốt. [...] Tiêu đề, ảnh bìa, chữ, ảnh trong bài và thẻ món phải nới cùng nhau và thẳng mép. Không quay lại kiểu ảnh rộng hơn chữ. [...] Mép tiêu đề, ảnh bìa, nội dung thẳng nhau là điều đo được: thêm test.

> Lướt hết các trang khách khác. [...] Không viền, không bóng; so với các trang đã có.

> nút nhắn zalo thêm được và header mobile navigation ko, với xem search icon chính gốc của zalo thay vào thay vào cho đẹp

Ba lời trên của chủ dự án, ngày 2027-01-01, thay câu "khoảng 65 ký tự" ở Design và thêm mục 11, 12, 13.

Shop muốn tự viết bài tư vấn rồi dẫn khách tới món, không cần lập trình viên. Nhân viên soạn trên dashboard, khách đọc trang dựng sẵn và thấy giá đúng lúc đọc. Kèm theo từ Bản 1: chỉ ẩn, không xóa (mục 9), lịch sử và khôi phục (13), từ chối bản cũ (14), quyền nhân viên (16).

Ngoài phạm vi: bình luận, thẻ và chuyên mục, tên tác giả trên trang khách, tìm bài, hẹn giờ đăng, sửa nháp riêng cho bài đang hiện, video, bảng, bài mẫu.

## Requirements

1. Bảng `post`: đường dẫn (không trùng), tiêu đề, tóm tắt, ảnh bìa với chữ thay ảnh và điểm lấy nét, nội dung `jsonb`, `published_at`, `updated_at`, `hidden_at`, `version`. `updated_at` đổi khi lưu, đăng hoặc khôi phục, không đổi khi ẩn hay hiện lại. Ảnh bìa được trống khi còn nháp; constraint của database không cho bài đã đăng thiếu ảnh bìa. `revision` nhận `post`. Migration chạy hai lần không lỗi. Proved by: test của `packages/db`.
2. Nội dung là JSON của Tiptap, chỉ gồm: đoạn văn, tiêu đề nhỏ cấp 2 và 3, danh sách chấm, danh sách số, mục danh sách, xuống dòng, ảnh `{photoId, alt}`, thẻ món `{productId}`; chữ có thể đậm, nghiêng, hoặc là liên kết. Thuộc tính được phép: `level` của tiêu đề, `start` của danh sách số, `href` của liên kết, và các thuộc tính vừa nêu của ảnh và thẻ món. Ảnh và thẻ món chỉ nằm ở tầng ngoài cùng; mục danh sách chỉ chứa đoạn văn và danh sách con. Máy chủ từ chối khối, dấu hay thuộc tính lạ chứ không bỏ lặng lẽ. Giới hạn: 500 khối, 100.000 ký tự, 60 thẻ món, danh sách lồng tối đa 3 tầng. Trình soạn giữ đúng các luật này ngay lúc gõ và lúc dán, nên bài soạn được thì lưu được; vượt số khối, số chữ hay số thẻ thì báo ngay khi soạn. Proved by: `post.test.ts`; e2e dán danh sách 4 tầng cùng ảnh và bảng từ HTML của Word, rồi lưu được.
3. Liên kết chỉ nhận `https:`, `tel:`, `mailto:` hoặc đường dẫn bắt đầu bằng đúng một `/`. Từ chối `javascript:`, `data:`, `http:`, `//host`, `/\host`, và mọi địa chỉ có khoảng trắng, ký tự điều khiển hoặc `\`. Proved by: `post.test.ts`; e2e dán liên kết xấu thấy lời báo và chữ vẫn còn.
4. Tạo, lưu, đăng, ẩn, hiện lại, xem lịch sử, khôi phục; mỗi lần là một `revision` và dựa trên `version`. Bản cũ bị từ chối với "Người khác vừa sửa mục này.", chữ đã gõ vẫn còn, có nút xem bản mới. Đường dẫn cố định từ lần đăng đầu, khôi phục cũng không đổi nó; đường dẫn trùng bị từ chối. Đăng cần ảnh bìa, tóm tắt và nội dung không rỗng; lưu bài đã đăng cũng giữ các điều kiện đó. Ảnh hay món không tồn tại trong nội dung bị từ chối. Proved by: `posts.test.ts`, gồm khôi phục lần khôi phục và hai kết nối lưu cùng lúc.
5. Dashboard có mục "Bài viết" cho nhân viên và chủ shop: danh sách với trạng thái nháp, đang hiện, đã ẩn; form soạn có thanh công cụ dùng được bằng bàn phím, chọn ảnh qua đường tải ảnh sẵn có, tìm và chèn thẻ món. Rời trang khi chưa lưu thì được hỏi. Mọi server function dùng `requireStaff`. Proved by: e2e; `functions.test.ts`; `tooling/__tests__/server-functions.test.ts`.
6. `/bai-viet` liệt kê bài đang hiện, mới đăng trước, 12 bài một trang, phân trang trên đường dẫn; chưa có bài thì nói vậy. `/bai-viet/<đường dẫn>` dựng đủ nội dung từ máy chủ khi tắt JavaScript. Nháp, đã ẩn và không có đều trả 404, không lộ sự khác nhau, kể cả khi gọi thẳng server function. Proved by: e2e.
7. Thẻ món trong bài dùng giá, đợt giảm, tình trạng hàng và ảnh lúc mở trang, qua cùng hàm với danh mục. Món nháp hoặc đã ẩn thì thẻ biến mất, phần còn lại của bài nguyên vẹn. Proved by: e2e mục 25; test đợt giảm giá và món ẩn.
8. Trang bài có tiêu đề, mô tả từ tóm tắt, ảnh chia sẻ là ảnh bìa, canonical và JSON-LD `Article` (`headline`, `description`, `image`, `datePublished` từ `published_at`, `dateModified` từ `updated_at`, `publisher`). Sitemap có `/bai-viet` và mọi bài đang hiện, không có nháp hay bài ẩn. Chân trang có liên kết tới `/bai-viet`. Trang món: e2e sẵn có vẫn xanh. Proved by: e2e đọc HTML và sitemap.
9. Mã Tiptap và ProseMirror không có trong bản build của `apps/web`. Hai trang mới nằm trong giới hạn của `weight.spec.ts` (230 KB, con số đang dùng thay cho 200 KB của mục 24). Proved by: `weight.spec.ts` và tìm trong bản build.
10. Hai trang khách và màn soạn được chụp ở 1440 và 390px, không tràn ngang ở 320px, chữ dài không vỡ khung. Proved by: ảnh trong review và e2e.
11. Trên máy tính, cột bài rộng 896px; tiêu đề, ảnh bìa, chữ, ảnh trong bài và thẻ món cùng mép trái phải ở 1920, 1440, 1280, 768, 390 và 320px. Ảnh trong bài lấp đủ cột, ảnh cao hơn tỷ lệ 4:5 thì cắt còn 4:5. Ảnh bìa cao tối đa 450px. Proved by: `articles.spec.ts` đo mép; ảnh trong review.
12. Header điện thoại có nút Zalo, và mọi nút mở Zalo dùng biểu tượng gốc của Zalo. Proved by: `shell.spec.ts`.
13. Các lỗi giao diện thấy được khi xem trọn các trang khách và màn bài viết trên dashboard đã sửa. Proved by: ảnh trước và sau trong review; test cho lỗi đo được.

## Design

- **Dữ liệu.** `packages/db/src/post.ts` (Zod, kiểu, kiểm liên kết; dùng được ở trình duyệt), `posts.server.ts` (ghi, theo mẫu `rooms.server.ts`; đăng và khóa đường dẫn theo mẫu `products.server.ts`), phần đọc cho khách nằm cạnh `shop.server.ts` và lấy thẻ món bằng `listProductsById` như `readRoom`, để chỉ có một luật giá. Migration sinh bằng `pnpm --filter @workspace/db generate`, tệp mới `0003_*.sql`.
- **Đọc cho khách.** Máy chủ kiểm lại JSON bằng schema rồi ghép kích thước ảnh và thẻ món theo một lượt truy vấn cho cả bài, trả cây khối đã đủ dữ liệu. JSON trong database không qua được schema thì ghi log mã bài và ném lỗi, khách thấy trang lỗi; không trả 404 và không bỏ khối, để lỗi không bị giấu. Trang khách dựng mỗi loại khối bằng một component React, không có HTML thô.
- **Dashboard.** `features/posts` theo cây của `features/rooms`; soạn là một trang riêng theo `product-form-page.tsx` chứ không phải ngăn kéo, vì bài dài. Tiptap tải chậm chỉ ở trang soạn. Trình soạn tắt mọi extension ngoài danh sách ở mục 2, để dán từ Word ra đúng các khối cho phép. Ảnh và thẻ món là node riêng. CSP chặn thẻ `<style>` tự chèn ở bản production, nên đặt `injectCSS: false` và đưa phần CSS cần thiết vào tệp CSS của app; không nới CSP.
- **Thẻ món trong trình soạn** chỉ ghi tên, mã và trạng thái ẩn, không vẽ lại thẻ của khách. Vì vậy không chuyển `product-card.tsx` sang gói chung như `nen-giao-dien` từng dự tính. Ô tìm món dùng `listPromotionProducts` và cách tìm của `room-forms.tsx`.
- **Giao diện.** Prototype không có trang bài viết: theo `prototype/design/DESIGN.md` và các trang sẵn có; `docs/product/design-system.md` thắng (không viền, không bóng, tách bằng nền nhạt và hình khối). Cột rộng 896px trên máy tính, chữ 20px nên mỗi dòng khoảng 70 ký tự.
- **Ai làm.** Một agent làm dữ liệu trước; sau đó hai agent làm dashboard và web cùng lúc, tệp không chồng nhau.

## Approaches considered

- **JSON với schema chặt, tự dựng bằng React (chọn)**: an toàn và nhẹ ở trang khách.
- HTML đã lọc: ít mã dựng hơn, nhưng phải tin bộ lọc và thẻ món không tự cập nhật giá.
- `@tiptap/static-renderer` ở web: kéo gói của Tiptap vào app của khách, trong khi chỉ có tám loại khối.

## Safe because

- Nội dung không bao giờ trở thành HTML thô; React thoát chữ, còn `href` qua một hàm kiểm ở cả lúc ghi và lúc đọc. Kiểm bằng test mục 2, 3: `unproven`.
- Constraint `revision_entity_known` nới rộng thì mọi dòng cũ vẫn hợp lệ: `unproven`, kiểm bằng test migration.
- Ai có thể lạm dụng: nhân viên hoặc phiên bị chiếm chèn mã vào bài (mục 2, 3 và CSP); khách đoán đường dẫn nháp (mục 6); khách gọi hàm ghi (mục 5); nội dung lồng sâu hay quá lớn làm nghẽn máy chủ (giới hạn mục 2).

## Areas of concern

- `/tab/host` và các biến thể: trình duyệt bỏ ký tự tab khi đọc URL, nên phải từ chối ký tự điều khiển chứ không cắt bỏ.
- Mục 24 ghi 200 KB, test đang cho 230 KB từ các chặng trước. Chặng này giữ con số của test và không nới thêm.
- Ảnh trong nội dung là tham chiếu trong JSON, không có khóa ngoại. An toàn vì bản 1 không xóa ảnh hay món.

## Fresh read

Understood as: bảng `post` giữ bài dạng JSON chặt; nhân viên soạn bằng Tiptap trên dashboard; khách đọc trang dựng từ máy chủ với thẻ món giá hiện tại, kèm lịch sử, khôi phục, sitemap và dữ liệu cho Google. Points: 8, used: 8.

Different from the request: nothing. Added: `updated_at`, giới hạn số khối, chữ, thẻ món và số tầng danh sách, phân trang 12 bài, liên kết ở chân trang.
