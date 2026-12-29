# Review: Nền giao diện của Khánh Linh, phần 1 đến 3

Spec: [spec.md](spec.md). Plan: [plan.md](plan.md). Record: none. Base: `1f28e28`. Mức review: một R1 đầy đủ cùng verifier, tối đa hai lượt hẹp; chạy một lần cho cả ba phần.

## Cân nặng

JavaScript và CSS của lần tải đầu, gzip mức 9, đo bằng `tooling/page-weight.ts` trên bản production.

| Bản               | Trang chủ                  | Trang đăng nhập            |
| ----------------- | -------------------------- | -------------------------- |
| trước (`1f28e28`) | 172.836 + 34.606 = 207.442 | 194.694 + 34.606 = 229.300 |
| sau phần 1        | 172.825 + 11.206 = 184.031 | 194.684 + 11.206 = 205.890 |
| sau phần 2        | 165.724 + 11.313 = 177.037 | 187.666 + 11.313 = 198.979 |
| sau phần 3        | 165.624 + 14.482 = 180.106 | 187.675 + 14.482 = 202.157 |
| sau rebase        | 165.352 + 14.690 = 180.042 | 185.013 + 14.690 = 199.703 |
| sau phần 3b       | 165.396 + 18.319 = 183.715 | 185.058 + 18.319 = 203.377 |
| sau phần 4        | 165.399 + 19.568 = 184.967 | 185.061 + 19.568 = 204.629 |
| sau phần 7a       | 165.390 + 21.131 = 186.521 | 184.482 + 21.131 = 205.613 |

Phần 1 không đổi vẻ ngoài: 20 ảnh trang chủ, đăng nhập và ba trang dashboard ở 1440, 820, 390, 320px trùng từng pixel với bản trước, trừ chữ tên app vì hai bản dựng khác `VITE_APP_TITLE`.

## Tải trước phông

Bản production của `web`, Chromium, màn 390 × 844, mạng 1,6 Mbit/s trễ 150 ms, CPU chậm 4 lần, năm lần mỗi cách, xen kẽ. Đơn vị mili giây.

| Trang       | Cách            | Chữ đầu tiên hiện (năm lần) | Giữa | Allo hiện, giữa | Trang xô |
| ----------- | --------------- | --------------------------- | ---- | --------------- | -------- |
| `/vi/`      | không tải trước | 688 656 652 648 648         | 652  | 1.744           | 0        |
| `/vi/`      | tải trước       | 696 716 688 700 736         | 700  | 1.438           | 0        |
| `/vi/login` | không tải trước | 688 684 684 684 680         | 684  | 1.862           | 0        |
| `/vi/login` | tải trước       | 764 756 764 744 744         | 756  | 1.546           | 0        |

Giữ cách không tải trước: chữ đọc được sớm hơn, và lúc đổi sang Allo trang không xô.

## Broken once

| Test                                                                                                | Bỏ gì khỏi code                                                                                                                                                                                                                                                                                                              | Cái gì đỏ                                                                                                                                                                                                                                                                                                       |
| --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tooling/__tests__/css-sources.test.ts`                                                             | đổi một dòng `@source not` của `web` từ `sidebar.tsx` thành `button.tsx`                                                                                                                                                                                                                                                     | "apps/web leaves out only components that it does not use"                                                                                                                                                                                                                                                      |
| `tooling/__tests__/page-weight.test.ts`                                                             | bỏ bộ lọc `rel` trong `firstFiles`                                                                                                                                                                                                                                                                                           | tệp `favicon.svg` và phông bị đếm                                                                                                                                                                                                                                                                               |
| `apps/web/e2e/weight.spec.ts`, giới hạn 200 KB                                                      | chạy `pageWeight` với bản dựng cũ                                                                                                                                                                                                                                                                                            | 207.442 byte, quá 200.000                                                                                                                                                                                                                                                                                       |
| `apps/web/e2e/weight.spec.ts`, nén                                                                  | gọi tệp CSS của bản dựng cũ với `Accept-Encoding: br`                                                                                                                                                                                                                                                                        | không có `content-encoding`                                                                                                                                                                                                                                                                                     |
| `packages/ui/src/lib/__tests__/utils.test.ts`                                                       | chạy trước khi có `cn-tables.ts`; rồi thêm `--text-shout` vào `globals.css`                                                                                                                                                                                                                                                  | 8 test đỏ, gồm `cn("text-title text-primary")`; rồi "the merge tables follow globals.css"                                                                                                                                                                                                                       |
| `packages/ui/src/__tests__/tokens.test.ts`                                                          | đổi `--primary-hover` thành `blue-400`                                                                                                                                                                                                                                                                                       | "the values of the design" và "--primary-foreground on --primary-hover"                                                                                                                                                                                                                                         |
| `tooling/__tests__/lint-classes.test.ts`                                                            | chạy trước khi thêm luật vào `vite.config.ts`                                                                                                                                                                                                                                                                                | cả 5 test, gồm `bg-nope`, `p-2 p-4` và import `@workspace/core` trong `packages/ui`                                                                                                                                                                                                                             |
| `tooling/__tests__/lint-boundaries.test.ts`                                                         | đổi `regex` của `uiImportRules` thành `^@workspace/xyz`                                                                                                                                                                                                                                                                      | "the shared components know nothing of the apps"                                                                                                                                                                                                                                                                |
| `apps/web/e2e/light-only.spec.ts`                                                                   | cho `dark` theo máy khách trong `globals.css`                                                                                                                                                                                                                                                                                | `/login` và `/dashboard/` đổi màu                                                                                                                                                                                                                                                                               |
| `packages/core/src/errors/__tests__/error-page.test.ts`                                             | đổi nền trang lỗi thành `#eee`                                                                                                                                                                                                                                                                                               | "has the colors of the app"                                                                                                                                                                                                                                                                                     |
| `packages/ui/gallery/gallery.spec.ts`, phần nền                                                     | thêm chữ `Ж` vào danh sách; góc `tile` về `lg`; `control-lg` về 48px; bỏ một điểm của hình `gem`                                                                                                                                                                                                                             | "Allo holds every letter", "type, corners and margins", "control-lg is a pill", "every shape cuts"                                                                                                                                                                                                              |
| `packages/ui/gallery/gallery.spec.ts`, phần nút                                                     | chạy với nút cũ (`16975e7`); rồi bỏ dòng `@custom-variant data-disabled`                                                                                                                                                                                                                                                     | 20 test đỏ ở hai trình duyệt: chiều cao, góc khi nhấn, đang gửi, nhãn dài, nút chọn, dấu chờ; rồi "a disabled control looks the same under the mouse". Sau audit, trước khi sửa: 9 test đỏ, gồm "whatever cannot be pressed has the grey", "a button answers the mouse on a grey surface", "with forced colors" |
| `apps/web/e2e/layout.spec.ts`, menu ở chữ 200%                                                      | trả `sidebar.tsx` về bản cũ                                                                                                                                                                                                                                                                                                  | bốn hàng Overview, Projects, Account, Preferences bị cắt                                                                                                                                                                                                                                                        |
| `apps/web/e2e/layout.spec.ts`, menu thu gọn                                                         | chạy với bản của R1                                                                                                                                                                                                                                                                                                          | nút menu rộng 31 cao 40px; ở màn cảm ứng bốn hàng chỉ 32px                                                                                                                                                                                                                                                      |
| `packages/ui/src/__tests__/tokens.test.ts`, chữ đỏ trên nền nhạt                                    | chạy với bản của R1                                                                                                                                                                                                                                                                                                          | `badge.tsx` có `[a]:hover:bg-destructive/20` chỉ đạt 4,38                                                                                                                                                                                                                                                       |
| `tooling/__tests__/lint-prototype.test.ts`                                                          | chưa bật luật `prototype/no-import`; rồi bỏ dòng miễn cho `packages/db/scripts`                                                                                                                                                                                                                                              | tám chỗ không được import đều đỏ, "expected [] to deeply equal [1, 2, 5, 6, 7]"; rồi "the script that imports the sample data may read it"                                                                                                                                                                      |
| `tooling/__tests__/css-sources.test.ts`, không lấy CSS của prototype                                | thêm `@import` tới `prototype/design/css/style.css` trong `apps/web/src/styles.css`                                                                                                                                                                                                                                          | "no CSS takes a file of the prototype"                                                                                                                                                                                                                                                                          |
| `packages/ui/gallery/gallery.spec.ts`, phần 3b                                                      | bỏ lần lượt: `--ring` trong `surface-inverse`; `slashed` và `forced-color-adjust-none` của `Swatch`; vòng theo radio; chuyển động `clip-path`; viền của `Shape` ở forced colors; nền mực của `secondary`; `--tone-2` mặc định; luật tắt chuyển động; rồi cắt chính liên kết bao quanh hình                                   | mỗi lần đúng test canh phần đó đỏ; trước khi có code cả 9 test đỏ                                                                                                                                                                                                                                               |
| `packages/ui/gallery/gallery.spec.ts`, sau audit của 3b                                             | chạy trước khi sửa                                                                                                                                                                                                                                                                                                           | quầng trắng quanh chấm, cỡ hình khi chọn và khi nhấn, vòng focus ở forced colors: 3 test đỏ                                                                                                                                                                                                                     |
| `packages/ui/gallery/gallery.spec.ts`, sau R1 của 3b                                                | chạy trước khi sửa; rồi bỏ riêng `#locked-wins`, và trả `background-color` về `ease-springy`                                                                                                                                                                                                                                 | nút `secondary` đang chọn và bị khóa, nút `link` khóa, hai hình trong liên kết khóa đổi vẻ dưới chuột; màu của hình nảy                                                                                                                                                                                         |
| `packages/ui/src/lib/__tests__/cutout.test.ts`, `packages/ui/src/lib/__tests__/photo-ready.test.ts` | chạy trước khi có code; rồi đổi dấu `left`, nhớ ảnh chỉ theo `src`, bỏ `catch`, đặt `src` trước `sizes`                                                                                                                                                                                                                      | góc khung lệch, hỏi ảnh một lần cho ba cỡ, ảnh hỏng, thứ tự `sizes` và `src`                                                                                                                                                                                                                                    |
| `packages/ui/gallery/products.spec.ts`, sáu lần hỏng thật                                           | chạy trước khi sửa lỗi của ảnh so sánh và của audit                                                                                                                                                                                                                                                                          | giá gãy giữa số, vẻ nhạt, ảnh hỏng, góc ảnh phòng, vòng focus của tim, đồ tối ở forced colors                                                                                                                                                                                                                   |
| `packages/ui/gallery/products.spec.ts`, các test còn lại                                            | lần lượt: bỏ cỡ ảnh khỏi tỉ lệ khung; đèn đứng dưới; ảnh phòng `contain`; bỏ chữ "Giá cũ"; ô rộng lên đầu hàng; bỏ vòng trong; bỏ `role="img"`; ô rộng cao một phần ba lưới; nhãn giảm theo px; nền xám khi khóa; tim không hiện khi focus, không hiện khi chạm; vùng bấm của tên hẹp lại; sai mốc cột; tên không xuống dòng | mỗi lần đúng test canh phần đó đỏ                                                                                                                                                                                                                                                                               |
| `packages/ui/gallery/products.spec.ts`, sau R1 của phần 4                                           | chạy trước khi sửa `price.tsx`; rồi đổi `after:absolute` của ảnh thành `after:static`                                                                                                                                                                                                                                        | dòng của giá cao 1,5 và 1,56 lần cỡ chữ thay vì 1,375; "a photo that does not load leaves a plain tile"                                                                                                                                                                                                         |
| `packages/ui/gallery/measure.ts`, `openAt`                                                          | đổi cỡ màn sau khi trang đã mở, như cũ                                                                                                                                                                                                                                                                                       | khoảng 1 trong 110 lượt trên WebKit khi máy tải nặng, trang rộng 335px                                                                                                                                                                                                                                          |
| `packages/ui/src/__tests__/gallery.test.ts`                                                         | chạy với README và hai tệp test của `81a52c8`                                                                                                                                                                                                                                                                                | sáu ảnh không có nguồn; hai tệp test gọi `setViewportSize`                                                                                                                                                                                                                                                      |
| `packages/ui/gallery/site.spec.ts`                                                                  | chạy trên mục mẫu còn trống; rồi hỏng riêng từng chỗ, liệt kê ở [phần 7a](#phần-7a-29122026)                                                                                                                                                                                                                                 | 33 test đỏ; rồi mỗi lần đúng test của chỗ đó                                                                                                                                                                                                                                                                    |

## R1

Đầy đủ, `Snapshot: 2706ecd9728d00cc59171c1c34efbfdfb1ff427c`, base `1f28e28`. Counts: must=0 should=4 minor=2. Verifier chạy cùng lúc, trên cùng cây.

1. Should, nút menu lệch khi thu gọn menu dashboard: đã sửa. Nút là `icon-sm`, bề rộng thanh và hàng menu theo `--control-sm`, nên màn cảm ứng có 44px. Test ở `layout.spec.ts`, chuột và cảm ứng.
2. Should, tệp của dashboard đi qua `web` thì mất nén: đúng, đo lại thấy cùng một tệp có `content-encoding: br` ở cổng riêng và không có khi qua `web`. `fetch` của Node tự giải nén, nên không sửa được bằng cấu hình. Đã ghi vào `docs/operations.md`, đổi tên test cho đúng điều nó đo. Vercel chuyển tiếp bằng rewrite của nó, không qua đoạn này. Là lỗi của kit.
3. Should, không test nào giữ tương phản của chữ đỏ trên nền nhạt: đã thêm test quét mọi component. Nó tìm thêm một chỗ ở `badge.tsx`, đã sửa.
4. Should, trang mẫu không đo ở 820px: đã thêm.
5. Minor, `theme: "light"` còn gửi cho Keycloak. Ruling: không sửa ở đây — đề bài cấm đổi logic của `packages/auth`, và chặng 2 xóa cả `keycloak.server.ts` — giá nếu sai: một tham số thừa trong địa chỉ đăng nhập.
6. Minor, tệp dò của `lint-classes.test.ts` nằm nơi test khác đọc: đã chuyển sang `packages/ui/gallery/`; luật cấm import app nay phủ cả trang mẫu.

Verifier ghi FAIL hoặc NOT RUN cho S8, S11, S12, S13 và T4 đến T7. Ruling: không phải lỗi của lần này — plan đặt chúng ở phần 4 đến 7, còn lần này chỉ gồm phần 1 đến 3 — giá nếu sai: không, vì các phần đó có review riêng. S10 là mục `## Screens` dưới đây.

## R2

Hẹp, `Snapshot: 131d6500f845ae7a0a3693d1d61787480331a0f1`, tính từ snapshot của R1. Counts: must=0 should=0 minor=1; minor là điểm 5 đã ruling ở trên. Kết luận: ship. Dùng hai trong ba lượt, không còn Must hay Should nào mở.

## Audit

Phần 2 (`better-colors`, `better-typography`), agent mới, trang mẫu và bản production. Tám điểm, đều sửa trong phần 3:

1. Chữ 200% bị cắt ở menu dashboard, vì hàng cao cố định (`sidebar.tsx`): đổi sang chiều cao tối thiểu.
2. Tiêu đề trang chồng dòng ở chữ 200%, vì `leading-8` (`page.tsx`): đổi sang `leading-tight`.
3. Nút khóa mờ 50% không đủ tương phản: nay là `accent` với `muted-foreground`.
4. Chữ trong ô nhập đỏ theo khi ô sai (`input.tsx`): ô giữ màu chữ thường.
5. Nút chính không dùng `primary-hover`, `primary-active`: nay có dùng.
6. Lớp nền của hộp thoại là đen 10%: nay là `overlay`.
7. Khó thấy ngôn ngữ đang chọn: nay nền đen chữ trắng.
8. Câu báo lỗi chữ thường: nay đậm 600.

Phần 3 (`better-ui`, `better-motion`, `better-accessibility`), agent mới, trang mẫu cạnh `mau.html#c-nut-chu`, `#c-nut-nho`, trang đăng nhập và khung dashboard. Chín điểm:

1. Liên kết khóa trông như bấm được, vì router tự đặt `aria-disabled`: `data-disabled` nay tính cả hai. Đã sửa, có test.
2. Chip khóa vẫn đổi màu khi rê chuột, chip khóa đang chọn không đọc được. Đã sửa, có test.
3. Rê chuột trên nền xám không thấy gì. Nay là 5% màu chữ như bản thử. Đã sửa, có test.
4. Forced colors: chip và tim mất viền, nút chữ có viền thừa, `aria-current="page"` không được đánh dấu. Đã sửa, có test cho viền.
5. Nút `link` rộng ra khi có dấu chờ. Ghi trong `button.tsx`: nút này không nhận dấu chờ, vì nó không có lề để nhường.
6. Trình đọc màn hình không nghe gì lúc đang gửi. Có từ trước; câu chữ thuộc từng form. Chuyển sang phần 7, đã ghi trong plan.
7. Chữ ô nhập 14px. Nay 16px ở mọi cỡ màn, gồm `textarea` và `native-select`.
8. Số nhỏ che icon trong nút 40px. `CountBadge` chỉ dùng cho nút 48px; trang mẫu bỏ nó khỏi khối `compact`.
9. Ô sai chỉ có viền 1px. Nay thêm viền trong 1px như bản thử.

Tự đo thêm: chữ của nút `destructive` khi nhấn chỉ đạt 4,38:1, nên nền giảm từ 10, 15, 20% còn 8, 13, 13%.

## Proof

Verifier dùng bản production của `80bd72f`, trên Chromium và WebKit. Các dòng ghi "chạy lại" là do agent dựng chạy sau khi sửa R1.

| Yêu cầu                                                                     | Kết quả | Bằng chứng                                                                                                                                                       |
| --------------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1 token theo prototype                                                     | PASS    | so tên token của `theme.css` với `globals.css`, chỉ thiếu những tên đã có cách khác; `bg-blue-700` bị `semantic-tokens-only` báo (`80bd72f`)                     |
| S2 tương phản                                                               | PASS    | đo 168 trạng thái nút, thấp nhất 5,04; viền ô 4,83; viền focus 17,72 (`80bd72f`). Chạy lại `tokens.test.ts`: 65 test qua                                         |
| S3 lint class                                                               | PASS    | tệp dò ở ba nơi: `Unknown class detected: bg-nope`, `Conflicting class detected`, lint thoát mã 1 (`80bd72f`)                                                    |
| S4 `cn` theo token                                                          | PASS    | `cn("text-title text-primary")` giữ cả hai; thêm token thì test báo chạy `pnpm --filter ui tables` (`80bd72f`)                                                   |
| S5 CSS riêng từng app                                                       | PASS    | CSS của `web` 70.080 byte, không có class của sidebar; của dashboard 139.850 byte (`80bd72f`)                                                                    |
| S6 cân nặng trang chủ                                                       | PASS    | `pageWeight` ra 180.118 byte, giới hạn 200.000 (`80bd72f`); sau khi sửa R1 là 180.106                                                                            |
| S7 nén                                                                      | PASS    | `Accept-Encoding: br` nhận `content-encoding: br`, 484.895 còn 138.339 byte (`80bd72f`). Riêng tệp dashboard đi qua `web` thì không nén: xem R1 điểm 2           |
| S8 trang mẫu đủ component                                                   | NOT RUN | thuộc phần 4 đến 7; nay có 7 trong 40 tệp, chưa có test đếm. Bản production không chứa trang mẫu                                                                 |
| S9 không tràn, cỡ nút                                                       | PASS    | 1440, 820, 390, 320px và chữ 200%: không tràn; nút 44, 48, 56px (`80bd72f`). Chạy lại `gallery.spec.ts`: 77 qua, 1 bỏ qua vì chỉ Chromium giả được forced colors |
| S10 so với prototype                                                        | PASS    | xem `## Screens`; ảnh ở bốn cỡ, chụp sau khi sửa R1 trên nền `80bd72f`                                                                                           |
| S11 hình đổi dáng                                                           | NOT RUN | component `Shape` thuộc phần 7                                                                                                                                   |
| S12 chọn màu, cỡ                                                            | NOT RUN | thuộc phần 5                                                                                                                                                     |
| S13 giá                                                                     | NOT RUN | thuộc phần 4                                                                                                                                                     |
| S14 dashboard gọn, cảm ứng 44px                                             | PASS    | chuột 40 và 32px; cảm ứng ở 1180 × 820 từ 44 đến 48px (`80bd72f`). Menu thu gọn sửa sau R1, `layout.spec.ts` chạy lại qua                                        |
| S15 chỉ giao diện sáng                                                      | PASS    | máy tối và cookie `theme=dark` trên 8 trang: nền trắng, không nút đổi giao diện (`80bd72f`)                                                                      |
| T7a.1 tắt JavaScript vẫn mở bảng và câu hỏi                                 | PASS    | chạy lại sau R1: "the products panel and the questions open" ở hai trình duyệt (`cac0ff3`)                                                                       |
| T7a.2 bảng dưới nút, trong màn hình, đóng khi bấm liên kết và khi focus rời | PASS    | chạy lại sau R1: 1440, 820, 390, 320px, và khi tắt anchor positioning (`cac0ff3`)                                                                                |
| T7a.3 vòng focus của mục trong `ShapeNav` còn đủ                            | PASS    | verifier FAIL trên `609cc03`: ở 390px "Tất cả" từ -71 tới 32, "Đèn" từ 357 tới 460. Sửa rồi chạy lại: Tab từng mục, tới và lui, ở 820, 390, 320px (`cac0ff3`)    |
| T7a.4 `Section` có tên, `SkipLink` nhận `href` khác                         | PASS    | chạy lại sau R1, thêm `#sản-phẩm` và `#3-phòng` (`cac0ff3`)                                                                                                      |

Sau khi sửa R1, chạy cả bộ: `pnpm check` 0, `pnpm knip` 0, `pnpm test` 0 (tooling 350 qua, 26 bỏ qua; các gói 75, 75, 226, 147, 124, 42, 29), `E2E_PORT=4273 pnpm test:e2e` 0 (web 291, trang mẫu 77). Không chạy: e2e của Keycloak và Redis, iPad thật, trình đọc màn hình thật.

## Screens

Look chosen: `prototype/design/mau.html`, giao diện chủ dự án đã duyệt; không bày phương án mới.

| Page                                                                         | Who opens it and why                 | States seen                                                  | Sizes and themes                                     | Measured                                                                                  |
| ---------------------------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------ | ---------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `packages/ui/gallery/buttons.tsx`, cạnh `mau.html#c-nut-chu` và `#c-nut-nho` | người dựng trang, để xem và chọn nút | thường, rê chuột, focus, nhấn, chọn, khóa, đang gửi, chữ dài | 1440, 820, 390, 320px; giao diện sáng; forced colors | cao 44, 48, 56 và 32, 40, 48px; góc khi nhấn 8 và 12px; bề rộng khi gửi không đổi         |
| `apps/web/src/features/auth/components/login-page.tsx`                       | chủ và nhân viên, để đăng nhập       | trống, sai mật khẩu, đang gửi                                | 1440, 820, 390, 320px; giao diện sáng                | ô và nút 48px, chữ ô nhập 16px                                                            |
| `apps/dashboard/src/components/app-sidebar.tsx`                              | nhân viên, để đi giữa các mục        | mở, thu gọn, đang chọn, chữ 200%                             | 1440, 820, 390, 320px; chuột và cảm ứng              | hàng thu gọn 32 và 44px, icon thẳng một cột                                               |
| `apps/dashboard/src/features/accounts/components/accounts-page.tsx`          | chủ, để thêm, sửa, khóa người        | danh sách, menu của hàng, hộp thêm, hộp báo lỗi              | 1440px chuột, 390px cảm ứng; máy đặt giao diện tối   | không tràn, nền trắng; nút và ô 40 và 48px; dòng menu 28px cả khi chạm tay, sửa ở phần 7b |
| `apps/dashboard/src/features/password/components/password-page.tsx`          | mọi người dùng, để đổi mật khẩu      | trống                                                        | 1440px chuột, 390px cảm ứng; máy đặt giao diện tối   | không tràn, nền trắng; nút và ô 40 và 48px                                                |

| `packages/ui/gallery/buttons.tsx`, hàng "Liên kết lọc", "Chấm màu", "Trên nền mực", cạnh `mau.html#c-chon-mau` và `#c-nut-nho` | người dựng trang, để xem lựa chọn bằng liên kết | thường, rê, focus, nhấn, đang chọn, khóa | 1440, 820, 390, 320px; chuột và cảm ứng; forced colors sáng và tối | vùng bấm của chấm 44px; chấm 24px; vòng focus trên nền mực trắng |
| `packages/ui/gallery/foundations.tsx`, mục "Hình", cạnh `mau.html#hinh` và `#c-hinh-loai` | người dựng trang, để xem hình cắt | thường, rê, focus, nhấn, đang chọn, không có tông | 1440, 820, 390, 320px; tắt chuyển động; forced colors | hình khi chọn lớn 1,1, khi nhấn 0,95; viền forced colors 2px |
| `packages/ui/gallery/products.tsx`, cạnh `mau.html#c-the`, `#c-the-kieu` và `#c-gia` | người dựng trang, để xem thẻ món và giá | thường, rê, focus, đã lưu, nút khóa, tạm hết, đang giảm, tên dài, ảnh hỏng | 1440, 820, 390, 320px; chuột và cảm ứng; chữ 200%; forced colors tối | 4, 2, 1 cột; ô cùng hàng cao bằng nhau; vùng bấm từ 44px; ảnh lệch tỉ lệ dưới 1% |
| `packages/ui/gallery/site.tsx`, cạnh `index.html`, `danh-muc.html`, `mau.html#c-dau-trang` và `#c-hinh-loai` | người dựng trang, để xem khung của trang khách | bảng đóng và mở, trang và loại đang mở, rê, focus, hỏi đáp đóng và mở, 0 và 1 loại, tên shop dài, tên loại dài, địa chỉ dài, tắt JavaScript | 1440, 820, 390, 320px, và màn thấp 340px; chuột và cảm ứng; chữ 200%; forced colors; giảm chuyển động | bảng cách nút không quá 24px, cách mép 16 và 40px; vùng bấm từ 44px; hàng hình luôn lộ 20 đến 80% món kế |

Khác prototype, có lý do:

- Chip khóa dùng chữ `muted-foreground` trên nền `muted` thay vì mờ cả chip: chữ mờ không đủ tương phản.
- Nút `destructive` và cỡ `compact` không có ở prototype: chỉ dashboard dùng.
- Dấu focus của nút `link` bo tròn, của prototype vuông: mọi nút dùng chung một góc.
- Nút thêm vào giỏ và chip bỏ lọc chưa có: thuộc phần 4 và 6.

## Rebase lên main sau chặng 2

Ngày 29/12/2026, phần 1 đến 3 chuyển từ `1f28e28` sang `2c42a06`. Mã commit ở các mục trên là mã cũ: `80bd72f` nay là `e86f82c`, `75b36a7` nay là `3bba4bc`.

- Bỏ theo main: giao diện Keycloak, các trang mẫu, test của chúng. Bỏ theo nhánh này: test "dashboard theo giao diện sáng tối của web".
- Xóa vì mất nơi dùng cuối: `SearchForm`, `FrameStatus`, `TableMissing`.
- Sửa ngoài xung đột: `apps/web/src/styles.css` đọc lại `native-select.tsx`, vì `web` tới được nó qua `ChoiceField` của core; hai test đổi tên người và chỗ đặt tệp dò. Các trang mới đã dùng `Button`, `Input`, `Frame` nên nhận cỡ và token mà không cần sửa.
- Ruling: không mở thêm lượt review — phần sửa ngoài xung đột chỉ xóa code không ai gọi và chữa test, không có logic hay vẻ ngoài mới — giá nếu sai: một luật lint hoặc test bị mất khi gỡ xung đột ở `vite.config.ts`; các test đo từng luật vẫn đỏ khi luật mất.
- Kiểm trên cây cuối: `pnpm check` 0, `pnpm knip` 0, `pnpm test` 0 (tooling 355 qua, 25 bỏ qua); với `E2E_PORT=4273`: web 213 qua, trang mẫu 77 qua, 1 bỏ qua.

## Phần 3b, 29/12/2026

Audit của `ui-flow` chạy trước R1: một agent mới, `better-ui` và `better-accessibility`. 9 điểm:

1. Vòng focus mất trên nút đang chọn ở forced colors nền tối: đã sửa ở `button` và `toggle`. Lỗi có từ phần 3.
2. Quầng trắng 2px quanh mọi chấm màu: đã sửa.
3. Hình đang chọn khó phân biệt: hình lớn 1,1 đã làm; nhãn nền mực thuộc `ShapeNavLabel`, phần 7a.
4. "Tất cả" ở prototype thành màu mực khi rê: phần 7a, ghi trong plan.
5. Nhấn hình không có phản hồi: đã sửa, 0,95.
6. Liên kết khóa trông như dùng được ở forced colors: đã sửa, `GrayText`.
7. `outline` và `secondary` đang chọn chìm trên nền mực: ghi vào `docs/ui.md`, chưa nơi nào cần.
8. Ruling: dấu nhân 14px che hết chấm 12px khi chấm nhỏ nằm trong liên kết đang chọn, không sửa — spec chỉ đặt chấm nhỏ ở `ColourDots` trên ảnh món, không nằm trong liên kết nào — giá nếu sai: thấy dấu nhân thay cho màu.
9. Chấm khóa ở trang mẫu còn `href`: đã sửa.

CSS nặng thêm 3,6 KB vì `Shape` mang đủ mười hình: loại hàng nào dùng hình nào là dữ liệu. Trang chủ còn 16.285 byte tới mức 200.000.

Kiểm trên nền `40f7e0e`: `pnpm check` 0, `pnpm knip` 0, `pnpm test` 0 (tooling 355 qua, 25 bỏ qua); với `E2E_PORT=4273`: web 213 qua, trang mẫu 97 qua, 3 bỏ qua vì chỉ Chromium giả được forced colors. Không thử: iPad thật, trình đọc màn hình thật, Firefox.

### R1 của phần 3b

Base: `40f7e0e`. Snapshot: `ee30d9f`. Counts: 1 Must, 0 Should, 1 Minor.

1. **Must**, `button.tsx`: `secondary` vừa đang chọn vừa bị khóa đổi sang `inverse-hover` khi rê, chữ còn khoảng 1,4:1. Đã sửa ở gốc: `data-disabled` trong `globals.css` mang trọng số của một id không tồn tại, nên không cặp trạng thái nào thắng được nó, ở mọi component. Test "a locked control looks the same under the mouse, also when it is chosen" nay quét mọi control bị khóa của mục Nút và Hình thay cho năm tên. Nó tìm thêm hai chỗ cùng kiểu, đã sửa: gạch chân của nút `link` khóa dịch khi rê, và `Shape` trong liên kết khóa vẫn đổi hình, co lại khi nhấn.
2. **Minor**, `shape.tsx`: màu nền nảy quá đích. Đã sửa: `transition-shape` cho màu `ease-out` 200 ms, hình, góc xoay và cỡ vẫn nảy. Đúng cả khi máy tắt chuyển động.

Quyết định của người giữ nhánh chính: liên kết lọc đang chọn không bao giờ bị khóa, kể cả khi không còn món. Ghi ở mục 10 của spec, và ở phần để lại cho chặng 3 của plan.

Hai test đọc trang quá sớm trên WebKit cũng được sửa: cỡ chữ theo màn hình nay chờ trang xếp lại, đường cong đọc từ kiểu đã tính thay vì từ chuyển động đang chạy.

Kiểm sau khi sửa: `pnpm check` 0, `pnpm knip` 0, `pnpm test` 0 (tooling 355 qua, 25 bỏ qua); với `E2E_PORT=4273`: web 213 qua, trang mẫu 91 qua, 3 bỏ qua. Trang mẫu ít test hơn trước vì một test quét mọi control khóa thay cho mỗi tên một test.

### R2 của phần 3b, hẹp

Package tính từ `ee30d9f` tới `573a842`. Hai phát hiện của R1 đều đã sửa đúng, không có lỗi mới. Counts: 0 Must, 0 Should, 0 Minor. Review của phần 3b đóng.

## Phần 4, 29/12/2026

### Thứ có sẵn đã xem

| Đã xem                                                       | Dùng hay bỏ             | Vì sao, nguồn                                                                                                                                         |
| ------------------------------------------------------------ | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AspectRatio` của shadcn                                     | bỏ                      | chỉ đặt `aspect-(--ratio)` lên một `div`; `aspect-square` của Tailwind làm được. [Tài liệu](https://ui.shadcn.com/docs/components/base/aspect-ratio)  |
| `Badge` của shadcn                                           | dùng, sửa tại chỗ       | thêm `sale` và `inverse`; `min-h-5` và bỏ `overflow-hidden` giống nhánh `luu-chung`                                                                   |
| `Card`, `Item` đang có                                       | bỏ                      | cả hai có khung, viền hoặc hàng ngang; thẻ món là ảnh và chữ trần                                                                                     |
| `useRender` của Base UI                                      | dùng                    | để tên món thành `<Link>`, giống `ButtonLink`                                                                                                         |
| `Button` đang có cho nút phủ ảnh                             | bỏ                      | khóa thì đổi nền và màu; nút này phải trong suốt, nên là `<button>` thường                                                                            |
| `Swatch`, `tones`, `shape-cookie12`, `Toggle variant="like"` | dùng                    | có từ phần 3 và 3b                                                                                                                                    |
| Đơn vị `cqw`, `cqh` của CSS                                  | dùng                    | cỡ món theo ô mà không đo bằng JavaScript. [Container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_queries) |
| `HTMLImageElement.decode()`                                  | dùng trong `photoReady` | trình duyệt tự báo khi ảnh vẽ được. [Tài liệu](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode)                              |
| Thư viện ảnh                                                 | bỏ                      | `srcSet`, `sizes`, `width`, `height`, `loading` của trình duyệt là đủ; app tạo sẵn các cỡ                                                             |

### Khác prototype, có lý do

- Dưới 768px ô rộng là ô thường, và không có nút giỏ: spec đã chốt.
- Vòng trắng của tim trên điện thoại rộng 44px, prototype vẽ 36px trong vùng bấm 44px: dùng chung `Toggle`, là tệp của 3b.
- Giá trên điện thoại cỡ 16px thay vì 14px, vì không còn nút giỏ bên cạnh.
- Khi lọc theo màu chưa có nhãn chấm kèm tên màu: spec chỉ yêu cầu ảnh của màu đó.
- Ảnh hỏng thì ô trống, không có chữ "Chưa tải được ảnh": báo bằng chữ cần JavaScript ở mọi ảnh, còn tên món nằm ngay dưới.

### Audit

Một agent mới, `better-layout`, `better-typography`, `better-accessibility`. 10 điểm:

1. Giá lớn gãy giữa số ở chữ 200%: đã sửa, cỡ chữ không quá 12% bề rộng màn.
2. Vòng focus của tim mất trên ảnh phòng tối: đã sửa, có dải trắng.
3. Ảnh hỏng để lại biểu tượng và chữ bị cắt: đã sửa ở Chromium. Ruling: WebKit vẫn vẽ dấu "?", không sửa — WebKit không vẽ `::after` của ảnh hỏng, đã thấy trên ảnh chụp, che được thì cần JavaScript ở mọi ảnh — giá nếu sai: ô ảnh hỏng trên Safari trông thô.
4. Đồ tối màu chìm ở forced colors nền tối: đã sửa, ô ảnh giữ nền sáng.
5. Nhãn giảm che ghế ở 820px: đã sửa, nhãn chỉ lớn lên từ `lg`. Ở 390 và 320px vẫn chạm góc ghế, như prototype.
6. Ruling: giá đứng xa tên khi món bên cạnh có tên dài, không sửa — `prototype/design/DESIGN.md` dòng 95: giá trong một hàng nằm cùng một dòng — giá nếu sai: khoảng trống ở hàng có tên rất dài.
7. Ruling: ảnh phòng ở ô rộng cắt mất lưng ghế, không sửa — ảnh mẫu là ảnh vuông — giá nếu sai: không, app chọn ảnh; đã ghi cho chặng 3.
8. Đèn đen thành xám khi tạm hết: đã sửa, độ mờ 70% thay cho 50%.
9. Tên món đọc bốn lần: chữ do app đưa vào, đã ghi cho chặng 3.
10. Ruling: "Từ" đứng riêng một dòng ở 320px với giá chín chữ số, không sửa — `packages/ui/src/components/price.tsx` cho xuống dòng giữa các phần để số không gãy — giá nếu sai: hơi lẻ.

### Kiểm

`pnpm check` 0, `pnpm knip` 0, `pnpm test` 0 (tooling 355 qua, 25 bỏ qua); với `E2E_PORT=4273`: web 213 qua, trang mẫu 138 qua, 10 bỏ qua vì chỉ Chromium giả được forced colors, chữ 200% và Tab qua liên kết. Trang chủ còn 15.033 byte tới mức 200.000.

Test "a long label breaks into lines at 320 px" đỏ hai lần trên WebKit khi máy tải nặng: đã tìm ra và sửa, xem R1 của phần 4.

Không thử: iPad thật, trình đọc màn hình thật, Firefox.

### R1 của phần 4

Status: closed 2026-12-29, hai trong ba lượt. Base: `dc69bf2`. Snapshot: `836a03b`. Counts: 0 Must, 0 Should, 3 Minor. Cả ba, và chỗ còn hở ở trên, đã sửa.

1. **Minor**, `price.tsx`: `cn` bỏ `leading-snug` vì class cỡ chữ đứng sau. Đã sửa: đặt sau cỡ chữ ở từng `size`; giá lớn 30px nay có dòng 41,25px thay vì 45px. Test "the lines of a price stand 1.375 times its size apart". Đã soát các component khác có `leading-*`: không chỗ nào bị bỏ như vậy.
2. **Minor**, `products.spec.ts`: test ảnh hỏng qua trên WebKit dù ô vẫn hiện dấu "?". Đã sửa: tách phần đo `::after` thành test riêng, bỏ qua ở WebKit kèm lý do; chữ cho trình đọc màn hình vẫn đo ở cả hai. Chú thích của `cutout.tsx` và `photo.tsx` ghi rõ Safari không che.
3. **Minor**, `gallery/img/README.md`: sáu ảnh không truy được về gốc. Đã sửa: mỗi ảnh có tên tệp prototype, đối chiếu trùng từng byte, và mã ảnh gốc. `t-thu` cắt từ phòng `s-goc-doc-sach`.
4. Test chập chờn "a long label breaks into lines at 320 px": không dùng `expect.poll`, vì chờ không chữa được. Trang đã rộng 320px nhưng WebKit vẫn áp media query của màn rộng (lưới 5 cột, lề 40px); đo liên tục 3 giây vẫn 335px, ép xếp lại thì đúng 320px. Đã sửa: `openAt` trong `measure.ts` đặt cỡ màn rồi mới mở trang, như tài liệu Playwright khuyên, và mọi test đổi cỡ màn của trang mẫu đều dùng. Cách cũ hỏng 2 trên 250, 4 trên 500 và ít nhất 4 trên 500 lượt; cách mới 0 trên 600, cùng mức tải.
5. Thấy khi chạy lại: "a locked control looks the same under the mouse, also when it is chosen" hết hạn 30 giây một lần trên WebKit khi máy bận; chạy gần như một mình nó đã mất 13 đến 17 giây vì đi qua từng control bị khóa. Đã thêm `test.slow()`, phép đo giữ nguyên.

### R2 của phần 4

Hẹp, tính từ `abbabeb` sau khi rebase lên `6b01685`. Bốn điểm trên đều đã sửa đúng, không có lỗi mới. Counts: must=0 should=0 minor=0. Kết luận: ship.

## Phần 7a, 29/12/2026

Status: closed 2026-12-29, hai trong ba lượt. Base: `fb6fdab`, rebase lên `54a4e24`. Snapshot: `609cc03`.

Look chosen: existing pattern, prototype.

### Thứ có sẵn đã xem của phần 7a

| Đã xem                                                             | Dùng hay bỏ        | Vì sao, nguồn                                                                                                                                                                  |
| ------------------------------------------------------------------ | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `NavigationMenu` của Base UI, và của shadcn dựng trên đó           | bỏ                 | cần JavaScript mới mở; bảng phải mở được khi tắt JavaScript. [Tài liệu](https://base-ui.com/react/components/navigation-menu)                                                  |
| `popover` và `popoverTarget` của trình duyệt                       | dùng               | mở, Esc, bấm ra ngoài và trả focus mà không cần mã. [Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API)                                                |
| CSS anchor positioning                                             | dùng, có đường lui | bảng theo nút, cả khi header xuống hàng. Trình duyệt chưa có thì bảng treo dưới header. [Tài liệu](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Anchor_positioning) |
| `Accordion` của Base UI                                            | bỏ                 | cần JavaScript mới mở; `<details>` đủ, kể cả chỉ mở một câu bằng `name`. [Tài liệu](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/details)              |
| `Shape`, `tones`, `surface-inverse`, `Button`, `useRender` đang có | dùng               | từ phần 3 và 3b                                                                                                                                                                |
| `Alert`, `SkipLink` đang có                                        | dùng, sửa tại chỗ  | thêm `notice`; nhận `href` và props                                                                                                                                            |

### Khác prototype, có lý do, ở phần 7a

- Không có đường kẻ dưới header, quanh bảng Sản phẩm và giữa các câu hỏi: ngày 29/12/2026 chủ dự án muốn gần như không viền. Khoảng trống tách thay, và bảng có nền `muted`. Viền vẫn còn nhưng trong suốt, chỉ hiện ở forced colors, nơi nền mất. Không có bóng ở đâu, kể cả bảng đang mở: chủ dự án chỉ chấp nhận hiệu ứng gốc của shadcn ở hộp thoại, bảng trượt và những thứ như vậy. Nội dung cuộn dưới header không có vạch hay bóng ngăn.
- Hàng loại đứng trên nền trắng, không trong khay xám; không có khối xám: chủ dự án chê khay xám.
- Chưa có chấm vàng trong tên shop và số điện thoại cỡ lớn ở chân trang: chấm là dấu hiệu của shop, app đưa vào `SiteBrand` được; số điện thoại là một liên kết như các liên kết khác.
- Loại đang mở có nhãn nền mực: riêng hình thì khó biết, ghi ở audit của 3b.

### Hỏng thử của phần 7a

Chromium, mỗi dòng một lần sửa hỏng rồi trả lại; bản tốt không đỏ test nào.

- Bảng Sản phẩm: bỏ `popoverTarget`; `popover="manual"`; bỏ `justify-self-stretch`; bỏ giới hạn cao; đẩy bảng xuống 64px; bỏ đóng khi bấm liên kết; bỏ đóng khi focus rời; lưới lệch; cuộn hết bảng thì trang cuộn theo; chữ ngắn gãy đôi; nút không đổi nền; mũi tên không quay; viền đen 2px; không viền.
- Hàng loại: vòng focus ra ngoài; vừa khít bốn món; chia cột như cũ ở máy tính bảng; `overflow-x-hidden`; không cuộn tới mục đang chọn; hàng rỗng vẫn đứng đó; hình lệch lề; món hẹp hơn chữ; nhãn không có nền mực, và không có màu ở forced colors; món không tông không thành mực; ảnh món cũng thành mực.
- Header: không dính; vẫn dính ở màn thấp; tên shop không xuống dòng, hoặc chiếm cả hàng; trang đang mở không có nền, và không có màu ở forced colors.
- Chân trang: liên kết thấp hơn 44px; cột co lại; không viền; liên kết màu mực.
- Còn lại: `Section` không tên, hoặc trùng `id`; `SkipLink` khóa `href`, bỏ props, bỏ `onClick` của app, để trình duyệt tự nhảy, hoặc có viền dày; `notice` có liên kết màu mực, hoặc góc bo; câu hỏi vẫn chuyển động khi đã tắt, dấu không quay, không bấm được.

Bốn lần lúc đầu không đỏ, nên đã sửa test, không sửa code: lộ món kế nay đo từ đầu hàng, hàng rỗng nay đo `display`, và màu ở forced colors nay so với nền trang. Nền của trang đang mở nay đo bằng nền của nút đang mở bảng, vì `Button` tự có một nền đậm hơn khi được chọn.

### Audit của phần 7a

Một agent mới, một lượt `better-interface`, trên trang mẫu đang chạy. 5 điểm, đã sửa cả năm, mỗi điểm có test đỏ trên bản cũ:

1. Ở 684 đến 736px và 816 đến 852px, hàng loại giấu hẳn món cuối mà không lộ phần nào: nay mỗi cỡ màn dưới 1024px đều lộ nửa món kế. Từ 1024px món rộng cố định 112px; shop có hơn 8 loại thì cần đo lại.
2. Bảng Sản phẩm ở 1280px xuống hàng 7 và 1, ở 1440px trống lệch bên phải: nay một hàng đều từ 1280px.
3. Màn thấp, cuộn hết bảng thì trang cuộn theo và mang bảng đi: đã sửa ở Chromium. WebKit trên Windows vẫn cuộn theo, chưa thử iPhone thật.
4. `SkipLink` khi focus có hai viền chồng thành 4px: bỏ một.
5. "Bán chạy" gãy hai dòng trên điện thoại: thu lề của nhãn chưa chọn.

`SkipLink` nay cuộn và đưa focus tới đích mà không thêm mục vào lịch sử, bằng đoạn mã có từ PR 13, và vẫn gọi `onClick` của app. Không component nào khác của phần này tự đặt liên kết trong trang.

### Kiểm của phần 7a

`pnpm check` 0, `pnpm knip` 0, test của `ui` 84 qua, tooling 364 qua, 25 bỏ qua; với `E2E_PORT=4273`: trang mẫu 302 qua, 24 bỏ qua ở WebKit vì chỉ Chromium giả được chữ 200%, forced colors và Tab qua liên kết; e2e của web 265 qua sau khi rebase lên PR 13. Trang chủ còn 13.479 byte tới mức 200.000.

`gallery.spec.ts` tìm "Ghế", "Sofa", "Bàn" trong cả trang và đo cả hình đang ẩn, nên đỏ khi mục mới vào trang mẫu: nay tìm trong mục Nút và chỉ đo hình đang thấy, phép đo giữ nguyên.

Không thử: điện thoại thật, trình đọc màn hình thật, Firefox. Trình duyệt chưa có anchor positioning mới chỉ giả bằng cách tắt hỗ trợ, từ sau R1.

### R1 của phần 7a

Base: `origin/main`. Snapshot R1: `609cc03`. Counts: 0 Must, 2 Should, 3 Minor. Verifier: T7a.3 FAIL. Mọi điểm sửa ở `cac0ff3`, mỗi điểm có test đỏ trên bản cũ.

1. **Should**, `shape-nav.tsx`: `aria-current` đổi khi trang đang mở thì hàng không cuộn theo. Đã sửa: `MutationObserver` trên `aria-current`, gỡ khi hàng biến mất; focus giữ nguyên.
2. **Should**, `nav-panel.tsx`: thiếu `position-area` thì bảng che header và nút khi có dòng thông báo ở trên. Đã sửa: đặt bảng theo mép dưới thật của header khi mở, khi cuộn và khi đổi cỡ màn. Tắt JavaScript thì vẫn là `--head`, nên trường hợp đó, trên trình duyệt cũ và ở đầu trang, bảng còn che header.
3. **T7a.3**, `shape-nav.tsx`: trình duyệt không cuộn tới mục đã lộ một phần. Đã sửa: focus bằng bàn phím thì đưa mục vào giữa hàng. Bấm chuột hay chạm thì không, để mục không chạy khỏi con trỏ; có test riêng. Test cũ nhảy từ đầu tới cuối nên không thấy.
4. **Minor**, `alert.tsx`: chữ bôi đen trong `notice` là trắng trên vàng nhạt. Đã sửa; test đo cả chân trang.
5. **Minor**, `page.tsx`: `querySelector` với hash có dấu hoặc bắt đầu bằng số thì ném lỗi. Đã sửa bằng `getElementById` với hash đã giải mã.
6. **Minor**, `shape-nav.tsx`: `group/shape-nav` thừa trên `<ul>`. Đã bỏ.
7. Chủ dự án, cùng ngày: không viền và không bóng, trừ thứ thật sự nổi. Header, `Section`, chân trang, `Alert` không có bóng; bóng của bảng giảm từ 25% xuống 12%.

Đã tìm cả kiểu lỗi trong `packages/ui`, `packages/core` và hai app: không nơi nào khác đọc hash, đổi `--foreground`, hay dùng `position-area`. Bảng thấp ở 390 × 340px: Tab tới đâu liên kết đủ tới đó, có test. Còn `Table` cũng cuộn ngang và chưa đo kiểu lỗi 3; tệp đó thuộc phần 7b.

Hỏng thử thêm: bỏ observer; bỏ cuộn theo focus; cuộn cả khi bấm chuột; bỏ đặt chỗ khi mở, khi cuộn; bỏ mức thấp nhất là 0; bỏ giải mã hash; bỏ màu chữ bôi đen; trả bóng 25%. Mỗi lần đỏ đúng test của nó. Bỏ đặt chỗ khi mở lúc đầu không đỏ, vì lần cuộn trước đó đã đặt hộ; đã thêm test đổi chiều cao thông báo mà không cuộn.

### R2 của phần 7a

Hẹp, từ snapshot `609cc03`. Counts: must=0 should=0 minor=0. Người soát chạy lại `site.spec.ts` ở hai trình duyệt: 134 qua, 4 bỏ qua.

Sau R2 chủ dự án xem ảnh và nói lần nữa: "đã bảo no shadow rồi". Bảng Sản phẩm bỏ hẳn bóng, tách bằng nền `muted`. Chỉ đổi kiểu, không có logic mới. Test "nothing has a shadow, and the open panel is parted by its tone" đỏ trên bản có bóng.

Kiểm trên `cac0ff3`: `pnpm check` 0, `pnpm knip` 0, test của `ui` 84 qua, trang mẫu 330 qua, 24 bỏ qua. Không chạy lại e2e của web.
