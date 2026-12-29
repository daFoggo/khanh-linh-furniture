# Chặng 3, phần C, khung, lỗi, máy tìm kiếm: review

Status: open. Base: `6f33404` (trước đó: `5121eb6`, `5060c63`). Nhánh `khung-trang`. Nhiều nhất ba vòng; vòng 1 do agent chính chạy.

Look chosen: existing pattern, prototype

## Đã chọn khi làm

- Trang của khách đứng dưới `_shop`. Khung đọc dữ liệu một lần, giữ 5 phút ở trình duyệt; tải lại trang thì đọc mới.
- Menu dưới 1024 px dùng chung khung thả với nút "Sản phẩm" (`NavPanel`), không dùng `Sheet` của shadcn: `Sheet` cần JavaScript, khung này do trình duyệt tự mở.
- Dưới 384 px bỏ nút tim khỏi đầu trang để tên shop đứng một dòng; "Đã lưu" vẫn có trong menu.
- Loại không có món thì không hiện ở đâu. "Khác" không có hình nên chỉ có ở chân trang.
- Thanh báo không nêu tên thành phố, vì cài đặt chỉ có mức tiền.
- Trang khách không đọc phiên đăng nhập và không có nút đăng nhập. Nhân viên vào `/login`.
- Sitemap chỉ nêu trang đã mở: `/` và `/danh-muc`. Phần D, E, F thêm địa chỉ cùng lúc với trang, ở `apps/web/src/lib/sitemap.server.ts`. `/theo-phong` không cần vào đó: trang ấy hiện phòng đầu tiên, địa chỉ của phòng ấy đủ rồi.
- Số điện thoại trong cài đặt chỉ nhận một số, 8 đến 15 chữ số, giữa các chữ số có thể có một dấu cách hay dấu chấm. Không nhận dấu `+`, giống ô Zalo. Số 10 chữ số hiện thành `0900 000 000`; độ dài khác hiện như đã gõ.
- "Thử lại" ở cả hai app là liên kết về chính địa chỉ đang mở, nên bấm được khi tắt JavaScript. Có JavaScript thì chỉ tải lại dữ liệu.
- `tooling/check-image.sh` xem `/login` thay cho một địa chỉ lạ: địa chỉ lạ nay cần database để vẽ khung.
- Khác kế hoạch: xem phần C của `plan.md`.

## Liên kết chưa có trang

Trả 404 trong khung cho tới khi phần sau mang trang tới. Địa chỉ đã đúng spec.

| Địa chỉ                                                                   | Phần |
| ------------------------------------------------------------------------- | ---- |
| `/danh-muc/<loại>`, `/danh-muc/ban-chay`, `/danh-muc/dang-giam`           | D    |
| `/tim-kiem`, `/da-luu`                                                    | D    |
| `/san-pham/<món>` (chưa có gì trỏ tới)                                    | E    |
| `/theo-phong`, `/theo-phong/<phòng>`, `/ho-tro` và các mục trong trang đó | F    |

Sitemap không nêu các trang này, nhưng đầu trang và chân trang có liên kết tới, nên chưa đưa web lên mạng trước khi D, E, F xong.

## Vòng 1, trọn vẹn

Counts: must=0 should=0 minor=2.

| Điểm                                                                             | Đã sửa                                                                                                                         | Test                                                                                                                                                                                         |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Minor 1: ô điện thoại nhận chữ tự do, nên hai số hay "24/7" thành một số gọi sai | `packages/db/src/settings.ts` chỉ nhận một số; `readablePhone` ở `apps/web/src/features/shell/addresses.ts` chia nhóm khi hiện | `packages/db/src/__tests__/settings.test.ts`, `packages/db/scripts/__tests__/import-sample.test.ts`, `apps/web/src/features/shell/__tests__/addresses.test.ts`, `apps/web/e2e/shell.spec.ts` |
| Minor 2: hai tài liệu còn tả nút đăng xuất và liên kết dashboard mà web đã bỏ    | sửa `.agents/skills/verify-web/SKILL.md`, `docs/apps.md`; tìm thêm thì thấy `docs/auth.md`                                     | không có, chỉ là chữ                                                                                                                                                                         |

Người kiểm bằng cách dùng: S2, S3, S4, T1, T2 PASS; S6 và T3 FAIL vì sitemap.

| Điểm                                                  | Đã sửa                                                                                                 | Test                                                                                                |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| S6: 58 trên 60 địa chỉ của sitemap trả 404            | chỉ nêu trang đã mở                                                                                    | `apps/web/e2e/seo.spec.ts`: "every address in the sitemap opens"                                    |
| Tắt JavaScript thì "Thử lại" không bấm được           | nút thành liên kết                                                                                     | `apps/web/e2e/down.spec.ts`: "a shop that rests can be tried again at the same address"             |
| Tắt JavaScript thì tab của trang 404 ghi "Khánh Linh" | máy chủ bỏ tiêu đề của trang hỏng, để lại tiêu đề của màn báo lỗi; áp dụng cho 404 và 503 ở cả hai app | `apps/web/e2e/no-script.spec.ts`: hai bài "… in the title of the tab"                               |
| Cài đặt lưu sai khuôn trả 500                         | 503 "Shop chưa mở web" như khi thiếu; nhật ký nêu tên khóa, không nêu giá trị                          | `apps/web/e2e/down.spec.ts`: "a setting that is stored wrong closes the shop, and the log names it" |

Sửa thêm sau khi nhìn hình:

| Điểm                                          | Đã sửa                                                                            | Test                                                                                                         |
| --------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| "Bán chạy" và "Sofa" cùng hiện một chiếc sofa | "Bán chạy" lấy món bán chạy đầu tiên khác loại đứng đầu; không có thì lấy món đầu | `apps/web/src/features/shell/__tests__/best-photo.test.ts`                                                   |
| Hàng loại hàng trên điện thoại lẻ ở dòng cuối | 4 cột từ 360 px, dưới đó giữ 3 cột                                                | `apps/web/e2e/shell.spec.ts`: "… kinds stand side by side at … px, each name on one line with room to spare" |
| Cột "Người bán" ở chân trang lệch nhịp        | mọi dòng của mọi cột cùng cỡ chữ và khoảng cách                                   | `apps/web/e2e/shell.spec.ts`: "the rows of all columns of the footer stand on the same lines"                |
| Chữ 200% thì menu mở đè dòng hai của tên shop | khung thả bám đáy đầu trang, không bám nút                                        | `apps/web/e2e/shell.spec.ts`: "the menu opens below the header with … text at … px"                          |

### Hai bài `unsaved.spec.ts` trong WebKit

Trên `0c115e9` (trước khi rebase lên `6f33404`), sau khi máy khởi động lại, chạy lặp "the browser asks before typed text goes with the page" và "typed text outlives an ended session and is saved after the sign-in", mỗi bài 10 lần, 2 worker: 20 qua, 0 đỏ; chạy lại trên mã đã sửa cũng 20 qua, 0 đỏ. Chưa tìm ra nguyên nhân của những lần đỏ trước đó. Đã loại trừ:

- Chữ đã gõ nằm trong trạng thái của biểu mẫu trong `WorkDialog` ở dashboard, không ghi ra đâu. Chuyển trang thì bị `useBlocker` giữ lại; hết phiên thì đăng nhập mở ở cửa sổ khác. Vì vậy chữ chỉ mất khi trang tải lại hay hộp thoại bị gỡ.
- Nhánh này không dời và không sửa `/login`. Chỉ trang chủ dời vào `_shop`, và hai bài này không mở trang chủ khi đang gõ.
- Trong dashboard, `packages/auth` và `packages/core`, nhánh tới `0c115e9` chỉ đổi tệp câu chữ.

## Vòng 2, phần sửa

Snapshot: `75399ec`. Verdict: ship. Counts: must=0 should=0 minor=1. Năm nhóm phát hiện đều được ghi là đã xử lý. Người kiểm chạy lại: S2 và S4 PASS; S6 đúng ở mọi trang đã có, phần còn lại chờ D, E, F.

- Minor, `best-photo.ts`: "Bán chạy" có thể lấy đúng ảnh mà một loại khác đang dùng. fixed: ưu tiên ảnh chưa loại nào dùng; test "a photo that a kind already shows is taken last", đỏ trước.
- Người kiểm nhắc cho phần D: `/danh-muc?trang=2` phải có canonical trỏ chính nó khi có phân trang.

## Rebase lên `6f33404`

`main` nay có [giao diện không viền](../2026-12-29-khong-vien/spec.md). Sáu commit giữ đủ, không bỏ commit nào.

| Tệp xung đột                                  | Cách giải                                                                                         |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `packages/ui/src/components/page.tsx`         | dòng của `main`, thêm ba lớp `data-[size=full]`                                                   |
| `apps/web/e2e/layout.spec.ts`                 | giữ cả hai hàm `leftOf` và `isOneView`                                                            |
| `docs/ui.md`, `docs/product/design-system.md` | chữ của `main`; chỉ thêm lại `size="full"` và bỏ trang mở đầu; trang của shop nền trắng           |
| `apps/web/src/routes/index.tsx`               | vẫn xóa; trang chủ ở `apps/web/src/routes/_shop/index.tsx`                                        |
| `apps/web/e2e/landing.spec.ts`                | vẫn xóa; `main` chỉ đổi một số đo của trang mở đầu, trang đó không còn, nên không có gì để chuyển |
| `docs/sdlc/lessons.md`                        | giữ dòng của cả hai bên                                                                           |

Sửa thêm cho dáng mới: nút "Sản phẩm" đậm lên khi đang mở `/danh-muc` nên rộng thêm 0,67 px và đẩy các liên kết bên cạnh. Nút nay giữ sẵn chỗ cho chữ đậm như các liên kết (`packages/ui/src/components/nav-panel.tsx`).

Không còn nơi nào dùng `outline`, `ButtonGroup joined`, `EntryPage`, `native-select`, `separator`. Dùng phép đo của trang mẫu trên trang thật (test tạm, không giữ lại): `/`, `/danh-muc`, 404, đăng nhập, 503 ở 1440 và 390 px, menu đóng và mở, đều không có nét kẻ hay bóng.

## Vòng 3, phần sửa cuối

Snapshot: `e72884b`, mã của `567673e`. Verdict: ship. Counts: must=0 should=0 minor=1. Đầu trang không còn xê dịch khi "Sản phẩm" đậm lên: đã xử lý.

- Minor, `best-photo.ts`: khi hàng bán chạy chỉ có loại đứng đầu, ảnh vẫn lặp dù loại ấy còn ảnh chưa dùng. fixed đúng cách người soát nêu: tìm ảnh chưa dùng ở loại khác, rồi ở mọi loại, rồi mới lặp. Test thêm hai ca, đỏ trước. Hết ba vòng nên phần này không soát lại; nó chỉ chọn ảnh, sai thì một ảnh hiện hai lần.

Ruling: S6 chỉ kiểm được với trang đã có — D, E, F thêm trang của mình vào sitemap cùng lúc, và test "every address in the sitemap opens" bắt địa chỉ hỏng — sai thì test đỏ ở nhánh ấy.

## Sau vòng 3: CI đỏ trên Linux

CI của PR 17, lần chạy 52474333155 trên `ad09ea2`, đỏ cả ba lần thử: ở 360 px "Bán chạy" xuống dòng khi chữ giãn 0,03em. Phần này chưa ai soát.

**Nguyên nhân, đo trong container `mcr.microsoft.com/playwright:v1.66.1-noble`:** Chromium trên Linux làm tròn bề rộng từng chữ cái tới pixel nguyên. Allo đã tải xong lúc tên bị ngắt, nên không phải do phông tạm. Tên chỉ có 65,5 px trong cột rộng 73,5 px, vì đệm hai bên của nhãn lấy mất 8 px.

Chỗ còn dư của "Bán chạy", px. Các tên khác còn ít nhất 10 px ở mọi cỡ.

| Cỡ màn | Linux, chữ thường | Linux, giãn 0,03em | Có cờ, chữ thường | Có cờ, giãn 0,03em |
| ------ | ----------------- | ------------------ | ----------------- | ------------------ |
| 320    | 12,7              | 8,8                | 16,0              | 12,2               |
| 344    | 20,7              | 16,8               | 24,0              | 20,2               |
| 360    | 1,5               | **-2,3**           | 4,9               | **1,0**            |
| 375    | 5,3               | 1,4                | 8,6               | 4,8                |
| 390    | 9,0               | 5,2                | 12,4              | 8,5                |

"Có cờ" là `--font-render-hinting=none`, cờ mà `apps/web/playwright.config.ts` nay dùng; bề rộng khi đó bằng trên Windows. Có cờ thì test cũ xanh nhưng chỉ dư 1,0 px, nên vẫn sửa bố cục.

| Điểm                                                                                | Đã sửa                                                                                                                                                                                                                                                     | Test                                                                                                                                                                                      |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tên loại chỉ vừa khít ở 360 px                                                      | đệm của nhãn thò ra ngoài liên kết (`packages/ui/src/components/shape-nav.tsx`), nên tên được cả bề rộng cột, dù đang chọn hay không. Ở 360 px nay dư 9,0 px có cờ, 5,7 px không cờ, đều với chữ giãn 0,03em                                               | `apps/web/e2e/shell.spec.ts`: "… kinds stand side by side at … px, each name on one line with room to spare": giãn 0,06em thay cho 0,03em, năm cỡ thay cho hai, cả khi chưa chọn loại nào |
| `/danh-muc` chưa có trong bài đo trang nhảy                                         | thêm vào `apps/web/e2e/layout-shift.spec.ts`                                                                                                                                                                                                               | chính bài đó                                                                                                                                                                              |
| Bài đo trang nhảy lúc đỏ lúc xanh ở `/danh-muc`: hình đang chọn dời 7,3 px          | lỗi của bài đo: nó hỏi tiêu đề có hiện không trước khi CSS tới, nên hình chuyển động từ lúc chưa có kiểu. Không hỏi sớm thì 12 trên 12 lần tải không có chuyển động; hỏi sớm thì 6 trên 12 lần có. Nay đợi khung hình đầu rồi mới hỏi; giới hạn giữ nguyên | chạy lặp 12 lần trên Linux: 12 xanh                                                                                                                                                       |
| Việc CI bị hủy ở phút 20: riêng `playwright install --with-deps` mất 6 phút 51 giây | `timeout-minutes` lên 30                                                                                                                                                                                                                                   | không có                                                                                                                                                                                  |

Các liên kết ở đầu trang tại 1440 px dời ngang 27 px khi phông tới trên Linux không cờ, 4,3 px có cờ, 4,1 px trên Windows; giới hạn 10. Vậy khách dùng máy bàn Linux có thể còn thấy hàng này dời. Đã thử `text-rendering: geometricPrecision`: còn 10,4 px, vì nút không thừa hưởng; không giữ lại.

Trong menu, hai tên một dòng đứng cạnh nhau mà cùng dài hết cột thì có thể chạm nhau. Tên hiện có dài nhất 64 px trong 73,5 px nên chưa gặp.

## Proof

Chạy trên `567673e`, sau khi rebase lên `6f33404`: bản dựng thật, Postgres thật, cổng 5273, 3 worker. `pnpm check`, `pnpm knip`, `pnpm test` đều thoát 0. Trọn bộ của trang mẫu `packages/ui`, Chromium và WebKit: 386 bài qua, 0 đỏ; bài về bảng trượt từng đỏ ở lần trước nay xanh. Trọn bộ e2e của web, Chromium và WebKit: 282 bài qua, 0 đỏ.

Phần sửa sau vòng 3, trên `c40f0e8` (đã rebase lên `8e1f0fa`): trọn bộ e2e của web, Chromium và WebKit, trên Windows: 289 bài qua, 0 đỏ. `shell.spec.ts` và `layout-shift.spec.ts` với Chromium trong container Linux, có cờ, mỗi bài ba lần: 69 lượt qua, 0 đỏ; trình duyệt chạy trong container, web và bộ chạy test ở Windows. Trang mẫu: 386 bài qua, `pnpm knip` và `pnpm test` thoát 0, chạy trên cùng nội dung mã trước khi rebase. Chưa thử trên điện thoại Android thật.

`tooling/check-image.sh` đã sửa nhưng chưa chạy với Docker ở đây; CI chạy.

| Yêu cầu                        | Kết quả       | Bằng chứng                                                                                                                                                                                                                                                                                                                             |
| ------------------------------ | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2, đầu trang và menu           | PASS          | `apps/web/e2e/shell.spec.ts`: "a visitor on a computer finds every page from the header", "the menu opens at … px and leads on" (820, 390, 320 px, tắt JavaScript), "the keyboard opens the menu, walks into it and leaves with Escape"                                                                                                |
| 2, chân trang theo cài đặt     | PASS          | `apps/web/e2e/shell.spec.ts`: "the footer follows the settings, and an empty one leaves no line", số hiện `0900 000 111`                                                                                                                                                                                                               |
| 4, database ngừng rồi chạy lại | PASS          | `apps/web/e2e/down.spec.ts`: "the web rests while the database is away, and comes back by itself": 503 ở ba địa chỉ và sitemap, `/login` mở, bấm Thử lại thì chạy tiếp, không khởi động lại web                                                                                                                                        |
| 4, thiếu cài đặt               | PASS          | `apps/web/e2e/down.spec.ts`: "before the owner fills in the settings only staff get in", "a setting that is stored wrong closes the shop, and the log names it"                                                                                                                                                                        |
| 6, lập chỉ mục và sitemap      | PASS một phần | `apps/web/e2e/seo.spec.ts`: "robots.txt leads to the sitemap" (đúng `/` và `/danh-muc`), "every address in the sitemap opens", "… can be indexed", "… is not indexed"; `apps/web/src/lib/__tests__/seo.test.ts` cho ảnh chia sẻ và dữ liệu cấu trúc. Trang loại, phòng, món, tìm kiếm, và dòng của chúng trong sitemap, là của D, E, F |
| 7, trang danh mục nhẹ          | PASS          | `apps/web/e2e/weight.spec.ts`: "the first load of the catalogue page stays within the limit": 184.385 trên 200.000 byte (trang chủ 184.476). "the photos of the menu wait until it opens"                                                                                                                                              |

## Broken once

Mỗi dòng: phá một mảnh của mã, chạy test, thấy đỏ, rồi trả lại.

| Test                                                                                                                         | Đã phá                                                    | Đỏ                                                                                                                 |
| ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `apps/web/src/lib/__tests__/seo.test.ts`                                                                                     | `publicPage` trước thay đổi này                           | hai bài: thiếu `og:image`, thiếu `script:ld+json`                                                                  |
| `apps/web/e2e/shell.spec.ts`, "a visitor on a computer…"                                                                     | bỏ điều kiện loại phải có món                             | thừa "Tủ"                                                                                                          |
| `apps/web/e2e/shell.spec.ts`, "the menu opens at … px"                                                                       | bỏ "Đã lưu" khỏi menu                                     | cả ba cỡ thiếu `/da-luu`. Bản đầu của test vẫn xanh vì đếm cả nút tim ở đầu trang; nay chỉ đọc trong khung thả     |
| `apps/web/e2e/shell.spec.ts`, "the keyboard opens the menu…"                                                                 | `popover="manual"`                                        | Escape không đóng                                                                                                  |
| `apps/web/e2e/shell.spec.ts`, "the photos of the menu wait…"                                                                 | ảnh tải ngay                                              | sáu ảnh tải khi menu còn đóng                                                                                      |
| `apps/web/e2e/shell.spec.ts`, "the footer follows the settings…"                                                             | luôn vẽ dòng địa chỉ                                      | thừa một dòng rỗng                                                                                                 |
| `apps/web/e2e/shell.spec.ts`, "a page that does not exist keeps…"                                                            | bỏ route `$`                                              | không có đầu trang                                                                                                 |
| `apps/web/e2e/shell.spec.ts`, "the name of the shop keeps one line…"                                                         | hiện lại nút tim                                          | hai dòng                                                                                                           |
| `apps/web/e2e/shell.spec.ts`, "large text in the footer…"                                                                    | bỏ độ rộng cột                                            | số điện thoại dài tới 195,8 trong cột hết ở 189. Bản đầu của test xanh vì số có dấu cách nên xuống dòng được       |
| `apps/web/e2e/down.spec.ts`, "the web rests…"                                                                                | bỏ `orUnavailable`                                        | 500 thay cho 503                                                                                                   |
| `apps/web/e2e/down.spec.ts`, "before the owner fills in…"                                                                    | ném 500 khi thiếu cài đặt; bỏ mã `not-open`               | 500 thay cho 503; "Web đang tạm nghỉ" thay cho "Shop chưa mở web"                                                  |
| `apps/web/e2e/seo.spec.ts`, "robots.txt leads to the sitemap", "every address in the sitemap opens"                          | sitemap trước khi sửa                                     | thừa 16 địa chỉ; địa chỉ trả 404                                                                                   |
| `apps/web/e2e/seo.spec.ts`, "…/danh-muc can be indexed"                                                                      | canonical trỏ `/`                                         | sai địa chỉ                                                                                                        |
| `apps/web/e2e/weight.spec.ts`, danh mục                                                                                      | nạp mọi hình của Tabler                                   | 755.697 trên 200.000                                                                                               |
| `apps/web/e2e/errors.spec.ts`, "without a database the sign-in opens…"                                                       | bỏ `catch` ở `/login`                                     | 503 thay cho 200                                                                                                   |
| `apps/web/e2e/login.spec.ts` (từ `landing.spec.ts`)                                                                          | đăng nhập xong về `/`; liên kết Trang chủ trỏ `/danh-muc` | hai bài "a guest signs in…", "the sign-in page goes back home…"; ba bài còn lại chuyển nguyên từ `landing.spec.ts` |
| `packages/db/src/__tests__/settings.test.ts`, `packages/db/scripts/__tests__/import-sample.test.ts`                          | ô điện thoại nhận chữ tự do, như trước                    | ba bài và một bài: hai số, số kèm chữ vẫn được nhận                                                                |
| `apps/web/src/features/shell/__tests__/addresses.test.ts`                                                                    | mã trước khi sửa                                          | năm bài                                                                                                            |
| `apps/web/src/features/shell/__tests__/best-photo.test.ts`                                                                   | chưa có hàm                                               | cả tệp không chạy                                                                                                  |
| `apps/web/e2e/shell.spec.ts`, "the footer follows the settings…" (số chia nhóm)                                              | hiện số như đã lưu                                        | sai chữ hiện                                                                                                       |
| `apps/web/e2e/shell.spec.ts`, "the rows of all columns…"                                                                     | `site-footer.tsx` trước khi sửa                           | dòng ở 42, 76, 120 thay cho 56, 100, 144                                                                           |
| `apps/web/e2e/shell.spec.ts`, "… kinds stand side by side…", bản đầu                                                         | `shape-nav.tsx` trước khi sửa                             | 360 px: 3 loại một hàng; 390 px: nhãn đang chọn xuống dòng                                                         |
| `apps/web/e2e/shell.spec.ts`, "the menu opens below the header with large text at 390 px"                                    | `nav-panel.tsx` trước khi sửa                             | khung đè đầu trang 13 px. Hai bài chữ thường xanh cả trước và sau: chúng giữ chỗ cũ                                |
| `apps/web/e2e/down.spec.ts`, "a setting that is stored wrong…"                                                               | mã trước khi sửa                                          | 500 thay cho 503                                                                                                   |
| `apps/web/e2e/down.spec.ts`, "a shop that rests can be tried again…"                                                         | nút trước khi sửa                                         | không có liên kết để bấm                                                                                           |
| `apps/web/e2e/no-script.spec.ts`, "a page that failed names…", "a dashboard without its database names…"                     | `start-handler.server.ts` trước khi sửa                   | tab ghi "Khánh Linh"                                                                                               |
| `apps/web/src/features/shell/__tests__/best-photo.test.ts`, "a photo that a kind already shows is taken last"                | bản sửa của vòng 1                                        | lấy ảnh ghế đang đứng ở loại Ghế                                                                                   |
| `packages/ui/gallery/site.spec.ts`, "the open page is ink and bold in the header, and its neighbours stand where they stood" | `nav-panel.tsx` trước khi sửa                             | nút rộng 130,58 thay cho 129,91; ba liên kết lệch 0,67 px                                                          |
| `apps/web/e2e/shell.spec.ts`, "… kinds stand side by side at … px, each name on one line with room to spare"                 | `shape-nav.tsx` trước khi sửa                             | trên Linux: 360 px đỏ khi có cờ; 360 và 375 px đỏ khi không cờ                                                     |
| `apps/web/e2e/layout-shift.spec.ts`, có thêm `/danh-muc`                                                                     | hỏi tiêu đề trước khi CSS tới                             | hình đang chọn dời 7,3 px, một trong hai lượt                                                                      |

## Screens

| Page                                           | Who opens it and why               | States seen                                                      | Sizes                       | Measured                                                                             |
| ---------------------------------------------- | ---------------------------------- | ---------------------------------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------ |
| `apps/web/src/routes/_shop/index.tsx`          | khách vào bằng tên miền            | bình thường; database ngừng; shop chưa mở, cả khi tắt JavaScript | 1440, 820, 390, 320 px      | không tràn ngang; tên shop một dòng                                                  |
| `apps/web/src/routes/_shop/danh-muc.index.tsx` | khách muốn chọn loại hàng          | bình thường; menu mở; chữ 200%; tắt JavaScript                   | 1440, 820, 390, 360, 320 px | không tràn ngang; 184.385 byte JS và CSS; menu 4 cột ở 360 và 390 px, 3 cột ở 320 px |
| `apps/web/src/routes/_shop/$.tsx`              | khách gõ sai hoặc theo liên kết cũ | 404 trong khung                                                  | 1440, 820, 390, 320 px      | không tràn ngang                                                                     |
