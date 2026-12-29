# Chặng 3, phần C, khung, lỗi, máy tìm kiếm: review

Status: open. Base: `5121eb6` (trước khi rebase: `5060c63`). Nhánh `khung-trang`. Nhiều nhất ba vòng; vòng 1 do agent chính chạy.

Look chosen: existing pattern, prototype

## Đã chọn khi làm

- Trang của khách đứng dưới `_shop`. Khung đọc dữ liệu một lần, giữ 5 phút ở trình duyệt; tải lại trang thì đọc mới.
- Menu dưới 1024 px dùng chung khung thả với nút "Sản phẩm" (`NavPanel`), không dùng `Sheet` của shadcn: `Sheet` cần JavaScript, khung này do trình duyệt tự mở.
- Dưới 384 px bỏ nút tim khỏi đầu trang để tên shop đứng một dòng; "Đã lưu" vẫn có trong menu.
- Loại không có món thì không hiện ở đâu. "Khác" không có hình nên chỉ có ở chân trang.
- Thanh báo không nêu tên thành phố, vì cài đặt chỉ có mức tiền.
- Trang khách không đọc phiên đăng nhập và không có nút đăng nhập. Nhân viên vào `/login`.
- Sitemap không có `/theo-phong`: trang đó hiện phòng đầu tiên, địa chỉ của phòng ấy đã có.
- `tooling/check-image.sh` xem `/login` thay cho một địa chỉ lạ: địa chỉ lạ nay cần database để vẽ khung.
- Khác kế hoạch: xem phần C của `plan.md`.

## Liên kết chưa có trang

Trả 404 trong khung cho tới khi phần sau mang trang tới. Địa chỉ đã đúng spec.

| Địa chỉ                                                                   | Phần |
| ------------------------------------------------------------------------- | ---- |
| `/danh-muc/<loại>`, `/danh-muc/ban-chay`, `/danh-muc/dang-giam`           | D    |
| `/tim-kiem`, `/da-luu`                                                    | D    |
| `/san-pham/<món>` (chỉ trong sitemap)                                     | E    |
| `/theo-phong`, `/theo-phong/<phòng>`, `/ho-tro` và các mục trong trang đó | F    |

Sitemap đã nêu các trang này, nên chưa đưa web lên mạng trước khi D, E, F xong.

## Proof

Chạy trên `9b4c398`, sau khi rebase lên `5121eb6`: bản dựng thật, Postgres thật, cổng 5273, 2 worker. `pnpm check`, `pnpm knip`, `pnpm test` đều thoát 0. Trọn bộ e2e, Chromium và WebKit: 261 bài qua, 2 bài đỏ, cả hai là `unsaved.spec.ts` trong WebKit ("the browser asks before typed text…", "typed text outlives an ended session…"): nút menu của dashboard chưa bật sau 15 giây.

Hai bài đó không do phần C. Chạy lặp riêng hai bài lúc máy thiếu RAM: nhánh này đỏ 1 trên 8, `origin/main` (`5121eb6`) đỏ 1 trên 16 với cùng lỗi nút chưa bật. Lần đỏ của nhánh này trong lượt lặp là một lỗi khác: ô chữ không còn giữ chữ đã gõ. Nguyên nhân gốc chưa tìm ra.

`tooling/check-image.sh` đã sửa nhưng chưa chạy với Docker ở đây; CI chạy.

| Yêu cầu                        | Kết quả       | Bằng chứng                                                                                                                                                                                                                                                                |
| ------------------------------ | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2, đầu trang và menu           | PASS          | `apps/web/e2e/shell.spec.ts`: "a visitor on a computer finds every page from the header", "the menu opens at … px and leads on" (820, 390, 320 px, tắt JavaScript), "the keyboard opens the menu, walks into it and leaves with Escape"                                   |
| 2, chân trang theo cài đặt     | PASS          | `apps/web/e2e/shell.spec.ts`: "the footer follows the settings, and an empty one leaves no line"                                                                                                                                                                          |
| 4, database ngừng rồi chạy lại | PASS          | `apps/web/e2e/down.spec.ts`: "the web rests while the database is away, and comes back by itself": 503 ở ba địa chỉ và sitemap, `/login` mở, bấm Thử lại thì chạy tiếp, không khởi động lại web                                                                           |
| 4, thiếu cài đặt               | PASS          | `apps/web/e2e/down.spec.ts`: "before the owner fills in the settings only staff get in"                                                                                                                                                                                   |
| 6, lập chỉ mục và sitemap      | PASS một phần | `apps/web/e2e/seo.spec.ts`: "robots.txt leads to the sitemap" (đúng 18 địa chỉ, không có món nháp), "… can be indexed", "… is not indexed"; `apps/web/src/lib/__tests__/seo.test.ts` cho ảnh chia sẻ và dữ liệu cấu trúc. Trang loại, phòng, món, tìm kiếm là của D, E, F |
| 7, trang danh mục nhẹ          | PASS          | `apps/web/e2e/weight.spec.ts`: "the first load of the catalogue page stays within the limit": 184.173 trên 200.000 byte (trang chủ 184.262). "the photos of the menu wait until it opens"                                                                                 |

## Broken once

Mỗi dòng: phá một mảnh của mã, chạy test, thấy đỏ, rồi trả lại.

| Test                                                                   | Đã phá                                                    | Đỏ                                                                                                                 |
| ---------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `apps/web/src/lib/__tests__/seo.test.ts`                               | `publicPage` trước thay đổi này                           | hai bài: thiếu `og:image`, thiếu `script:ld+json`                                                                  |
| `apps/web/e2e/shell.spec.ts`, "a visitor on a computer…"               | bỏ điều kiện loại phải có món                             | thừa "Tủ"                                                                                                          |
| "the menu opens at … px"                                               | bỏ "Đã lưu" khỏi menu                                     | cả ba cỡ thiếu `/da-luu`. Bản đầu của test vẫn xanh vì đếm cả nút tim ở đầu trang; nay chỉ đọc trong khung thả     |
| "the keyboard opens the menu…"                                         | `popover="manual"`                                        | Escape không đóng                                                                                                  |
| "the photos of the menu wait…"                                         | ảnh tải ngay                                              | sáu ảnh tải khi menu còn đóng                                                                                      |
| "the footer follows the settings…"                                     | luôn vẽ dòng địa chỉ                                      | thừa một dòng rỗng                                                                                                 |
| "a page that does not exist keeps…"                                    | bỏ route `$`                                              | không có đầu trang                                                                                                 |
| "the name of the shop keeps one line…"                                 | hiện lại nút tim                                          | hai dòng                                                                                                           |
| "large text in the footer…"                                            | bỏ độ rộng cột                                            | số điện thoại dài tới 195,8 trong cột hết ở 189. Bản đầu của test xanh vì số có dấu cách nên xuống dòng được       |
| `apps/web/e2e/down.spec.ts`, "the web rests…"                          | bỏ `orUnavailable`                                        | 500 thay cho 503                                                                                                   |
| "before the owner fills in…"                                           | ném 500 khi thiếu cài đặt; bỏ mã `not-open`               | 500 thay cho 503; "Web đang tạm nghỉ" thay cho "Shop chưa mở web"                                                  |
| `apps/web/e2e/seo.spec.ts`, "robots.txt leads to the sitemap"          | luôn nêu Đang giảm                                        | thừa `/danh-muc/dang-giam`                                                                                         |
| "…/danh-muc can be indexed"                                            | canonical trỏ `/`                                         | sai địa chỉ                                                                                                        |
| `apps/web/e2e/weight.spec.ts`, danh mục                                | nạp mọi hình của Tabler                                   | 755.697 trên 200.000                                                                                               |
| `apps/web/e2e/errors.spec.ts`, "without a database the sign-in opens…" | bỏ `catch` ở `/login`                                     | 503 thay cho 200                                                                                                   |
| `apps/web/e2e/login.spec.ts` (từ `landing.spec.ts`)                    | đăng nhập xong về `/`; liên kết Trang chủ trỏ `/danh-muc` | hai bài "a guest signs in…", "the sign-in page goes back home…"; ba bài còn lại chuyển nguyên từ `landing.spec.ts` |

## Screens

| Page                                           | Who opens it and why               | States seen                                    | Sizes                  | Measured                                 |
| ---------------------------------------------- | ---------------------------------- | ---------------------------------------------- | ---------------------- | ---------------------------------------- |
| `apps/web/src/routes/_shop/index.tsx`          | khách vào bằng tên miền            | bình thường; database ngừng; shop chưa mở      | 1440, 820, 390, 320 px | không tràn ngang; tên shop một dòng      |
| `apps/web/src/routes/_shop/danh-muc.index.tsx` | khách muốn chọn loại hàng          | bình thường; menu mở; chữ 200%; tắt JavaScript | 1440, 820, 390, 320 px | không tràn ngang; 184.173 byte JS và CSS |
| `apps/web/src/routes/_shop/$.tsx`              | khách gõ sai hoặc theo liên kết cũ | 404 trong khung                                | 1440, 820, 390, 320 px | không tràn ngang                         |
