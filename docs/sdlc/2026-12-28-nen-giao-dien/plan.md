# Plan: Nền giao diện của Khánh Linh

Spec: [spec.md](spec.md). Record: none

## Global constraints

- Vẻ ngoài theo `prototype/design/DESIGN.md`. Không chép CSS của prototype. Không thêm thư viện Material.
- `packages/ui` không có chữ, giá, đường dẫn. Trong app, `className` chỉ xếp chỗ.
- Trang khách: control 44, 48, 56px. Dashboard: 32, 40, 48px; chạm tay thì từ 44px.
- Trang khách nặng nhất: 200 KB JavaScript và CSS, gzip, ở lần tải đầu.
- `prototype/` chỉ để nhìn: không import, không chép HTML, CSS, class, JavaScript.
- Ảnh so sánh chụp ở 1440, 820, 390 và 320px.
- Trước mỗi commit: `pnpm check && pnpm knip && pnpm test`. Phần nào đổi route hoặc khung trang thì thêm `pnpm test:e2e`.
- Đọc `pnpm graph impact <tệp>` trước khi sửa `button`, `input`, `field`, `dialog`, `sheet`, `sidebar`.

Mỗi phần có thay đổi nhìn thấy (phần 2 trở đi) kết thúc bằng hai bước của skill `ui-flow`, gọi tắt là **đóng ui-flow**:

1. **Audit.** Một agent mới chưa xem code, dùng tối đa ba skill ghi trong phần đó, mở trang mẫu đang chạy. Mỗi lỗi được sửa hoặc ghi lý do.
2. **Close.** Chụp trang mẫu và chỗ tương ứng trong `prototype/design/` ở bốn cỡ, đặt cạnh nhau. Ghi vào `## Screens` của `review.md` với `Look chosen: existing pattern, prototype`. Gửi chủ dự án ảnh.

## Tasks

### 1. Dọn component thừa, CSS riêng từng app, đo cân nặng

Vẻ ngoài không đổi.

- Files: xóa 31 tệp trong `packages/ui/src/components/` và `packages/ui/src/lib/highlighter.tsx`; sửa `packages/ui/package.json`; tạo `apps/web/src/styles.css`, `apps/dashboard/src/styles.css`; sửa `packages/ui/src/styles/globals.css` (`source(none)`, bỏ `@source`), `apps/*/src/routes/__root.tsx`, `apps/keycloak-theme/src/index.css`, `apps/*/vite.config.ts` (`compressPublicAssets: { gzip: true, brotli: true }`); tạo `tooling/page-weight.ts`, `tooling/__tests__/css-sources.test.ts`, `apps/web/e2e/weight.spec.ts`.
- Interfaces: produces `pageWeight(url: string): Promise<{ js: number; css: number; files: string[] }>`; `apps/<app>/src/styles.css` là tệp CSS duy nhất của app.
- Test that proves it: `css-sources.test.ts` đỏ khi thêm `@source not` cho `button.tsx`; `weight.spec.ts` chặn trang chủ ở 200 KB, thấy đỏ trước với CSS cũ (206.883 byte), và thấy `content-encoding: br`.
- Standards: `.claude/rules/features.md`; `docs/project-structure.md`; `docs/testing.md`.
- Khi dựng: xóa thêm `packages/ui/src/hooks/use-highlighted-code.ts` (chỉ `code-block` dùng); thêm `tooling/__tests__/page-weight.test.ts`. Nitro không nén tệp dưới 1.024 byte, nên test nén bỏ qua các tệp đó.

### 2. Token, phông, chỉ giao diện sáng, lint class

- Files: viết lại `packages/ui/src/styles/globals.css`; tạo `packages/ui/src/fonts/Allo-vi.woff2`, `Allo-OFL.txt`, `packages/ui/src/lib/cn-tables.ts` (sinh bởi `cn build --full`), `packages/ui/src/lib/__tests__/utils.test.ts`, `tooling/__tests__/lint-classes.test.ts`; sửa `packages/ui/src/lib/utils.ts`, mọi `from "cn"`, `packages/ui/src/__tests__/tokens.test.ts`, `vite.config.ts` (`tailwind/no-unknown-classes`, `tailwind/no-conflicting-classes`, `no-raw-values` cho `packages/ui`, cấm import `cn`); `packages/core/src/errors/error-page.ts` (màu chép tay, bỏ bản tối), `apps/web/src/routes/auth/start.ts`, `packages/auth/src/current-user.server.ts`, `tooling/lint-boundaries.ts` (luật cho `packages/ui`), `tooling/lint-markup.ts` (lời nhắc), `package.json` và `.github/workflows/ci.yml` (chạy e2e của `ui`, cài WebKit); xóa `apps/keycloak-theme/src/theme.ts`, `packages/core/src/theme/`, `apps/*/src/components/theme-switch.tsx`, `apps/web/e2e/theme.spec.ts` và các đoạn thử giao diện tối trong `keycloak-pages.spec.ts`, `static-error.spec.ts`, `layout.spec.ts`, `dashboard.spec.ts`, `preferences.spec.ts`; tạo `packages/ui/playwright.config.ts`, `packages/ui/gallery/` (`index.html`, `main.tsx`, `styles.css`, `vite.config.ts`, `gallery.spec.ts`) với phần màu, chữ, góc, khoảng cách, hình.
- Interfaces: produces token như bảng ở mục 1 của spec; `tone-*`, `bg-tone`, `bg-tone-2`, `bg-tone-3`, `shape-*`, `control-sm`, `control`, `control-lg`; `cn` từ `@workspace/ui/lib/utils`; lệnh `pnpm --filter ui gallery` ở cổng 5650.
- Test that proves it: `utils.test.ts` với `cn("text-title text-primary")` đỏ trước khi có `cn-tables.ts`; `lint-classes.test.ts` với `bg-nope` đỏ trước khi thêm luật; `tokens.test.ts` cho từng cặp màu, gồm rê và nhấn; e2e mở trang với máy đang bật giao diện tối và với cookie `theme=dark` cũ; `lint-boundaries.test.ts` đỏ khi `packages/ui` import `@workspace/core`; CI có một lượt `gallery.spec.ts` trên WebKit.
- Measure: chữ đầu tiên hiện sau bao lâu khi có và không tải trước phông, mạng 4G giả lập, năm lần mỗi cách. Ghi số vào `review.md`, giữ cách nhanh hơn, sửa câu tương ứng trong `docs/ui.md`.
- Đóng ui-flow: có, trang đăng nhập và khung dashboard. Skill audit: `better-colors`, `better-typography`.
- Khi dựng: 17 tệp vi phạm `no-raw-values` nay còn 0, nên luật bật cho cả `packages/ui`, không cần danh sách miễn. Luật class chỉ chạy trên `.tsx`, và bỏ qua `apps/keycloak-theme` vì nó sắp bị xóa. `control-*` là tên có sẵn cho `min-height`, còn góc là `rounded-control`. Hàm phóng chữ của e2e chuyển sang `tooling/large-text.ts` để hai app thử dùng chung. Test màu trên trang thật so từng phần tử, không so ảnh: hai ảnh giống nhau vẫn khác vài điểm ảnh. Hai dòng của `docs/product/design-system.md` (màu, ngôn ngữ) sửa sớm vì đã sai.
- Standards: `docs/ui.md`; `docs/language-and-search.md`; `docs/standards.md`.

### 3. Nút và mật độ

- Files: sửa `button.tsx`, `button-group.tsx`, `spinner.tsx`, `toggle.tsx`, `toggle-group.tsx`; tạo `count-badge.tsx`; đặt `data-density` ở hai `__root.tsx`; thêm mục "Nút" ở trang mẫu; sửa mọi nơi gọi đang đỏ.
- Interfaces: produces `Button` với `variant: "default" | "inverse" | "outline" | "ghost" | "link" | "destructive"`, `size: "sm" | "default" | "lg" | "icon" | "icon-sm"`; `Toggle` thêm `variant: "chip" | "swatch" | "like"`; `Spinner variant="shapes"`; `CountBadge`.
- Test that proves it: `gallery.spec.ts` đo chiều cao 44, 48, 56 và 32, 40, 48; đo lại với `hasTouch`; góc bằng nửa chiều cao; đang nhấn thì góc 8px; đang gửi thì bề rộng không đổi và còn focus; nhãn dài ở 320px và chữ 200% thì xuống dòng, không tràn. 17 chỗ gọi `size="wrap"` đổi về cỡ thường.
- Đóng ui-flow: có, cạnh `mau.html#c-nut-chu` và `#c-nut-nho`. Skill audit: `better-ui`, `better-motion`, `better-accessibility`.
- Standards: `docs/ui.md`; `docs/forms.md` (nút đang gửi).
- Khi dựng: ô nhập, ô có nút và ô chọn cũng theo `control`, vì đứng cạnh nút mà thấp hơn thì lệch; phần còn lại của ô nhập vẫn ở phần 7. `Toggle` và `ToggleGroup` bỏ `size`, `spacing`, `outline`, `segmented`, còn `ButtonGroup` bỏ `orientation`: không nơi nào dùng. Biến thể `data-disabled` của shadcn nằm trong `:where()` nên thua `hover:`, vì vậy viết lại trong `globals.css`. Sau R1, menu dashboard khi thu gọn rộng theo `--control-sm`, và luật cấm import app phủ cả trang mẫu. Tám lỗi mà audit của phần 2 tìm ra được sửa ở đây, gồm vài dòng của `sidebar`, `page`, `dialog`, `sheet`, `alert-dialog` và `field`.

Phần 1 đến 3 xong ở `3bba4bc`, và đã nằm trên `main` sau chặng 2 (`2c42a06`). Khi rebase, `SearchForm`, `FrameStatus` và `TableMissing` mất nơi dùng cuối nên bị xóa; `item`, `pagination`, `Empty`, `toggle-group`, `count-badge` tạm chưa có nơi dùng nhưng phần 3b đến 7 cần. Phần 4 đến 7 viết lại ngày 29/12/2026 theo [mục 14 của spec](spec.md#14-lần-sửa-29122026).

Mỗi phần bắt đầu mỗi component bằng câu hỏi "bước nào trong sáu bước", và ghi vào commit khi phải dùng bước 6. Mỗi phần đo `weight.spec.ts` ở cuối.

### 3b. Phần chung, làm trước phần 4, 6, 7

Giữ mọi tệp mà nhiều phần cùng cần, để ba phần sau không tranh nhau.

- Files: sửa `globals.css` (`surface-inverse`, `interpolate-size`), `cn-tables.ts` (dựng lại nếu token đổi), `button.tsx` (`secondary`), `toggle.tsx` (bỏ `ToggleSwatch` và `variant="swatch"`), `docs/ui.md` (dòng `ToggleGroup`); tạo `packages/ui/src/lib/tone.ts`, `swatch.tsx`, `shape.tsx`; trang mẫu: `main.tsx` nạp sẵn sáu tệp mục còn trống `products.tsx`, `choices.tsx`, `overlays.tsx`, `site.tsx`, `fields.tsx`, `dashboard.tsx`; mỗi mục có tệp spec cùng tên; hàm đo dùng chung chuyển từ `gallery.spec.ts` sang `packages/ui/gallery/measure.ts`.
- Interfaces: produces `surface-inverse`; `Button` và `ButtonLink` với `variant="secondary"`, `aria-current` hoặc `aria-pressed` thì nền mực; `type Tone = "sky" | "blush" | "butter" | "leaf"`, `tones: Record<Tone, string>`; `Swatch` (`color: string`); `Shape` (`shape`, `active?`, `variant: "backdrop" | "clip"`).
- Test that proves it: vòng focus của nút trên `surface-inverse` có màu trắng, đỏ khi bỏ dòng `--ring`; `Swatch` khóa có gạch chéo, và ở forced colors còn thấy màu; `Shape` biến dạng khi rê, đổi ngay khi máy tắt chuyển động; vòng focus của cha không bị cắt.
- Đóng ui-flow: có, cạnh `mau.html#hinh`. Skill audit: `better-ui`, `better-accessibility`.
- Standards: `docs/ui.md`.
- Khi dựng, thêm vào `globals.css` những thứ phần sau cần mà không được sửa tệp này nữa: biến thể `chosen:` và `engaged:`, class `slashed` (gạch chéo, phần 5 dùng lại cho cỡ không bán), và tông xám khi món không có tông. `cn-tables.ts` dựng lại thì không đổi.
- Tệp spec của sáu mục còn trống chưa tạo, vì chưa có gì để đo: phần nào dựng mục nào thì tạo tệp đó, không ai tranh ai. Hàm đo chung ở `gallery/measure.ts`. `Swatch`, `Shape` và nền mực đo trong `gallery.spec.ts`.

### 4. Thẻ món

- Files: tạo `packages/ui/src/lib/cutout.ts`, `packages/ui/src/lib/photo-ready.ts`, `cutout.tsx`, `photo.tsx`, `price.tsx`, `colour-dots.tsx`, `product-tile.tsx`, `product-grid.tsx`; sửa `badge.tsx` (`sale`, bỏ `h-5`); `gallery/products.tsx`, `products.spec.ts`; sáu ảnh mẫu trong `packages/ui/gallery/img/`, gồm ảnh ngang, ảnh dọc, món treo và món chỉ có ảnh phòng.
- Interfaces: consumes `Shape`, `Swatch`, `tones`; produces
  - `cutoutBox(frame: { x: number; y: number; width: number; height: number }, image: { width: number; height: number }): { frame: CSSProperties; image: CSSProperties }`, khung tính bằng phần nghìn của ảnh
  - `photoReady(photo: { src: string; srcSet?: string; sizes?: string }): Promise<void>`, cùng cả ba giá trị thì cùng một lời hứa, không bao giờ từ chối
  - `ProductTile` (`span`, `look`), `ProductTileMedia` (`tone?`, `align`), `ProductTileActions`, `ProductTileQuickView`, `ProductTileTitle` (`render`), `ProductTileMeta`, `ProductGrid`
  - `Price` (`size`), `PriceFrom`, `PriceNow` (`tone`), `PriceWas` (`label: string`), `ColourDots` (`label: string`), `ColourDotsMore`
- Test that proves it: `cutout.test.ts` viết trước, với số tính tay cho ảnh 800 × 1200 và 1600 × 900: khung 0, 0, 1000, 1000 giữ đúng tỉ lệ ảnh, khung lệch thì góc khung trùng góc hộp. Không so với `prototype/`. `products.spec.ts`: ảnh đo trên màn hình không méo; năm kiểu giá trong cây accessibility; giá chín chữ số ở 320px và chữ 200% xuống dòng; nhãn giảm lớn theo chữ; nút xem nhanh khóa thì ảnh không xám đi; thứ tự Tab trên Chromium trùng thứ tự mắt trong lưới có ô rộng.
- Đóng ui-flow: có, cạnh `mau.html#c-the`, `#c-gia`. Skill audit: `better-layout`, `better-typography`, `better-accessibility`.
- Standards: `docs/ui.md`; `docs/testing.md`.
- Để lại cho chặng 3: hàm tính ô rộng và trang 24 món nằm trong `apps/web`, vì chỉ máy chủ biết danh sách và cách sắp. Trang mẫu đặt sẵn `span`. e2e của danh mục kiểm `aria-current` của liên kết lọc, liên kết lọc đang chọn mà không còn món vẫn bấm được để bỏ lọc, và sắp xếp khi tắt JavaScript vẫn giữ bộ lọc.
- Khác lúc viết plan: thêm `Badge variant="inverse"` cho "Tạm hết"; `ProductGrid` là `<ul>`, `ProductTile` là `<li>`, để người nghe màn hình biết có bao nhiêu món; `photoReady` ở máy chủ trả ngay, không nhớ gì.
- Để lại cho chặng 3, thêm: tiêu đề thẻ là `h3`, nên trang danh mục cần một `h2` phía trên lưới; `loading` của ảnh mặc định là `lazy`, app đặt `eager` cho hàng đầu; ô rộng có ảnh phòng thì chọn ảnh ngang hoặc đặt điểm lấy nét; tên món đã có ở nút xem nhanh, tim và tiêu đề, nên app cân nhắc `alt=""` cho ảnh trên thẻ.

### 5. Chọn màu, chọn cỡ, dải ảnh món

- Files: tạo `choice.tsx`, `product-gallery.tsx`; `gallery/choices.tsx`, `choices.spec.ts`, với bốn món mẫu.
- Interfaces: consumes `Cutout`, `Photo`, `photoReady`, `Swatch`, `FieldSet`, `FieldLegend`; produces `ChoiceGroup` (`value: string`, `onValueChange: (value: string) => void`, `layout: "row" | "grid"`, mọi props của `fieldset`), `Choice` (`value: string`, `disabled`), `ChoiceMedia`, `ChoiceText`, `ChoiceNote`; `ProductGallery` (`photosKey: string`), `ProductGalleryStage`, `ProductGallerySlide` (`tone?`, `align`), `ProductGalleryPrevious`, `ProductGalleryNext`, `ProductGalleryThumbs`, `ProductGalleryThumb` (`index: number`); nhãn nào cũng do app đưa vào.
- Test that proves it: `choices.spec.ts`:
  - chọn bằng phím mũi tên; hai nhóm cùng trang không lẫn nhau
  - cặp không bán không chọn được, lý do nhìn thấy, đủ tương phản, và có trong mô tả của nhóm ở cây accessibility
  - món một phiên bản không có ô chọn
  - giữ ảnh màu mới ở mạng: giá đã đổi, ảnh và khung còn của màu cũ, focus còn ở ảnh nhỏ; thả ra thì đổi và về ảnh đầu; đổi hai màu liền nhau thì ảnh về muộn không chen vào; ảnh 404 không làm kẹt
  - nút trước và sau khóa ở hai đầu; một ảnh thì không có nút nào
- Đóng ui-flow: có, cạnh `san-pham.html` và `mau.html#c-chon-mau`. Phần chọn cỡ chưa có trong prototype: làm ba bản theo bước Compare của `ui-flow`, chọn một. Skill audit: `better-accessibility`, `better-writing`, `better-layout`.
- Standards: `docs/ui.md`.

### 6. Lớp nổi và thanh lọc

> Đổi ngày 29/12/2026: `dialog`, `alert-dialog`, `sheet` (gồm `DialogBody`, `SheetBody`, `closeLabel`) và test của chúng làm ở [giao diện sạch](../2026-12-29-giao-dien-sach/plan.md). Phần này còn `toast`, `native-select`, `dock`, `placement: "top"`, focus ban đầu và bộ lọc, và chạy sau thay đổi đó.

- Files: sửa `dialog.tsx`, `sheet.tsx`, `toast.tsx`, `native-select.tsx`; tạo `dock.tsx`; `gallery/overlays.tsx`, `overlays.spec.ts`; đổi chỗ gọi `showCloseButton` trong `apps/dashboard/src/features/accounts/components/account-dialog.tsx`; chạy lại e2e của trang tài khoản.
- Interfaces: consumes `surface-inverse`, `Swatch`, `Button variant="secondary"`; produces `DialogContent` (`size: "default" | "lg"`, `placement: "center" | "top"`, `closeLabel?: string`, `initialFocus` của Base UI), `DialogBody`, `SheetContent` (`side`, `closeLabel?: string`), `SheetBody`; `NativeSelect` (`variant: "default" | "pill" | "inverse"`); `Dock` (`variant: "pill" | "bar"`, `hiddenBy?: RefObject<HTMLElement | null>`). Bỏ `showCloseButton` ở cả ba nơi. Không tạo `filter-bar.tsx`: trang mẫu ghép bộ lọc từ `ButtonGroup` và `ButtonLink` như mục 10 của spec.
- Test that proves it: `overlays.spec.ts`:
  - hộp dài ở 390 × 844: tên hộp và nút đóng luôn thấy, chỉ `DialogBody` cuộn; ở 320 × 568 với chữ 200%: mọi phần còn cuộn tới được
  - tên dài không chui dưới nút đóng; không có `closeLabel` thì không có nút
  - hộp có form thì focus ở ô đầu tiên, hộp đưa `initialFocus` thì ở tên; Esc trả focus về nút mở
  - thông báo: chữ phụ, nút, icon đủ tương phản trên nền mực, vòng focus thấy được
  - `Dock variant="bar"` ẩn và `inert` khi nút trong trang đang thấy, phím Tab không vào; cuộn qua thì hiện; ở màn thấp thì không che nội dung
  - bộ lọc: đang chọn có `aria-current`, chip bỏ lọc có tên; mã của lớp phủ không nằm trong lần tải đầu của trang mẫu
- Đóng ui-flow: có, cạnh `mau.html#lop-phu` và `danh-muc.html`. Skill audit: `better-accessibility`, `better-motion`, `better-layout`.
- Standards: `docs/ui.md`; `.claude/rules/features.md`.

### 7a. Khung trang khách

- Files: tạo `site-header.tsx`, `nav-panel.tsx`, `site-footer.tsx`, `shape-nav.tsx`, `disclosure.tsx`, `section.tsx`; sửa `page.tsx` (`SkipLink` nhận `href` và props), `alert.tsx` (`notice`); `gallery/site.tsx`, `site.spec.ts`.
- Interfaces: consumes `Shape`, `tones`, `surface-inverse`; produces tên và biến thể trong bảng ở mục 8 của spec. Hình trong `ShapeNavFigure` là `children`, nên phần này không chờ phần 4.
- Test that proves it: `site.spec.ts`:
  - tắt JavaScript vẫn mở được bảng Sản phẩm và hỏi đáp. Trang mẫu dựng bằng JavaScript, nên test lấy HTML đã vẽ, tắt JavaScript rồi nạp lại
  - bảng đứng ngay dưới nút ở 1440 và 820px, và trong màn hình ở 390px; đóng khi bấm liên kết và khi focus rời đi
  - `ShapeNav` cuộn ngang ở 390px: vòng focus của mục đầu và cuối còn đủ
  - `Section` có tên từ `SectionTitle`; `SkipLink` nhận `href` khác
- Đóng ui-flow: có, cạnh `index.html`, `mau.html#c-dau-trang`, `#c-hinh-loai`. Skill audit: một lượt `better-interface`.
- Standards: `docs/ui.md`.

- Để lại từ audit của 3b: mục đang mở của `ShapeNav` có nhãn nền mực chữ trắng, vì riêng hình thì khó biết mục nào đang chọn; mục "Tất cả" khi rê và khi chọn có hình màu mực, số màu trắng.

- Đổi khi làm, ngày 29/12/2026:
  - không có `Section surface="muted"`, và `ShapeNav` đứng trên nền trắng: chủ dự án chê khay xám
  - `ShapeNav` mặc định là một hàng cuộn, mở ra đã thấy mục đang chọn; `size="lg"` xuống hàng, để chọn lần đầu. `ShapeNavFigure` có thêm `variant="clip"` cho ảnh phòng
  - `SiteFooterGroup` nhận `label`
  - `stopMotion` chuyển từ `gallery/gallery.spec.ts` sang `gallery/measure.ts` để hai tệp test dùng chung
- Để lại cho chặng 3: app đặt `scroll-pt-head` lên `<html>`; đích của `SkipLink` có `tabIndex={-1}`; không có loại nào thì app không vẽ `NavPanel`; menu điện thoại của prototype là `Sheet side="left"` do app ghép, còn bảng Sản phẩm mở được ở mọi cỡ màn khi tắt JavaScript.

### 7b. Ô nhập và dashboard

> Đổi ngày 29/12/2026: vẻ ngoài của mọi tệp dưới đây, việc xóa `frame.tsx`, email gãy chữ ở 390px và việc viết lại `design-system.md` làm ở [giao diện sạch](../2026-12-29-giao-dien-sach/plan.md). Phần này còn vùng bấm 44px của menu và thanh bên, vùng báo của `SubmitButton`, các biến thể `search`, `thumb`, `shape`, và `gallery.test.ts`, và chạy sau thay đổi đó.

- Files: sửa `field.tsx`, `input.tsx`, `textarea.tsx`, `input-group.tsx`, `empty.tsx`, `item.tsx`, `table.tsx`, `sidebar.tsx`, `dropdown-menu.tsx`, `card.tsx`, `frame.tsx`, `visually-hidden.tsx`, `SubmitButton` và chữ "Đang gửi" trong `packages/core`; `gallery/fields.tsx`, `gallery/dashboard.tsx` và spec của chúng; tạo `tooling/__tests__/gallery.test.ts`; viết lại `docs/product/design-system.md`; cập nhật `docs/ui.md`.
- Interfaces: consumes `Shape`; produces `InputGroup` (`variant: "default" | "panel" | "search"`), `ItemMedia variant="thumb"`, `EmptyMedia` (`variant="shape"`, `size`), `VisuallyHidden` nhận `role` và props khác.
- Test that proves it: `dashboard.spec.ts` với `hasTouch`: dòng menu thả xuống, ô tìm và nút phụ của thanh bên từ 44px, và bằng chuột vẫn 32 hoặc 40px; `fields.spec.ts`: vùng `role="status"` của `SubmitButton` có trước khi gửi và đổi chữ khi gửi; đầu bảng cao thêm khi chữ 200%; `layout.spec.ts` và e2e của dashboard còn xanh.
- `gallery.test.ts` đếm mỗi tệp trong `src/components` có mặt ở trang mẫu. Phần này merge cuối cùng, vì test chỉ xanh khi mọi phần đã xong.
- Trang tài khoản ở 390px: email trong bảng gãy giữa chữ ("minh@exam / ple.test"), và dòng trong menu của hàng cao 28px khi chạm tay. Sửa cả hai ở `table` và `dropdown-menu`.
- Đóng ui-flow: có, cạnh `mau.html#c-o-dien`. Dashboard không có bản mẫu: so trước và sau, soát theo phần M3 cho desktop của spec. Skill audit: một lượt `better-interface`.
- Standards: `docs/ui.md`; `docs/forms.md`.

## Thứ tự và phần chạy song song

```text
1 → 2 → 3 → rebase lên main sau chặng 2 (xong) → 3b ─┬─ 4 ── 5 ─┐
                                                     ├─ 6 ──────┤
                                                     ├─ 7a ─────┼─ 7b merge cuối
                                                     └─ 7b ─────┘
```

3b làm một mình. Sau đó 4, 6, 7a, 7b chạy song song, mỗi phần một worktree. Phần 5 chờ phần 4 vì dùng `Cutout`, `Photo` và `photoReady`. Nên chạy tối đa ba cùng lúc: cả bộ test và Playwright trên hai trình duyệt đã chiếm hết máy.

| Phần | Tệp chỉ phần đó được sửa (trong `packages/ui` nếu không ghi khác)                                                                                                                                                                                                                                      |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 3b   | `globals.css`, `cn-tables.ts`, `apps/web/src/styles.css`, `gallery/main.tsx`, `gallery/measure.ts`, `gallery/gallery.spec.ts`, `gallery/buttons.tsx`, `button`, `toggle`, `swatch`, `shape`, `lib/tone.ts`                                                                                             |
| 4    | `lib/cutout.ts`, `lib/photo-ready.ts`, `cutout`, `photo`, `price`, `colour-dots`, `product-tile`, `product-grid`, `badge`; `gallery/products.*`, `gallery/img/`                                                                                                                                        |
| 5    | `choice`, `product-gallery`; `gallery/choices.*`                                                                                                                                                                                                                                                       |
| 6    | `dialog`, `sheet`, `toast`, `native-select`, `dock`; `gallery/overlays.*`                                                                                                                                                                                                                              |
| 7a   | `site-header`, `nav-panel`, `site-footer`, `shape-nav`, `disclosure`, `section`, `page`, `alert`; `gallery/site.*`                                                                                                                                                                                     |
| 7b   | `field`, `input`, `textarea`, `input-group`, `empty`, `item`, `table`, `sidebar`, `dropdown-menu`, `card`, `frame`, `visually-hidden`; `packages/core` (`SubmitButton`); `gallery/fields.*`, `gallery/dashboard.*`; `tooling/__tests__/gallery.test.ts`; `docs/ui.md`, `docs/product/design-system.md` |

- **Tệp của 3b khóa lại sau khi 3b merge.** Phần nào cần thêm token thì báo người giữ nhánh chính. Người đó sửa trong một commit nhỏ, chạy `pnpm --filter ui tables`, rồi các phần kia rebase.
- `apps/web/src/styles.css` không cần dòng mới: component mới đều của trang khách. Dòng của `badge`, `dialog`, `sheet`, `toast`, `native-select`, `item`, `pagination` chỉ bỏ khi `web` dùng tới, ở chặng 3; `css-sources.test.ts` nhắc.
- `review.md` và `lessons.md` là hai tệp ai cũng thêm dòng, vì hook đòi. Khi merge thì giữ dòng của cả hai bên.
- Mỗi worktree đặt `E2E_PORT` riêng, cách nhau 100: 4273, 4373, 4473. Trang mẫu lấy cổng đó cộng 90.
- Thứ tự merge: 4, 6, 7a, 5, rồi 7b.
- Review: 3b có R1 riêng (Base `40f7e0e`). Phần 4, 5, 6, 7a, 7b mỗi PR một R1, tối đa hai lượt hẹp sau đó. Phần 1 đến 3 đã khép.

## Risks

- **Phần 2 là bước nguy hiểm nhất**: đổi màu, phông và bỏ giao diện tối ở mọi trang cùng lúc. Kiểm bằng toàn bộ e2e và ảnh trước, sau của trang đăng nhập, dashboard.
- Các chặng khác có thể sửa cùng `__root.tsx`, `vite.config.ts` và `pnpm-lock.yaml`. Rebase trước mỗi phần; xung đột ở `pnpm-lock.yaml` thì chạy lại `pnpm install`, không sửa tay.
- Lint class mới có thể báo nhầm chuỗi không phải class. Đã thấy hai chỗ báo nhầm: `middleware.ts:35` và `error-page.ts:9` trong `packages/core`. Giới hạn luật vào tệp `.tsx`.
- Nâng Tailwind hoặc `cn` có thể đổi `cn-tables.ts`. Test báo tệp cũ và ghi lệnh dựng lại.
- Ba phần song song cùng đúng riêng lẻ mà chọi nhau khi ghép. Chạy cả bộ kiểm sau mỗi lần merge, không chỉ ở cuối.

## Review focus

1. Vòng focus của phần tử có hình cắt bên trong, trên nền mực và nền tông màu.
2. Chữ dài: tên món 80 ký tự, tên màu "Da nâu cánh gián", giá chín chữ số, ở 320px và chữ 200%.
3. Màn cảm ứng rộng (iPad nằm ngang) trong dashboard: vùng bấm phải về 44px trở lên.
4. Khách đổi màu khi ảnh mới chưa tải xong, và đổi hai lần liền.
5. Component bị xóa mà một nhánh khác vừa bắt đầu dùng.
