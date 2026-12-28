# Plan: Nền giao diện của Khánh Linh

Spec: [spec.md](spec.md). Record: none

## Global constraints

- Vẻ ngoài theo `prototype/design/DESIGN.md`. Không chép CSS của prototype. Không thêm thư viện Material.
- `packages/ui` không có chữ, giá, đường dẫn. Trong app, `className` chỉ xếp chỗ.
- Trang khách: control 44, 48, 56px. Dashboard: 32, 40, 48px; chạm tay thì từ 44px.
- Trang khách nặng nhất: 200 KB JavaScript và CSS, gzip, ở lần tải đầu.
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

### 4. Thẻ món

- Files: tạo `shape.tsx`, `cutout.tsx`, `packages/ui/src/lib/cutout.ts`, `photo.tsx`, `price.tsx`, `sale-badge.tsx`, `stock-label.tsx`, `colour-dots.tsx`, `product-tile.tsx`, `product-grid.tsx`; mục "Hiển thị món" ở trang mẫu, với sáu ảnh mẫu chép vào `packages/ui/gallery/img/`.
- Interfaces: produces `cutoutBox(frame: { x: number; y: number; width: number; height: number }): CSSProperties`; `ProductTile` (`span`), `ProductTileMedia`, `ProductTileQuickView`, `ProductTileTitle` (`render`), `ProductTileMeta`; `Price`, `PriceFrom`, `PriceNow`, `PriceWas`; `StockLabel` (`state`); `Shape` (`shape`, `active`).
- Test that proves it: `cutout.test.ts` so với hàm `cut()` của prototype trên mọi món mẫu; `gallery.spec.ts` đọc năm kiểu giá trong cây accessibility, kiểm vòng focus không bị cắt, hình đứng yên khi tắt chuyển động, đi bằng phím Tab qua lưới có ô rộng.
- Đóng ui-flow: có, cạnh `mau.html#c-the`, `#c-gia`, `#hinh`. Skill audit: `better-layout`, `better-typography`, `better-accessibility`.
- Standards: `docs/ui.md`; `docs/testing.md`.

### 5. Chọn màu, chọn cỡ, dải ảnh món

- Files: tạo `choice.tsx`, `product-gallery.tsx`; mục "Chọn" ở trang mẫu với bốn món mẫu.
- Interfaces: consumes `Cutout`, `Photo`, `StockLabel`; produces `ChoiceGroup` (`legend`, `name`, `value`, `onValueChange`, `layout`), `Choice` (`value`, `disabled`), `ChoiceSwatch`, `ChoicePhoto`, `ChoiceText`, `ChoiceNote`; `ProductGallery`, `ProductGalleryStage`, `ProductGallerySlide`, `ProductGalleryThumbs` (`label`).
- Test that proves it: `gallery.spec.ts` chọn bằng phím mũi tên; cặp không bán không chọn được và có lời giải thích; món một phiên bản không có ô chọn; đổi màu thì dải ảnh về ảnh đầu.
- Đóng ui-flow: có, cạnh `san-pham.html` và `mau.html#c-chon-mau`. Phần chọn cỡ chưa có trong prototype: làm ba bản theo bước Compare của `ui-flow`, chọn một. Skill audit: `better-accessibility`, `better-writing`, `better-layout`.
- Standards: `docs/ui.md`.

### 6. Lớp nổi và thanh lọc

- Files: sửa `dialog.tsx`, `sheet.tsx`, `toast.tsx`, `native-select.tsx`; tạo `filter-bar.tsx`, `dock.tsx`; mục "Lớp phủ" và "Lọc" ở trang mẫu.
- Interfaces: produces `DialogContent` (`size`, `placement`, `closeLabel`), `DialogBody`, `SheetContent` (`side`, `closeLabel`), `SheetBody`; `FilterBar`, `FilterGroup` (`label`), `FilterActive`, `FilterToken` (`render`); `Dock`.
- Test that proves it: `gallery.spec.ts` mở hộp dài ở 320 × 568 và chữ 200%: tên hộp và nút đóng luôn thấy, chỉ `DialogBody` cuộn, focus đứng ở tên hộp, Esc trả focus về nút mở; mã của lớp phủ không nằm trong lần tải đầu của trang mẫu.
- Đóng ui-flow: có, cạnh `mau.html#lop-phu` và `danh-muc.html`. Skill audit: `better-accessibility`, `better-motion`, `better-layout`.
- Standards: `docs/ui.md`; `.claude/rules/features.md`.

### 7. Khung trang khách, ô nhập và dashboard

- Files: tạo `site-header.tsx`, `nav-panel.tsx`, `site-footer.tsx`, `notice.tsx`, `skip-link.tsx`, `shape-nav.tsx`, `disclosure.tsx`, `section.tsx`; sửa `page.tsx`, `field.tsx`, `input.tsx`, `textarea.tsx`, `input-group.tsx`, `empty.tsx`, `item.tsx`, `table.tsx`, `sidebar.tsx`, `dropdown-menu.tsx`, `card.tsx`, `frame.tsx`; viết lại `docs/product/design-system.md`; cập nhật `docs/ui.md`.
- Interfaces: produces tên trong bảng component của spec, mục 8.
- Test that proves it: `gallery.spec.ts` mở bảng Sản phẩm và hỏi đáp khi tắt JavaScript; `weight.spec.ts` của trang chủ dưới 200 KB, trang đăng nhập ghi số; `layout.spec.ts` và các e2e của dashboard còn xanh; test đếm component ở trang mẫu.
- Đóng ui-flow: có. Khung trang khách cạnh `index.html`, `mau.html#c-dau-trang`, `#c-hinh-loai`, `#c-o-dien`. Dashboard không có bản mẫu: so trước và sau, soát theo phần M3 cho desktop của spec. Skill audit: một lượt `better-interface`.
- Standards: `docs/ui.md`; `docs/forms.md`; `docs/tables.md`.

Phần này lớn nhất. Nếu một phiên không xong thì tách ở ranh giới sẵn có: khung trang khách trước, ô nhập và dashboard sau. Mỗi nửa có commit và audit riêng.

- Chuyển từ phần 3: `SubmitButton` cần một vùng `role="status"` nói đang gửi; audit thấy trình đọc màn hình không nghe gì.

## Thứ tự và phần chạy song song

Phần 1, 2, 3 làm lần lượt. Sau đó 4, 6 và 7 làm song song được vì khác tệp. Phần 5 chờ phần 4. `gallery.spec.ts` tách theo mục để không tranh một tệp.

## Risks

- **Phần 2 là bước nguy hiểm nhất**: đổi màu, phông và bỏ giao diện tối ở mọi trang cùng lúc. Kiểm bằng toàn bộ e2e và ảnh trước, sau của trang đăng nhập, dashboard.
- Chặng 1 và 2 đang sửa cùng `__root.tsx`, `vite.config.ts` và `pnpm-lock.yaml`. Rebase trước mỗi phần; xung đột ở `pnpm-lock.yaml` thì chạy lại `pnpm install`, không sửa tay.
- Lint class mới có thể báo nhầm chuỗi không phải class. Đã thấy hai chỗ báo nhầm: `middleware.ts:35` và `error-page.ts:9` trong `packages/core`. Giới hạn luật vào tệp `.tsx`.
- Nâng Tailwind hoặc `cn` có thể đổi `cn-tables.ts`. Test báo tệp cũ và ghi lệnh dựng lại.

## Review focus

1. Vòng focus của phần tử có hình cắt bên trong, trên nền mực và nền tông màu.
2. Chữ dài: tên món 80 ký tự, tên màu "Da nâu cánh gián", giá chín chữ số, ở 320px và chữ 200%.
3. Màn cảm ứng rộng (iPad nằm ngang) trong dashboard: vùng bấm phải về 44px trở lên.
4. Khách đổi màu khi ảnh mới chưa tải xong.
5. Component bị xóa mà một nhánh khác vừa bắt đầu dùng.
