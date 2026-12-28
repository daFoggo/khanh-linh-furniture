# Spec: Nền giao diện của Khánh Linh

Status: approved (28/12/2026, chủ dự án giao quyền tự duyệt spec từng chặng). Source: chặng "Nền giao diện" trong [spec bản 1](../2026-12-28-ban-1/spec.md) và lời chủ dự án ngày 28/12/2026. Record: none

Số đo gốc, tài liệu đã đọc và nguồn trên web nằm ở [research.md](research.md).

## Intent

Chủ dự án muốn giao diện của `prototype/` là đích, nhưng không chép cách dựng tạm của nó. Phải có Tailwind đúng cách trước, rồi design system đúng cách, để bảy chặng sau dựng trang mà code không bẩn dần.

Xong chặng này thì:

- `packages/ui` có đủ mảnh để ghép mọi trang của bản 1, nhìn giống prototype.
- `apps/web` và `apps/dashboard` dùng chung một bộ màu, chữ, góc, hình; chỉ khác độ dày.
- Agent viết trang mới mà dùng sai thì máy báo lỗi, không chờ người nhìn ra.
- Trang danh mục còn chỗ trong mức 200 KB.

Ràng buộc: vẻ ngoài của prototype giữ nguyên. Nghiêng về Material 3 (M3) ở chỗ prototype còn mỏng, nhưng không chép và không thêm thư viện Material. Chỉ có giao diện sáng. Giao diện chỉ có tiếng Việt từ chặng 3.

Ngoài phạm vi: trang thật của khách (chặng 3), form món và bảng giá (chặng 4), trang bài viết (chặng 7), giỏ hàng, đặt hàng.

## Requirements

1. Màu, cỡ chữ, góc, khoảng cách, hình, chuyển động chỉ khai ở `packages/ui/src/styles/globals.css`. Mỗi vai trò trong `prototype/design/DESIGN.md` có một token cùng tên, trừ bốn tên thời lượng (`fast`, `base`, `slow`, `exit`), vì Tailwind đã có `duration-150`, `200`, `300`. Proved by: `packages/ui/src/__tests__/tokens.test.ts` so danh sách tên; lint `outtrue/semantic-tokens-only`.
2. Mọi cặp chữ và nền đạt tương phản 4,5; viền ô nhập, vòng focus và chấm trạng thái đạt 3. Proved by: `tokens.test.ts` tính từ giá trị thật của Tailwind, gồm cả lúc rê và nhấn.
3. Class không có thật hoặc chọi nhau làm `pnpm check` đỏ, ở cả `packages/ui` và hai app. Proved by: `tooling/__tests__/lint-classes.test.ts` với `bg-nope` và `p-2 p-4`.
4. `cn()` hiểu token của shop: `cn("text-title text-primary")` giữ cả hai, `cn("rounded-control rounded-lg")` giữ cái sau. Proved by: `packages/ui/src/lib/__tests__/utils.test.ts`; cùng test đó dựng lại `cn-tables.ts` và báo khi tệp đã cũ.
5. Trang khách không tải CSS của component chỉ dashboard dùng. Proved by: `tooling/__tests__/css-sources.test.ts` báo khi trang khách dùng một component đã bị loại khỏi CSS.
6. Trang khách nặng nhất không quá 200 KB JavaScript và CSS sau nén gzip ở lần tải đầu. Proved by: `tooling/page-weight.ts` đọc HTML của bản production, cộng mọi script, modulepreload và stylesheet; chạy trong `pnpm test:e2e`. Chặng này chặn ở trang chủ; trang đăng nhập chỉ ghi số, vì khách không mở nó; chặng 3 thêm danh mục.
7. Máy chủ trả tệp JavaScript và CSS đã nén khi trình duyệt nhận được. Proved by: e2e gọi một tệp với `Accept-Encoding: br` và thấy `content-encoding: br`.
8. Có trang mẫu `packages/ui/gallery` bày mọi component với đủ trạng thái. Trang này không lên bản production. Proved by: test đếm mỗi tệp trong `src/components` có mặt ở trang mẫu; `pnpm build` không chứa trang mẫu.
9. Ở trang mẫu, không có gì tràn ngang tại 1440, 820, 390, 320px và khi phóng chữ 200%. Nút của trang khách cao 48px, vùng bấm nhỏ nhất 44px. Proved by: `packages/ui/gallery/gallery.spec.ts` chạy Playwright trên Chromium và WebKit bằng cấu hình riêng `packages/ui/playwright.config.ts`. `pnpm test:e2e` ở gốc chạy cả `web` lẫn `ui`, và CI cài thêm WebKit.
10. Mỗi component mới được so ảnh cạnh ảnh với prototype ở bốn cỡ trên. Khác chỗ nào thì ghi lý do. Proved by: mục `## Screens` trong `review.md` và ảnh gửi chủ dự án.
11. Hình cắt biến dạng khi rê hoặc chọn; máy tắt chuyển động thì đổi ngay. Vòng focus không bị hình cắt mất. Proved by: `gallery.spec.ts` ở cả hai chế độ.
12. Bộ chọn màu và cỡ dùng được bằng bàn phím và trình đọc màn hình. Món có một màu, một cỡ thì không hiện bộ chọn nào. Proved by: `gallery.spec.ts` với bốn món: một phiên bản, chỉ nhiều màu, chỉ nhiều cỡ, cả hai và có cặp không bán.
13. Giá hiện đúng năm kiểu: một giá, "Từ" giá thấp nhất, đang giảm, "Từ" kèm giảm, và tạm hết (giá thấp nhất của món, chữ phụ). Trình đọc màn hình phân biệt được giá cũ và giá mới. Proved by: `gallery.spec.ts` đọc cây accessibility.
14. Dashboard dùng cùng token với trang khách, control cao 40px, trong bảng 32px. Chạm bằng tay (`pointer: coarse`) thì mọi vùng bấm từ 44px. Proved by: `gallery.spec.ts` đo ở hai mức `data-density`; các e2e của dashboard còn xanh.
15. Không còn giao diện tối, nút đổi giao diện và cookie của nó. Proved by: e2e mở trang với `prefers-color-scheme: dark` và với cookie `theme=dark` cũ vẫn thấy nền trắng, ở trang thường và trang lỗi tĩnh; `git grep` không còn `themeQuery` và `readTheme`.

## Design

Từ dùng trong spec này. **Phiên bản** là một màu ở một cỡ của một món, có giá và tình trạng hàng riêng: có sẵn, đặt làm (từ bao nhiêu đến bao nhiêu ngày), tạm hết. Món có thể không có màu, luôn có ít nhất một cỡ. **Cặp không bán** là màu và cỡ không có phiên bản. Mô hình này nằm ở mục "Nghiệp vụ" của spec bản 1 trên nhánh `ban-1`; lúc viết, phần đó chưa commit nên chưa có ở nhánh này.

### Số đo quyết định cách làm

Đo trên bản production của kit ở `600a377`, tính bằng byte sau gzip.

| Việc                                                            | Trước   | Sau         |
| --------------------------------------------------------------- | ------- | ----------- |
| Trang chủ của kit, JavaScript và CSS                            | 206.900 |             |
| CSS: quét mọi app và mọi component, so với chỉ phần `web` dùng  | 34.481  | 11.317      |
| Bỏ ngôn ngữ thứ hai (kéo theo một polyfill 5,5 KB)              | 160.535 | 152.791     |
| Bỏ nút đổi giao diện và ngôn ngữ khỏi khung trang               | 163.477 | 155.416     |
| Hộp thoại, tấm trượt, ô tìm: tải khi khách bấm                  |         | −16.600     |
| **Trang danh mục thử: 24 món, lọc, sắp xếp, đầu và chân trang** |         | **178.876** |

Trong 178.876 byte có khoảng 60 KB là React, 20 KB là router. Còn 21 KB cho phần chưa dựng. Brotli thì cùng trang đó còn khoảng 154 KB.

Phát hiện ngoài dự tính: máy chủ của kit **không nén gì cả**. Tệp chính đi ra nguyên 461.697 byte. Bật `compressPublicAssets` của Nitro thì còn 132.141 byte.

### 1. Token

Một nơi duy nhất: `globals.css`. Hai tầng, không thêm tầng thứ ba.

- **Gốc** là bảng màu và các thang có sẵn của Tailwind. Không chép lại. `zinc-900`, `blue-700`, `--radius-2xl`.
- **Vai trò** là tên của shadcn cộng phần shop thêm. Component chỉ gọi vai trò.

| Nhóm                      | Token                                                                                                                                                                      | Ghi chú                                                                                                                                                                                         |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Màu shadcn                | `background` `foreground` `popover` `muted` `muted-foreground` `accent` `primary` `primary-foreground` `destructive` `border` `input` `ring` `card` `secondary`            | giá trị lấy từ `prototype/design/src/theme.css`; `card` = `background`, `secondary` = `muted`; mọi tên `…-foreground` chưa có giá trị riêng = `foreground`                                      |
| Màu của khay và thanh bên | `frame` `sidebar` `sidebar-accent` `sidebar-border` `sidebar-ring` `sidebar-primary` và chữ đi kèm                                                                         | `frame` = `muted`, `sidebar` = `background`, `sidebar-accent` = `accent`, `sidebar-border` = `border`, `sidebar-ring` = `ring`, `sidebar-primary` = `inverse`. Bỏ `chart-*`. Không còn tím chàm |
| Màu shop thêm             | `primary-hover` `primary-active` `inverse` `inverse-foreground` `inverse-muted` `inverse-hover` `inverse-border` `like` `mark` `photo` `success` `overlay` `outline-image` | giữ đúng tên trong DESIGN.md                                                                                                                                                                    |
| Tông của loại hàng        | `tone-sky` `tone-blush` `tone-butter` `tone-leaf`                                                                                                                          | một class đặt ba bậc `--tone`; rồi dùng `bg-tone`, `bg-tone-2`, `bg-tone-3`. Bốn class thay cho mười hai, và tông là dữ liệu của loại hàng                                                      |
| Chữ                       | `text-title` `text-heading` `text-display`; còn lại dùng thang Tailwind                                                                                                    | đổi cỡ theo màn hình ngay trong token, trang không viết `md:text-…`                                                                                                                             |
| Góc                       | `rounded-tile` `rounded-card` `rounded-panel` `rounded-control`                                                                                                            | `rounded-control` luôn bằng nửa `--control`, nên nút cao bao nhiêu cũng ra viên thuốc                                                                                                           |
| Khoảng cách               | `pad` `bleed` `inset` `inset-sm` `gap` `head` `top` `sec`                                                                                                                  | `--spacing` giữ 4px như prototype để phóng chữ 200% không làm phình lề                                                                                                                          |
| Hình                      | `shape-circle` `shape-clover` `shape-cookie4` … 10 hình                                                                                                                    | trang chỉ mang hình nó dùng; bỏ `square` vì prototype không dùng                                                                                                                                |
| Chuyển động               | `ease-bouncy` `ease-springy`; thời lượng dùng `duration-150/200/300`                                                                                                       | không đặt tên riêng cho thời lượng vì Tailwind đã có sẵn đúng số                                                                                                                                |
| Cao màn hình              | `short:` `low:`                                                                                                                                                            | thay cho hai mốc chiều cao của prototype                                                                                                                                                        |

**Giao diện tối.** Bỏ hẳn: token tối, nút đổi, cookie, truy vấn, bản tối của trang lỗi tĩnh (`packages/core/src/errors/error-page.ts`), và phần chuyển giao diện sang Keycloak (`apps/keycloak-theme/src/theme.ts`, `apps/web/src/routes/auth/start.ts`, `packages/auth/src/current-user.server.ts`). Các đoạn e2e chỉ thử giao diện tối thì xóa cùng. Riêng dòng `@custom-variant dark` phải giữ, nhưng chỉ bật bằng class `.dark`. Sau khi bỏ những chỗ trên thì không còn nơi nào gắn class đó. Bỏ luôn dòng đó thì `dark:` có sẵn trong component của shadcn sẽ tự bật theo máy khách, và trang thành nửa sáng nửa tối.

**Phông.** Allo thay Geist. Bản của prototype nặng 129.900 byte. Bỏ độ đậm trên 700 và ký tự không dùng thì còn 95.944 byte, chữ vẽ ra rộng bằng nhau từng pixel. Có thể xuống 41.528 byte nếu bỏ trục cỡ quang học, nhưng khi đó chữ lớn hoặc chữ nhỏ đổi dáng, nên không làm.

### 2. Lớp

```text
apps/web        apps/dashboard      ghép dữ liệu, chữ, đường dẫn
      \            /
     packages/core                  phần có router, form, chữ dùng chung
          |
     packages/ui                    vẽ; không biết chữ, giá, đường dẫn, database
```

- `packages/ui` nhận chữ và ảnh qua props. Nó không import gói nào của repo.
- `packages/db` tính giá bán và giá thấp nhất. Giao diện không tính giá.
- **Chưa mở `packages/shop`.** Hôm nay chỉ `web` ghép thẻ món. Dashboard xem trước món bằng chính các mảnh của `packages/ui`. Khi trình soạn bài viết ở chặng 7 cần cùng một thẻ món có dữ liệu, chuyển `product-card.tsx` và phần ghi giá sang `packages/shop`. Đó là nơi gọi thứ hai, đúng luật sẵn có của repo.
- Lint đang giữ chiều import của hai app, `core` và `auth`, nhưng **chưa có gì giữ `packages/ui`**. Thêm một luật ở `vite.config.ts`: tệp trong `packages/ui/src` không import `@workspace/*` ngoài chính nó.
- Thẻ HTML thô trong app đã có lint chặn (`markup/components-only`). Lời nhắc của nó trong `tooling/lint-markup.ts` đang chỉ tới component sẽ xóa (`Select`, `Accordion`, `NavigationMenu`, `AspectRatio`, `CodeBlock`), nên đổi theo: `<details>` thì dùng `Disclosure`, `<nav>` thì `SiteNav` hoặc `ShapeNav`, `<img>` thì `Photo` hoặc `Cutout`.

### 3. Một bộ mặt cho hai app

Cùng tệp token. Khác nhau đúng ba biến chiều cao, đặt bằng `data-density` trên `<body>`.

| Biến           | Trang khách (`comfortable`) | Dashboard (`compact`) | Dashboard khi chạm tay |
| -------------- | --------------------------- | --------------------- | ---------------------- |
| `--control-sm` | 44                          | 32                    | 44                     |
| `--control`    | 48                          | 40                    | 48                     |
| `--control-lg` | 56                          | 48                    | 56                     |

- Chữ không nhỏ đi theo độ dày. M3 cũng dặn như vậy.
- Khung xem trước món trong dashboard đặt lại `data-density="comfortable"`, nên người sửa thấy đúng cái khách thấy.
- Dùng `min-height`, không dùng `height`, để chữ to thì nút cao thêm. Chữ trong mọi nút được xuống dòng, nên cỡ `wrap` của kit không cần nữa và bị bỏ.
- Không đổi `--spacing` để làm dày. Đổi nó thì `p-4` ở hai app thành hai cỡ khác nhau. shadcn cũng tránh cách này khi làm Rhea.

### 4. Preset shadcn: giữ `base-nova`, không cài lại Rhea

Chủ dự án cho phép cài lại, lấy Rhea làm ví dụ. Đã thử cài thật ở thư mục nháp.

Rhea là bản gọn hơn của Luma: cùng Base UI, cùng tên component, cùng tên token. Nó chỉ đổi chuỗi class: góc tròn hơn, có bóng, ô nhập nền xám không viền, nút cao 32px.

| So với DESIGN.md               | `base-nova` đang có   | Rhea                  | Luma              | Maia                        |
| ------------------------------ | --------------------- | --------------------- | ----------------- | --------------------------- |
| Nút cao 48px, chữ 16px đậm 600 | sai (32px)            | sai (32px)            | sai (36px)        | sai (36px)                  |
| Nút dáng viên thuốc            | sai                   | **đúng**              | **đúng**          | **đúng**                    |
| Nhấn thì góc thu lại           | sai                   | sai                   | sai               | sai                         |
| Focus 2px cách 2px, màu mực    | **đúng** (kit đã sửa) | sai                   | sai               | sai                         |
| Ô nhập cao 56px, góc 12px      | sai                   | sai                   | sai               | sai                         |
| Ô nhập nền trắng, viền đủ đậm  | **đúng**              | sai (xám, không viền) | sai               | gần đúng (có viền, nền xám) |
| Thẻ, hộp thoại không bóng      | **đúng**              | sai                   | sai               | **đúng**                    |
| Góc thẻ và hộp thoại           | sai                   | gần đúng              | gần đúng          | gần đúng                    |
| **Trên 8 dòng**                | **3 đúng**            | **1 đúng, 1 gần**     | **1 đúng, 1 gần** | **2 đúng, 2 gần**           |

Nếu bắt buộc phải cài lại thì Maia gần hơn Rhea. Bốn preset còn lại xa hơn: Lyra và Sera góc vuông, Mira nhỏ hơn nữa, Vega góc 6px.

Cài lại thì mất gì:

- Kit đã sửa 49 trong 63 component lấy từ shadcn. Cài lại xóa hết phần sửa đó.
- Kiểu dữ liệu vỡ 56 chỗ: dashboard 32, Keycloak 13, web 6, core 4, ui 1. Mất `ButtonLink`, `TableMissing`, `DropdownMenuLinkItem`, năm phần của thanh bên. Hai test đỏ.
- Lệnh `shadcn apply` từ chối chạy trong repo này. Chỉ `add --overwrite` chạy được.

**Chọn: giữ tệp đang có và sửa từng component theo token.** Dù chọn preset nào cũng phải viết lại chiều cao, độ đậm, cách nhấn và ô nhập. Phần Rhea và Maia làm đúng là góc tròn, mà góc đó chỉ là một token. `components.json` giữ `base-nova` để sau này `shadcn add --diff` còn so được.

### 5. Prototype lo gì, M3 lo gì

| Phần                                | Lấy từ prototype              | Lấy từ M3                                                      | Chỗ chọi nhau và bên thắng                                                                                                                  |
| ----------------------------------- | ----------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Màu                                 | toàn bộ                       | không                                                          | —                                                                                                                                           |
| Trạng thái rê, nhấn, focus          | màu và vòng focus             | luật: mỗi lúc một lớp phủ, rê 8%, nhấn 10%                     | không chọi: `accent` của prototype gần đúng bằng `muted` phủ 8% mực (228 và 226). Nút xanh đậm lên khi rê, M3 thì sáng lên: prototype thắng |
| Hình và góc                         | 10 hình, góc theo vai trò     | luật nhấn thì thu góc, chọn thì đổi hình và giữ                | góc prototype thắng                                                                                                                         |
| Mức nhấn mạnh của nút               | xanh, mực, viền, chữ          | luật mỗi màn một nút nổi nhất                                  | —                                                                                                                                           |
| Chuyển động                         | thời lượng và đường cong      | tách hai loại: màu và độ mờ không nảy; hình và vị trí được nảy | độ nảy prototype thắng (5% và 16%, M3 khoảng 9,5%)                                                                                          |
| Vùng bấm                            | 44px nhỏ nhất, nút 48px       | 48px                                                           | prototype thắng ở trang khách; khoảng cách quanh nút bù phần thiếu                                                                          |
| Độ dày dashboard                    | không có                      | màn nhiều dữ liệu thì dày hơn; hộp thoại và menu thì không     | M3 dặn không tự xuống dưới 48px. Ta vẫn dùng 40px, vì đây là màn làm việc bằng chuột, và chạm tay thì tự về 48px                            |
| Bố cục theo màn hình                | mốc Tailwind, lưới 4 và 2 cột | dưới 840 một khung, từ 840 hai khung, từ 1600 có thể ba        | giữ mốc Tailwind; hai khung bắt đầu từ `xl`                                                                                                 |
| Bóng                                | gần như không                 | không lấy                                                      | prototype thắng                                                                                                                             |
| Cấu trúc, trạng thái, accessibility | không lấy                     | cấu trúc phần của component                                    | Base UI lo focus, phím và ARIA                                                                                                              |

**Trang M3 cho desktop áp vào dashboard:**

- Dùng chỗ trống để hiện thêm thông tin, không phóng to từng thứ. Bảng món là màn chính, dày.
- Form không kéo giãn hết màn. Ô nhập và nút giữ bề rộng tự nhiên, nội dung có bề rộng tối đa.
- Từ `xl`: form món bên trái, xem trước bên phải, không có lớp phủ. Nhỏ hơn thì xem trước xuống dưới.
- Việc quyết định thì mở hộp thoại, không mở tấm dưới đáy. Tấm dưới đáy chỉ có ở điện thoại.
- Việc phụ có thể hiện khi rê, nhưng luôn có thêm nút ba chấm hoặc hiện khi focus.
- Kéo thả để xếp ảnh luôn có nút lên, xuống đi kèm.
- Chuột phải và phím tắt riêng: chưa làm, chưa ai cần.

**Áp vào trang khách trên màn rộng:** prototype đã đúng phần lớn. Nội dung không rộng quá mốc `2xl`, chữ không quá 65 ký tự (M3 nói 40 đến 60, giữ prototype). Bộ lọc là hàng ngang ở máy tính, tấm dưới đáy ở điện thoại. Dải ảnh có nút trước và sau khi dùng chuột.

### 6. Luật Tailwind của repo

| Luật                                                                                                       | Máy nào giữ                                                                                                                                                        |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Trong app, `className` chỉ xếp chỗ: `flex`, `grid`, `gap-gap`, `mt-sec`                                    | có sẵn: `outtrue/layout-only-classname`, `markup/layout-only`                                                                                                      |
| Vẻ khác là một biến thể trong `packages/ui`, bằng `cva`                                                    | có sẵn: `outtrue/no-boolean-variants`, `closed-variants`, `no-dead-variants`                                                                                       |
| Chỉ gọi vai trò, không gọi `blue-700`                                                                      | có sẵn: `outtrue/semantic-tokens-only`                                                                                                                             |
| Không viết số trong ngoặc vuông                                                                            | có sẵn ở app: `outtrue/no-raw-values`. Trong `packages/ui` đang tắt: bật lại, trừ danh sách tệp cũ chỉ được ngắn đi. Hôm nay 17 tệp vi phạm, trong đó 6 tệp sẽ xóa |
| Class phải có thật và không chọi nhau                                                                      | **thêm**: `eslint-plugin-better-tailwindcss`, hai luật. Đã chạy thử trong linter của repo; nó tìm ra sáu class chết trong `navigation-menu` của kit                |
| CSS viết tay chỉ ở `globals.css`, chỉ là `@theme`, `@utility`, `@custom-variant` và vài dòng `@layer base` | **thêm**: một test đếm tệp `.css` trong `apps/` và `packages/`, chỉ cho `globals.css` và `styles.css` của mỗi app (Keycloak tới khi gỡ)                            |
| Không chép `prototype/design/src/*.css`                                                                    | cùng test trên                                                                                                                                                     |
| `cn` chỉ lấy từ `@workspace/ui/lib/utils`                                                                  | **thêm**: `no-restricted-imports` cho cả app và `packages/ui`, trừ chính tệp `utils.ts`                                                                            |

**`cn` và token riêng.** Hàm `cn` mặc định coi `text-title` là màu, nên `cn("text-title text-primary")` lặng lẽ bỏ mất cỡ chữ. Lệnh `cn build --full` đọc `globals.css` và sinh `packages/ui/src/lib/cn-tables.ts`. Tệp này được commit. Nó chỉ đổi khi token đổi. Nặng thêm 0,1 KB. Bản tự rút gọn theo class đang dùng nhẹ hơn 1,6 KB nhưng phải chạy trước mỗi lần dựng và đổi liên tục, nên không chọn.

**CSS riêng từng app.** Mỗi app có `src/styles.css`: nạp `globals.css`, quét mã của mình và `packages/ui`. `web` có thêm vài dòng `@source not` cho component chỉ dashboard dùng. Quên một dòng thì trang chỉ nặng hơn, không hỏng.

### 7. React và cách ghép component

Theo `vercel-composition-patterns` và `vercel-react-best-practices`.

- **Phần ghép, không phải cờ.** Component lớn chia thành phần có tên. Không có `showPrice`, `isWide`, `hasBadge`.
- **Giá trị và hàm báo đổi đi qua props.** Trang giữ trạng thái trên đường dẫn, hộp xem nhanh giữ bằng `useState`. Cùng một component, hai nơi giữ.
- **Context chỉ nằm trong một component ghép**, như `ChoiceGroup` đưa `name` cho `Choice`. Không có provider toàn trang cho món.
- **`children` thay cho `renderX`.** Cần đổi thẻ gốc, như tên món thành `<Link>`, thì dùng `render` của Base UI như kit đang làm.
- React Compiler lo ghi nhớ. Không viết `memo`, `useMemo`, `useCallback` bằng tay.
- Hộp thoại, tấm trượt, tìm kiếm dùng `lazy`, và bắt đầu tải khi con trỏ hoặc focus chạm nút.
- Luật cho Next.js, RSC và SWR không áp dụng. Danh sách đầy đủ ở [research.md](research.md#luật-vercel-áp-dụng-và-không-áp-dụng).

### 8. Bảng component

Cột "Từ đâu": **sửa** là tệp của kit đổi vẻ; **mới** là thêm vào `packages/ui`; **app** là ghép trong một app; **bỏ** là không có ở bản 1.

| Trong prototype                                              | Từ đâu                                              | Phần ghép và biến thể                                                                                                                  | Trạng thái ở đâu, cờ nào mất                                |
| ------------------------------------------------------------ | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Nút mua, đen, viền, liên kết                                 | sửa `button`                                        | `variant`: `default` (xanh), `inverse`, `outline`, `ghost`, `link`; `size`: `sm` `default` `lg` `icon`. Nhấn thì góc về `lg` hoặc `xl` | `.big` thành `size="lg"`                                    |
| Nút đang chờ                                                 | sửa `button`                                        | ghép `<Spinner data-icon="inline-start" />`, `aria-disabled`, giữ bề rộng                                                              | mutation giữ; `busy()` mất                                  |
| Hàng nút                                                     | sửa `button-group`                                  | thêm biến thể `spaced`, `footer` (một phần và hai phần)                                                                                | —                                                           |
| Nút thêm vào giỏ, số lượng, tổng tiền, giỏ                   | bỏ                                                  |                                                                                                                                        |                                                             |
| Nút icon có số                                               | mới `count-badge`                                   | đặt trong `Button size="icon"`                                                                                                         | —                                                           |
| Lưu món                                                      | app web, bằng `toggle`                              | `variant="like"`: tim đầy và màu khi chọn                                                                                              | trình duyệt của khách, đọc bằng `useSyncExternalStore`      |
| Chip                                                         | sửa `toggle`, `toggle-group`                        | `variant="chip"`; chọn thì nền mực                                                                                                     | đường dẫn                                                   |
| Chip bỏ lọc                                                  | mới, trong `filter-bar`                             | `FilterToken`, là nút                                                                                                                  | đường dẫn                                                   |
| Ô điền, ghi chú                                              | sửa `field` `input` `textarea` `native-select`      | lỗi thay vào đúng dòng gợi ý                                                                                                           | TanStack Form                                               |
| Ô chọn một có giải thích, chọn màu, chọn cỡ                  | mới `choice`                                        | `ChoiceGroup` `Choice` `ChoiceSwatch` `ChoicePhoto` `ChoiceText` `ChoiceNote`; `layout`: `row`, `grid`                                 | props `value`; `<input type="radio">` thật, 0 KB JavaScript |
| Ngày giao, dấu bước, lỗi gửi đơn, tóm tắt đơn                | bỏ                                                  |                                                                                                                                        |                                                             |
| Nút và hộp tìm kiếm                                          | app web, bằng `dialog`                              | `placement="top"`                                                                                                                      | đường dẫn; tải khi bấm                                      |
| Sắp xếp                                                      | sửa `native-select`                                 | —                                                                                                                                      | đường dẫn                                                   |
| Đầu trang                                                    | mới `site-header`                                   | `SiteHeader` `SiteNav` `SiteNavLink` `SiteHeaderActions`                                                                               | không có                                                    |
| Bảng Sản phẩm                                                | mới `nav-panel`                                     | `NavPanel` `NavPanelTrigger`                                                                                                           | `popover` của trình duyệt, 0 KB, chạy cả khi tắt JavaScript |
| Menu điện thoại                                              | sửa `sheet`                                         | `side="left"`                                                                                                                          | tải khi bấm                                                 |
| Dải thông báo, bỏ qua tới nội dung, quay lại                 | mới `notice`, `skip-link`; quay lại là `ButtonLink` | —                                                                                                                                      | —                                                           |
| Chân trang                                                   | mới `site-footer`                                   | `SiteFooter` `SiteFooterGroup` `SiteFooterEnd`                                                                                         | —                                                           |
| Hình cắt                                                     | mới `shape`                                         | `shape`, `active` (hình khi rê hoặc chọn); tông đặt ở cha                                                                              | cha báo bằng `data-active` hoặc rê                          |
| Hàng loại, chọn phòng ở trang phòng, mục lục hỗ trợ          | mới `shape-nav`                                     | `ShapeNav` `ShapeNavLink` `ShapeNavFigure` `ShapeNavLabel`; trong hình là ảnh món, ảnh phòng hoặc chữ                                  | mục đang mở là `aria-current`                               |
| Tên phòng ở trang chủ                                        | sửa `toggle-group`                                  | —                                                                                                                                      | `useState`, đổi tại chỗ                                     |
| Hỏi đáp                                                      | mới `disclosure`                                    | `Disclosure` `DisclosureTitle` `DisclosureContent`                                                                                     | `<details>`, 0 KB; mở được khi tắt JavaScript               |
| Lưới món                                                     | mới `product-grid`                                  | `ProductGrid`; ô rộng bằng `span="wide"`                                                                                               | CSS grid `dense` thay hàm `pack()`                          |
| Thẻ món                                                      | mới `product-tile`                                  | xem mẫu dưới                                                                                                                           | không giữ trạng thái                                        |
| Ảnh món tách nền                                             | mới `cutout`                                        | `Cutout`: khung món, cỡ ảnh                                                                                                            | hàm hình học thuần, có test                                 |
| Ảnh phòng, ảnh cận                                           | mới `photo`                                         | `Photo`: điểm lấy nét, `srcSet`                                                                                                        | ảnh hỏng thì hiện nền chờ                                   |
| Giá                                                          | mới `price`                                         | `Price` `PriceFrom` `PriceNow` `PriceWas`                                                                                              | chữ và số do app đưa vào                                    |
| Nhãn giảm                                                    | mới `sale-badge`                                    | hình cookie12                                                                                                                          | —                                                           |
| Tình trạng hàng                                              | mới `stock-label`                                   | `state`: `in-stock` `made-to-order` `sold-out`; mỗi loại một icon                                                                      | không dùng xanh lá: màu đó chỉ cho "Đang mở cửa"            |
| Chấm màu có sẵn                                              | mới `colour-dots`                                   | `ColourDots` `ColourDot`                                                                                                               | một màu thì app không vẽ                                    |
| Chất liệu, tên món                                           | trong `product-tile`                                | `ProductTileMeta` `ProductTileTitle`                                                                                                   | —                                                           |
| Khối giảm giá, ảnh mở đầu, mua theo phòng, trước khi bạn đặt | app web                                             | ghép từ `Section`, `Shape`, `Photo`, `ProductTile`                                                                                     | —                                                           |
| Dải kéo ảnh phòng, ảnh trôi 35%                              | app web, chặng 3                                    | CSS cuộn có điểm dừng                                                                                                                  | phần trôi chỉ làm khi trình duyệt hỗ trợ bằng CSS           |
| Dải ảnh sản phẩm                                             | mới `product-gallery`                               | xem mẫu dưới                                                                                                                           | vị trí cuộn                                                 |
| Hàng món                                                     | sửa `item`                                          | `ItemMedia` chứa `Cutout`                                                                                                              | —                                                           |
| Thanh tiến độ sóng                                           | bỏ                                                  | chỉ dùng cho mức miễn phí giao trong giỏ. Tải ảnh dùng `progress` của kit                                                              |                                                             |
| Dấu chờ                                                      | sửa `spinner`                                       | `variant="shapes"`: năm hình, hiện sau 400 ms bằng CSS                                                                                 | —                                                           |
| Trống                                                        | sửa `empty`                                         | `EmptyMedia` có hình                                                                                                                   | —                                                           |
| Thông báo                                                    | sửa `toast`                                         | một vẻ nền mực                                                                                                                         | tải ở lần báo đầu tiên                                      |
| Nói cho trình đọc màn hình                                   | giữ `visually-hidden`                               | `role="status"`                                                                                                                        | —                                                           |
| Thanh mua dính, thanh lọc nổi                                | mới `dock`                                          | `Dock`                                                                                                                                 | CSS, không nghe cuộn                                        |
| Tấm trượt, bộ lọc điện thoại                                 | sửa `sheet`                                         | `side="bottom"` bo hai góc trên                                                                                                        | tải khi bấm                                                 |
| Xem nhanh                                                    | app web, bằng `dialog`                              | xem mẫu dưới                                                                                                                           | `useState` ở lưới; tải khi bấm                              |
| Khung trang, tiêu đề, khối                                   | sửa `page`; mới `section`                           | `Section` `SectionTitle` `SectionActions`, `surface`: `plain` `muted` `tone`                                                           | —                                                           |

Dashboard giữ của kit và chỉ đổi token: `alert` `avatar` `badge` `card` `dropdown-menu` `frame` `form` `label` `pagination` `separator` `sidebar` `skeleton` `state` `table` `tooltip` `failure-alert` `csp`. Để dành cho chặng 4 đến 7: `checkbox` `switch` `combobox` `alert-dialog` `progress`.

**Xóa 31 component** mà chưa app nào gọi và bảng trên không cần: nhóm chat, `chart`, `carousel`, `code-block`, `calendar`, `select`, `tabs`, `drawer`, `navigation-menu`, `popover`… Kéo theo tám thư viện. Cần lại thì lấy từ git hoặc `shadcn add`.

### 9. Màu, cỡ, giá

- **Có lựa chọn mới hiện lựa chọn.** Một màu, một cỡ: không hiện gì, chỉ ghi tên màu và kích thước trong thông tin món.
- **Màu trước, cỡ sau.** Mọi màu luôn chọn được. Chọn màu không bán ở cỡ đang chọn thì chuyển sang cỡ đầu tiên có bán, và báo bằng một dòng chữ. Cỡ không bán ở màu đang chọn thì mờ, có gạch chéo và chữ "Không có ở màu này". Nếu khóa cả hai chiều thì khách có thể kẹt, không tới được cặp có bán.
- Phiên bản tạm hết vẫn chọn được, để khách hỏi. Chỉ cặp không bán mới khóa.
- **Thẻ món** ghi "Từ" khi giá khác nhau. Giá đã giảm và giá cũ cùng thuộc một phiên bản. Nhãn phần trăm là một số, vì đợt giảm áp cho mọi phiên bản. Chỉ khi mọi phiên bản tạm hết mới ghi "Tạm hết" trên ảnh, ảnh nhạt đi, và giá là giá thấp nhất của món bằng chữ phụ: khách vẫn cần biết tầm giá để hỏi.
- **Lọc theo màu** thì thẻ hiện ảnh của màu đó, như prototype.
- **Bảng giá trong dashboard** (chặng 4) ghép từ `Table`, `Input`, `NativeSelect`: hàng là màu, cột là cỡ. Mặc định chỉ có một ô giá và nút "Thêm cỡ hoặc màu". Ô không bán có nút "Bán cặp này". Không cần component mới.

### 10. Năm mẫu gọi khó nhất

Chữ đi qua `m.…()` vì lint cấm chữ thẳng trong JSX.

**Thẻ món**

```tsx
<ProductTile span={product.wide ? "wide" : "normal"}>
  <ProductTileMedia>
    <Cutout {...cutoutOf(photo)} />
    {price.percentOff && <SaleBadge>{m.percent_off(price)}</SaleBadge>}
    {colours.length > 1 && <ProductColours colours={colours} />}
    <ProductTileQuickView
      aria-label={m.quick_view(product)}
      {...quickView(product)}
    />
  </ProductTileMedia>
  <SaveButton product={product} />
  <ProductTileTitle render={<Link to="/san-pham/$slug" params={product} />}>
    {product.name}
  </ProductTileTitle>
  <ProductTileMeta>{product.material}</ProductTileMeta>
  <ProductPrice price={price} />
</ProductTile>
```

Bấm ảnh thì xem nhanh, bấm tên thì sang trang món, như prototype. Tắt JavaScript thì tên vẫn là liên kết thật.

**Ảnh món và chọn màu, cỡ**

```tsx
const { colour, size, variant, photos } = pickVariant(product, choice)

<ProductGallery key={colour?.id}>
  <ProductGalleryStage>
    {photos.map((photo) => (
      <ProductGallerySlide key={photo.id}><Photo {...photoOf(photo)} /></ProductGallerySlide>
    ))}
  </ProductGalleryStage>
  <ProductGalleryThumbs label={m.photos()} />
</ProductGallery>

{colours.length > 1 && (
  <ChoiceGroup legend={m.colour()} name="mau" value={colour.id} onValueChange={chooseColour}>
    {colours.map((item) => (
      <Choice key={item.id} value={item.id}>
        <ChoicePhoto><Cutout {...cutoutOf(item.photo)} /></ChoicePhoto>
        <ChoiceText>{item.name}</ChoiceText>
      </Choice>
    ))}
  </ChoiceGroup>
)}
```

`pickVariant` là một hàm thuần, dùng chung cho trang món và xem nhanh. Trang món đưa vào giá trị từ đường dẫn, xem nhanh đưa vào `useState`.

**Hàng loại hàng**

```tsx
<ShapeNav aria-label={m.categories()}>
  {categories.map((item) => (
    <ShapeNavLink
      key={item.slug}
      tone={item.tone}
      render={<Link to="/danh-muc/$slug" params={item} />}
    >
      <ShapeNavFigure shape={item.shape} active={item.shapeActive}>
        <Cutout {...cutoutOf(item.photo)} />
      </ShapeNavFigure>
      <ShapeNavLabel>{item.name}</ShapeNavLabel>
    </ShapeNavLink>
  ))}
</ShapeNav>
```

**Thanh lọc**

```tsx
<FilterBar>
  <FilterGroup label={m.colour()}>
    <ToggleGroup value={[search.mau]} onValueChange={chooseHue}>
      {hues.map((hue) => (
        <ToggleGroupItem
          key={hue.id}
          value={hue.id}
          variant="swatch"
          disabled={hue.count === 0}
        >
          <Swatch colour={hue.hex} />
          <VisuallyHidden>{hue.name}</VisuallyHidden>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  </FilterGroup>
  <FilterActive>
    {active.map((item) => (
      <FilterToken
        key={item.key}
        render={<Link to="." search={item.without} />}
      >
        {item.label}
      </FilterToken>
    ))}
  </FilterActive>
</FilterBar>
```

Máy tính để `FilterBar` trong trang. Điện thoại đặt cùng `FilterGroup` vào `Sheet side="bottom"`. Không có hai bộ lọc.

**Xem nhanh**

```tsx
<Dialog open onOpenChange={onClose}>
  <DialogContent size="lg" closeLabel={m.close()}>
    <DialogHeader>
      <DialogTitle>{product.name}</DialogTitle>
    </DialogHeader>
    <DialogBody>
      <ProductView
        product={product}
        choice={choice}
        onChoiceChange={setChoice}
      />
    </DialogBody>
    <DialogFooter>
      <ButtonLink
        variant="outline"
        render={<Link to="/san-pham/$slug" params={product} />}
      >
        {m.details()}
      </ButtonLink>
      <AskOnZalo product={product} choice={choice} />
    </DialogFooter>
  </DialogContent>
</Dialog>
```

`DialogBody` là phần cuộn duy nhất, nên tên món và nút đóng luôn đứng yên. `closeLabel` thay chữ "Close" viết cứng trong kit.

### 11. Hình và chuyển động

- Hình là `clip-path: polygon()` 120 điểm. Mọi hình cùng số điểm nên trình duyệt tự biến hình bằng CSS. Đã chạy trên Chromium 161, WebKit 27.2, Firefox 162.
- Chỉ lớp nền trang trí bị cắt, và nó mang `aria-hidden`. Phần bấm được là phần tử cha, nên vòng focus còn nguyên.
- Hàm `shape()` mới của CSS gọn hơn, nhưng chưa rõ biến hình ra sao giữa các trình duyệt. Chưa dùng.
- `corner-shape: squircle` là phần thêm. Firefox chưa có thì thấy góc tròn thường.
- Kit đã có luật chung cho máy tắt chuyển động: chỉ còn màu và độ mờ chuyển dần. Hình và vị trí đổi ngay.
- Hiệu ứng rê chỉ chạy khi có chuột: Tailwind v4 đã làm sẵn cho `hover:`.
- Không dùng view transitions. Prototype đã quay thử và thấy đầu trang nháy trắng.

### 12. Máy giữ design system

Có: các lint ở mục 6, test token, test tương phản, trang mẫu đo bằng Playwright, đo cân nặng trang.

**Trang mẫu: có.** Nó là nơi so với `prototype/design/mau.html`, nơi agent xem component trước khi dùng, và nơi đo mọi trạng thái mà trang thật khó tạo ra. Viết bằng Vite thuần, không thêm Storybook.

**Ảnh chụp để so từng pixel: không.** Phông vẽ khác nhau giữa Windows và máy CI Linux. Ảnh đỏ vì lý do vặt thì agent sẽ bấm cập nhật mà không nhìn. Thay vào đó là số đo trong test, và ảnh đặt cạnh prototype cho người xem khi đóng mỗi phần.

### 13. Việc nên sửa ở tanstart-kit

Ghi lại làm bằng chứng. Chặng này không sửa repo đó.

| Lỗi ở kit                                                    | Bằng chứng                                                 |
| ------------------------------------------------------------ | ---------------------------------------------------------- |
| CSS quét mọi app và mọi component                            | 34,5 KB thay vì 11,3 KB                                    |
| Máy chủ không nén tệp tĩnh                                   | 461.697 byte so với 132.141                                |
| `cn` bỏ mất token cỡ chữ của người dùng kit                  | `cn("text-title text-primary")`                            |
| Không lint class có thật                                     | sáu class chết trong `navigation-menu.tsx`, dòng 89 và 118 |
| Chiều cao control viết cứng ở từng component                 | muốn đổi mật độ phải sửa hàng chục chỗ                     |
| Chữ "Close" viết cứng trong `dialog` và `sheet`              | sai với chính luật "không có chữ trong `packages/ui`"      |
| Test token chỉ đọc được `oklch()` viết tay và bắt có bản tối | token trỏ `var(--color-zinc-900)` thì test không đọc được  |
| Một ngôn ngữ vẫn tải polyfill của nhiều ngôn ngữ             | 5,5 KB                                                     |

Riêng của shop, không đưa lên kit: tông màu, hình, thẻ món, giá, phông Allo, chiều cao 48px.

## Approaches considered

- **Sửa component của kit theo token (chọn)** so với **cài lại preset Rhea** và **viết `packages/ui` từ đầu.** Rhea đúng ít chỗ hơn bản đang có và xóa phần kit đã sửa. Viết từ đầu thì mất phần focus, phím và ARIA mà kit đã thử.
- **Chép CSS của prototype** cho giống nhanh nhất, nhưng thành hai hệ thống class song song. Loại.
- **Mở `packages/shop` ngay** cho thẻ món. Hôm nay chỉ có một nơi gọi. Loại, có điểm hẹn ở chặng 7.
- **Mỗi app một bộ token.** Dễ lệch dần. Loại.
- **Bỏ trục cỡ quang học của phông** tiết kiệm thêm 54 KB nhưng đổi dáng chữ. Loại vì vẻ ngoài đã chốt.
- **Component của Base UI cho chọn màu, hỏi đáp và bảng Sản phẩm** so với thẻ có sẵn của trình duyệt (chọn). Radio thật, `<details>`, `popover` cùng nhau tiết kiệm khoảng 30 KB và chạy khi tắt JavaScript.
- **Storybook** cho trang mẫu: thêm nhiều gói và một cách viết nữa. Loại.

## Safe because

- Trang danh mục thử, đủ phần nặng nhất, tải 178.876 byte sau gzip trên bản production. Đã chạy qua máy chủ thật và đọc danh sách tệp trong HTML.
- Token, `cn build`, tông, hình, `rounded-control` theo chiều cao, `short:` đều đã biên dịch thử bằng Tailwind 4.3.5 của repo.
- Biến hình và `popover` đã chạy trên cả ba trình duyệt.
- Không đụng đăng nhập, tiền hay dữ liệu khách. Cookie giao diện bị bỏ, không thêm cookie nào.
- `unproven, accepted` cho tới phần 2 của plan, vì cần phông đã cắt mới đo được: tải trước phông Allo có làm chữ hiện sớm hơn không. Kit đo thấy tải trước làm chậm 0,25 giây với Geist; prototype thì đang tải trước. Đo lại bằng Playwright với mạng 4G ở phần 2 của plan, rồi giữ cách nhanh hơn.
- Trang chủ trong chặng này còn tiếng Anh: tối đa 185.761 byte (JavaScript hôm nay cộng CSS mới), dưới mức 200 KB. Trang đăng nhập khoảng 200 KB cho tới khi bỏ tiếng Anh ở chặng 3, nên chỉ ghi số.
- `unproven, accepted`, vì đầu trang, chân trang và tìm kiếm thật chưa có: 21 KB còn lại đủ cho đầu trang, chân trang và tìm kiếm thật. Mục 6 đo lại ở mỗi phần và ở chặng 3.
- `unproven, accepted`: số đo cho trang khách dùng dữ liệu giả. Trang thật chỉ có ở chặng 3.

## Areas of concern

Chỗ các nguồn chọi nhau, và bên thắng:

| Chọi nhau                                                                                                                                              | Bên thắng                                                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| [Trang "The look of this product"](../../product/design-system.md) của kit: tím chàm, viền mảnh, cỡ của `base-nova` giữ nguyên, mỗi màn vừa 1280 × 720 | prototype cho trang khách. Phần 7 của plan viết lại trang đó. Giữ cho dashboard: khay `Frame`, thanh bên chuẩn, con trỏ tay |
| Prototype để thẻ HTML ở mọi nơi; lint cấm trong app                                                                                                    | lint. Thẻ vào `packages/ui`                                                                                                 |
| Prototype nhấn thì góc thu lại; kit nhấn thì nút lún 1px                                                                                               | prototype                                                                                                                   |
| Prototype giữ nút đang gửi bấm được bằng `busy()`; kit dùng `disabled`                                                                                 | nút giữ focus nhưng không nhận bấm, qua `focusableWhenDisabled` của Base UI                                                 |
| Lint cấm effect; prototype nghe cuộn và cỡ màn hình                                                                                                    | lint. Dùng CSS dính, CSS cuộn có điểm dừng, truy vấn khung                                                                  |
| Prototype có nút mua; bản 1 hỏi qua Zalo                                                                                                               | spec bản 1. Nút xanh là "Hỏi qua Zalo"                                                                                      |

Chỗ chưa chắc:

- Trang báo lỗi tĩnh (`packages/core/src/errors/error-page.ts`) chép tay màu của token vì không nạp được CSS. Phần 2 của plan đổi theo; test sẵn có báo khi quên.
- HTML của trang danh mục thử nặng 105 KB, sau nén còn 6,9 KB, nhưng Nitro chỉ nén tệp tĩnh. Nén HTML thuộc về spec vận hành (proxy hoặc Cloudflare). Mức 200 KB không tính HTML.
- Chặng 2 gỡ Keycloak, chặng này đổi `button` và `input` mà giao diện Keycloak đang dùng. Tới lúc gỡ, nó chỉ cần dựng được và e2e của nó còn xanh, không cần đẹp.
- Tiếng Anh gỡ ở chặng 3. Trong lúc còn, trang nặng thêm khoảng 8 KB.
- Lưới `dense` có thể đưa một ô hẹp lên lấp chỗ trống, nên thứ tự mắt thấy lệch với thứ tự phím Tab tối đa vài ô. Prototype tránh bằng cách xếp lại danh sách theo cỡ màn hình, nhưng máy chủ không biết cỡ màn hình. Chọn `dense`; phần 4 của plan xem bằng bàn phím.
- Màu và cỡ khôi phục từ lịch sử có id mới. Đường dẫn có id cũ phải về phiên bản mặc định, không báo lỗi. Việc của chặng 3.

## Fresh read

Understood as: dựng lại `packages/ui` cho giống `prototype/` bằng token trong `globals.css`; hai app chung token, chỉ khác chiều cao control; giữ tệp `base-nova`, xóa 31 component, thêm component của shop, bỏ giao diện tối; thêm lint class, trang mẫu đo bằng Playwright, nén tệp và mức 200 KB.

Points: 11, used: 11.

Different from what the owner asked: giữ bản shadcn đang có thay vì cài lại với Rhea, vì cài thử thấy mất nhiều hơn được; vùng bấm và độ nảy theo prototype, không theo M3; dashboard dùng nút 40px, thấp hơn mức 48px mặc định của M3.

Added, không ai yêu cầu: bật nén ở máy chủ, xóa 31 component thừa, bỏ việc chuyển giao diện sáng tối sang Keycloak.

## Open questions carried forward

- Khi khách lọc theo màu, giá trên thẻ là giá thấp nhất của cả món hay của màu đang lọc? Đã chốt: của màu đang lọc, ghi ở mục 3 của spec bản 1.
- Phím tắt và chuột phải trong dashboard: chờ nhân viên dùng thật rồi quyết.
