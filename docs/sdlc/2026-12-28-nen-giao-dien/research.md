# Research: Nền giao diện của Khánh Linh

Đi kèm [spec.md](spec.md). Đo ngày 28/12/2026 ở thư mục nháp ngoài repo, trên mã kit tại `600a377`. Đơn vị là byte. gzip mức 9.

## Trang chủ của kit

`VITE_APP_TITLE=KL pnpm build` trong `apps/web`.

| Tệp                  | Gốc     | gzip    | brotli  |
| -------------------- | ------- | ------- | ------- |
| `index` (chung)      | 493.316 | 160.535 | 138.482 |
| `form-error`         | 30.142  | 10.819  | 9.771   |
| `routes` (trang chủ) | 1.732   | 1.048   | 913     |
| `login`              | 84.662  | 22.827  | 20.146  |
| `globals.css`        | 240.345 | 34.481  | 26.484  |

Lần tải đầu của trang chủ: 206.883 gzip. Spec bản 1 ghi 191 KB.

Tệp `index` gồm gì (KB gzip, chia theo sourcemap): react-dom 59,6; router-core 19,2; seroval 9,9; cn 9,8; query-core 8,7; zod 5,9; react-router 5,6; urlpattern-polyfill 5,5; paraglide 3,7; start-client-core 3,6; react 2,8; Base UI 3,1; phần còn lại dưới 2 mỗi thứ.

## Bớt từng phần

| Bản dựng                                            | `index` | `form-error` | CSS    |
| --------------------------------------------------- | ------- | ------------ | ------ |
| gốc                                                 | 160.535 | 10.819       | 34.481 |
| một ngôn ngữ                                        | 152.791 | 10.686       | 34.602 |
| thêm: bỏ nút giao diện và ngôn ngữ, bỏ `themeQuery` | 149.784 | 5.632        | 34.602 |

## Trang danh mục thử

24 thẻ món có ảnh cắt khung và hình, nút lưu, xem nhanh, lọc, sắp xếp, đầu và chân trang, ô tìm, tấm lọc. Dữ liệu qua server function. Chạy bằng máy chủ đã dựng; danh sách tệp đọc từ HTML.

| Tệp trong lần tải đầu        | gzip        |
| ---------------------------- | ----------- |
| `index`                      | 151.243     |
| `noi-that`                   | 10.678      |
| `useBaseQuery`               | 2.864       |
| `useBaseUiId`                | 733         |
| CSS chỉ quét phần `web` dùng | 13.359      |
| **Tổng**                     | **178.877** |

- Brotli của cùng danh sách: 130.056 + 9.515 + 2.631 + 662 + 11.491 = 154.355.
- Lớp phủ (`overlays`, 17.660) tải sau khi bấm. Nạp sẵn thì tệp trang thành 27.280 thay cho 10.678.
- HTML: 105.334 byte, gzip 6.942.
- Dùng nhầm `zod` thay cho `zod/mini` làm `index` tăng 13.800. Lint của kit đã cấm.

## Máy chủ có nén không

`curl -H 'Accept-Encoding: gzip, br'` vào máy chủ đã dựng, cổng 5611:

- Mặc định: không có `content-encoding`, `content-length: 461697`.
- Với `compressPublicAssets: { gzip: true, brotli: true }`: `content-encoding: br`, `content-length: 132141`, `vary: Accept-Encoding`.
- HTML không được nén ở cả hai bản.

## CSS

| Nguồn quét                     | Gốc     | gzip   |
| ------------------------------ | ------- | ------ |
| mọi thứ (đang có)              | 238.746 | 34.384 |
| chỉ `web` và component nó dùng | 68.643  | 11.317 |
| như trên, không có token tối   | 62.414  | 11.013 |
| chỉ dashboard                  | 118.456 | 18.850 |
| chỉ nền và token               | 12.477  | 3.096  |
| `app.css` của prototype, để so |         | 21.280 |

## Component của Base UI

gzip cộng thêm so với một trang chỉ có nút (15.171):

| Phần               | Thêm   | Phần            | Thêm   |
| ------------------ | ------ | --------------- | ------ |
| dialog, hoặc sheet | 19.900 | popover         | 33.534 |
| dialog và sheet    | 20.375 | tooltip         | 27.186 |
| drawer             | 29.569 | navigation-menu | 34.086 |
| select             | 42.805 | native-select   | 863    |
| toast              | 12.518 | toggle-group    | 6.017  |
| radio-group        | 9.266  | accordion       | 7.020  |
| tabs               | 8.480  | carousel        | 8.513  |

Các phần dùng chung mã nên không cộng thẳng được: dialog, sheet và popover cùng nhau là 36.889.

## Hàm `cn`

| Cách                            | `index` | `text-title text-primary` | Tệp sinh ra                                  |
| ------------------------------- | ------- | ------------------------- | -------------------------------------------- |
| `import { cn } from "cn"`       | 151.136 | còn `text-primary`        | không                                        |
| `cn build` theo class đang dùng | 149.591 | giữ cả hai                | đổi khi thêm class, phải chạy trước khi dựng |
| `cn build --full` (chọn)        | 151.253 | giữ cả hai                | chỉ đổi khi token đổi                        |

Với `--full`: `rounded-control rounded-lg` còn `rounded-lg`; `gap-4 gap-gap` còn `gap-gap`. `shape-*` và `tone-*` không được gộp, nên mỗi biến thể chỉ đặt một cái.

## Token đã biên dịch thử

Tailwind 4.3.5. Đều ra đúng CSS: `@utility shape-*` với `--value(--shape-*)` (chỉ hình đang dùng có trong CSS), `tone-sky` và `bg-tone`, `--radius-*: calc(var(--control) / 2)` trong `@theme inline`, `text-title` kèm độ cao dòng và độ đậm, `@custom-variant short`.

## Hình cắt

- 11 hình của prototype, mỗi hình 120 điểm: 16.476 byte, gzip 4.961. Bớt còn 40 điểm thì 1.646 nhưng lệch 1,08 px ở cỡ 128 px.
- Biến từ `circle` sang `sunny`, đọc `clip-path` giữa chừng: Chromium 161.0.8219.4, WebKit 27.2, Firefox 162.0.1 đều trả đa giác 120 điểm trung gian.
- `corner-shape: squircle`: Chromium và WebKit có, Firefox 162 không.
- `popover` khi tắt JavaScript: cả ba trình duyệt mở bằng chuột và Enter, đóng bằng Esc và bấm ra ngoài.

## Phông Allo

| Bản                                                        | Byte    | Bề rộng dòng 48px                      |
| ---------------------------------------------------------- | ------- | -------------------------------------- |
| của prototype                                              | 129.900 | 679                                    |
| độ đậm 400 đến 700, chữ Việt, giữ trục cỡ quang học (chọn) | 95.944  | 679                                    |
| cố định cỡ quang học 32                                    | 43.648  | 679, nhưng chữ thường hẹp đi khoảng 8% |
| cố định cỡ quang học 20                                    | 42.788  | 723                                    |
| cố định cỡ quang học 14                                    | 41.528  | không đo được: tệp chưa có lúc chụp    |

Prototype chỉ dùng độ đậm 400, 500, 600, 700. Phông có `₫` và đủ chữ Việt.

## Tương phản

| Cặp                                         | Tỉ lệ |
| ------------------------------------------- | ----- |
| mực trên `muted`                            | 16,11 |
| `muted-foreground` trên `muted`             | 7,02  |
| `muted-foreground` trên `accent`            | 6,10  |
| `muted-foreground` trên `muted` phủ 10% mực | 5,74  |
| `input` trên trắng                          | 4,83  |
| trắng trên `primary`                        | 6,82  |
| trắng trên `primary-hover`                  | 8,84  |
| `destructive` trên trắng                    | 6,42  |

`muted` phủ 8% mực ra màu 226, 226, 227. `accent` của prototype là 228, 228, 231.

## Lint class

`eslint-plugin-better-tailwindcss` nạp vào linter của `vp` qua `jsPlugins`, `entryPoint` là `globals.css`:

- Bắt được `bg-nope`, `p-9999x`, `rounded-foo` và cặp `p-2 p-4`, cả trong `cva` và `cn`. Không báo nhầm token mới.
- `outtrue/known-tokens` có sẵn không bắt `bg-nope`.
- Tìm ra sáu class chết trong `navigation-menu.tsx` của kit.
- Báo nhầm ba chỗ: `cn-input-otp` (component sẽ xóa), `middleware.ts:35`, `error-page.ts:9`.
- Quét `packages/ui`, `packages/core`, `apps/web`: 3,7 giây.

`outtrue/no-raw-values` bật cho `packages/ui`: 17 tệp vi phạm.

## Preset shadcn

So chuỗi class của 63 component có trong registry, tải từ `ui.shadcn.com/r/styles/base-<preset>/<tên>.json`:

- Kit khác `base-nova` gốc ở 49 tệp, 805 class. 14 tệp giống về class. 7 tệp là của riêng kit.
- Rhea khác nova 1.026 class. Luma khác nova 1.252.

Cài thử Rhea ở bản nháp:

1. `shadcn apply --preset b27GcrRo` trong `packages/ui` dừng: "We could not detect a supported framework".
2. Đổi `style` thành `base-rhea` rồi `shadcn add <63 tên> --overwrite`: 61 tệp đổi, thêm 389 dòng, bớt 560 dòng, thêm thư viện `date-fns`.
3. `tsc --noEmit`, lỗi mới so với trước: ui 1, core 4, web 6, dashboard 32, keycloak-theme 13. Tổng 56.
4. Test của `packages/ui`: 2 đỏ, 52 xanh.
5. Phần bị mất: `ButtonLink`, `inputClass`, `TableMissing`, `DropdownMenuLinkItem`, `DropdownMenuUser`, `SidebarLabel`, `SidebarNav`, `SidebarTitle`, `SidebarUser`, `SIDEBAR_COOKIE_NAME`, biến thể `segmented`, `panel`, `wrap`.

shadcn nói về Rhea: "A more compact Luma. Smaller spacing. Denser surfaces." Họ không đổi `--spacing` để làm gọn, vì như vậy mọi tiện ích đổi nghĩa.

| Preset           | Nút cao | Góc nút | Thẻ                    | Ô nhập                |
| ---------------- | ------- | ------- | ---------------------- | --------------------- |
| nova (đang dùng) | 32      | `lg`    | viền mảnh              | có viền, nền trong    |
| rhea             | 32      | `2xl`   | viền mảnh, `shadow-sm` | không viền, nền xám   |
| luma             | 36      | `4xl`   | viền mảnh, `shadow-md` | không viền, nền xám   |
| maia             | 36      | `4xl`   | viền mảnh              | có viền, nền xám nhạt |
| vega             | 36      | `md`    | viền mảnh, `shadow-xs` | có viền, `shadow-xs`  |
| mira             | 28      | `md`    | viền mảnh              | nền xám nhạt          |
| lyra             | 32      | vuông   | viền mảnh              | có viền               |
| sera             | 40      | vuông   | viền mảnh, `shadow-sm` | nền trong             |

## Material 3

Trang chủ dự án đưa, `m3.material.io/m3/pages/desktop/overview`, trả mã 404 khi tải thường. Mở bằng Chromium thật thì trang tự chuyển sang `m3.material.io/foundations/desktop/overview` và đọc được. Đã đọc cả ba trang con.

| Nguồn                                                                                                                                                            | Điều lấy ra                                                                                                                 |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| [Desktop: overview](https://m3.material.io/foundations/desktop/overview)                                                                                         | bố cục dày hơn thay vì phóng to; chuyển động ngắn hơn với phần tử nhỏ; ít bước hơn; chuột, phím, chạm ngang nhau            |
| [Desktop: layout](https://m3.material.io/foundations/desktop/layout)                                                                                             | nhiều khung ở màn rộng; một khung thì giới hạn bề rộng và đặt giữa; mẫu feed, list-detail, supporting pane                  |
| [Desktop: components](https://m3.material.io/foundations/desktop/components)                                                                                     | không kéo giãn nút và ô nhập; tấm dưới đáy đổi thành menu, tấm bên không lớp phủ, hoặc hộp thoại; dải ảnh có nút trước, sau |
| [Desktop: interaction](https://m3.material.io/foundations/desktop/interaction)                                                                                   | việc phụ hiện khi rê nhưng không chỉ khi rê; kéo thả luôn có cách bấm thay; chọn nhiều bằng Shift và Ctrl                   |
| [Breakpoints](https://m3.material.io/foundations/layout/breakpoints/overview)                                                                                    | dưới 600, 600, 840, 1200, 1600; số khung khuyên dùng 1, 1, 2, 2, 3; dòng chữ 40 đến 60 ký tự                                |
| [Density](https://m3.material.io/foundations/layout/grids-spacing/density)                                                                                       | mỗi bậc bớt 4dp; chữ không đổi cỡ; không tự xuống dưới 48; không làm dày hộp thoại và menu                                  |
| [State layers](https://m3.material.io/foundations/interaction/states/state-layers)                                                                               | rê 8%, focus 10%, nhấn 10%, kéo 16%, tắt 38%; mỗi lúc một lớp                                                               |
| [Token của Compose](https://github.com/androidx/androidx/tree/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens) | góc 4 đến 48; nút 40 và 56, nhấn thu góc còn 8 và 12; lò xo nhanh ζ 0,6; dấu chờ 650 ms mỗi hình                            |

Kho [material-web](https://github.com/material-components/material-web) tự ghi là đang ở chế độ bảo trì. Thêm một lý do không dùng thư viện này.

Mốc M3 và Tailwind không trùng: 600, 840, 1200, 1600 so với 640, 768, 1024, 1280, 1536. Prototype đã dựng trên mốc Tailwind nên giữ.

## Luật Vercel áp dụng và không áp dụng

`vercel-composition-patterns`: áp dụng cả tám luật. `outtrue/no-boolean-variants` và `complete-composition` giữ giúp hai luật; các luật còn lại do review.

`vercel-react-best-practices`:

| Nhóm luật                                                                                                                       | Ở repo này                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `async-parallel`, `async-defer-await`, `async-cheap-condition-before-await`                                                     | áp dụng trong loader và server function                                                      |
| `async-suspense-boundaries`                                                                                                     | dùng dữ liệu phụ của [docs/data.md](../../data.md#load-secondary-data) thay cho cách của RSC |
| `bundle-barrel-imports`                                                                                                         | lint đã cấm tệp gom                                                                          |
| `bundle-dynamic-imports`, `bundle-conditional`, `bundle-preload`                                                                | áp dụng cho lớp phủ: `lazy` của React thay cho `next/dynamic`                                |
| `bundle-defer-third-party`                                                                                                      | chưa có thư viện ngoài nào                                                                   |
| `client-localstorage-schema`                                                                                                    | áp dụng cho món đã lưu: có số phiên bản, có kiểm dữ liệu                                     |
| `client-swr-dedup`                                                                                                              | không: TanStack Query                                                                        |
| `client-event-listeners`, `advanced-*`, `rerender-dependencies`, `rerender-move-effect-to-event`                                | phần lớn không: lint cấm effect                                                              |
| `rerender-derived-state-no-effect`, `rerender-functional-setstate`, `rerender-lazy-state-init`, `rerender-no-inline-components` | áp dụng                                                                                      |
| `rerender-memo`, `rerender-memo-with-default-value`, `rerender-simple-expression-in-memo`, `rendering-hoist-jsx`                | không: React Compiler lo                                                                     |
| `rerender-transitions`, `rerender-use-deferred-value`                                                                           | áp dụng cho ô tìm kiếm                                                                       |
| `rendering-content-visibility`                                                                                                  | chỉ khi danh sách trên 50 thẻ; đo trước                                                      |
| `rendering-hydration-no-flicker`                                                                                                | áp dụng cho món đã lưu: `useSyncExternalStore` với giá trị máy chủ là rỗng                   |
| `rendering-resource-hints`                                                                                                      | phông: đo rồi mới quyết, vì kit đo thấy tải trước làm chậm                                   |
| `rendering-svg-precision`                                                                                                       | áp dụng cho hình cắt: một số lẻ                                                              |
| `server-serialization`                                                                                                          | áp dụng cho dữ liệu của loader: chỉ gửi trường thẻ món cần                                   |
| `server-cache-react`, `server-dedup-props`, `server-after-nonblocking`                                                          | không: của RSC và Next.js                                                                    |
| `server-auth-actions`                                                                                                           | đã có trong thẻ luật của repo                                                                |
| `js-*`                                                                                                                          | áp dụng khi đo thấy chậm; `js-request-idle-callback` không, vì lint cấm hẹn giờ              |

## Tài liệu đã đọc và điều bị ràng buộc

| Tài liệu                                                                            | Ràng buộc với chặng này                                                                                |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `CLAUDE.md`, `AGENTS.md`                                                            | pnpm; `pnpm graph impact` trước khi sửa tệp dùng chung; sửa lỗi của kit ở kit                          |
| `docs/ui.md`                                                                        | các bước dựng màn; một vẻ mới là một biến thể trong `packages/ui`; đo trước khi xong; ghi chú về phông |
| `docs/product/design-system.md`                                                     | vẻ cũ của kit; phần 7 viết lại                                                                         |
| `docs/project-structure.md`                                                         | hướng import; mã sang `packages/` khi có nơi thứ hai dùng, riêng component thì bắt đầu ở `packages/ui` |
| `docs/language-and-search.md`                                                       | chữ nằm trong `messages/`; cách giao diện tối đang chạy, để gỡ cho hết                                 |
| `docs/standards.md`                                                                 | bảng luật nào do lint giữ; thêm luật class mới vào đó                                                  |
| `docs/add-a-feature.md`, `docs/data.md`, `.claude/rules/features.md`                | bộ lọc nằm trên đường dẫn; nút cần JavaScript thì tắt tới khi hydrate                                  |
| `docs/forms.md`                                                                     | lỗi ở cạnh ô; nút đang gửi giữ focus                                                                   |
| `docs/tables.md`                                                                    | bảng của dashboard: trạng thái trên đường dẫn                                                          |
| `docs/testing.md`                                                                   | test đỏ trước; e2e trên bản dựng                                                                       |
| `docs/apps.md`                                                                      | hai app dùng chung phiên và component                                                                  |
| `docs/auth.md`                                                                      | giao diện Keycloak dùng `button` và `input` của `packages/ui`                                          |
| `docs/operations.md`                                                                | CSP: phông và ảnh cùng nguồn; trang lỗi tĩnh chép tay màu của token                                    |
| `docs/redis.md`                                                                     | không ràng buộc                                                                                        |
| `docs/sdlc/README.md`, `lessons.md`, `debt.md`, `2026-12-28-nhap-kit/review.md`     | lỗi hay lặp: test yếu hơn điều nó hứa; mỗi test mới phải thấy đỏ trước                                 |
| `docs/sdlc/2026-12-28-ban-1/spec.md`                                                | mục 1, 3, 5, 11, 24, 25 và "Nghiệp vụ". Phần "Nghiệp vụ" đọc ở `ban-1`, lúc đó chưa commit             |
| `REVIEW.md`                                                                         | điều người review soát                                                                                 |
| `prototype/AGENTS.md`, `README.md`                                                  | không thêm tính năng ở đó, không import từ đó                                                          |
| `prototype/design/DESIGN.md`                                                        | mọi quyết định về vẻ ngoài                                                                             |
| `prototype/design/COMPONENTS.md`                                                    | danh sách component; bảng ở mục 8 của spec đi hết từng dòng                                            |
| `prototype/docs/so-do-trang.md`                                                     | trang nào có gì                                                                                        |
| `prototype/docs/chuyen-sang-kit.md`                                                 | ghi chú chuyển sang kit                                                                                |
| `prototype/design/src/*.css`, `app.js`, `danh-muc.js`, `san-pham.js`, `mau.html`    | giá trị thật và hành vi. `thanh-toan.css` chỉ lướt, vì ngoài phạm vi                                   |
| Skill `ui-flow`, `shadcn`, `tanstart-base`, `codebase-design`, hai skill của Vercel | các bước và luật ghép                                                                                  |

## Nguồn khác

- Tailwind: [quét class](https://tailwindcss.com/docs/detecting-classes-in-source-files), [theme](https://tailwindcss.com/docs/theme), [hàm và chỉ thị](https://tailwindcss.com/docs/functions-and-directives).
- shadcn: [Rhea](https://ui.shadcn.com/docs/changelog/2026-05-rhea), [Luma](https://ui.shadcn.com/docs/changelog/2026-03-luma), [`shadcn apply`](https://ui.shadcn.com/docs/changelog/2026-04-shadcn-apply), [`cn build`](https://github.com/shadcn-ui/cn/blob/main/docs/build-setup.md).
- Trình duyệt: [`corner-shape`](https://caniuse.com/mdn-css_properties_corner-shape_squircle), [`shape()`](https://developer.mozilla.org/docs/Web/CSS/Reference/Values/basic-shape/shape).

## Chưa kiểm được

- Tải trước phông Allo nhanh hơn hay chậm hơn. Đo ở phần 2 của plan.
- Biến hình bằng `shape()` của CSS. Không dùng nên không đo.
- Cân nặng của trang thật với đầu trang, tìm kiếm và dữ liệu thật.
- Ảnh cạnh ảnh với prototype: chưa có component nào để chụp.
