# Spec: Chặng 4 — Bảng món, form món, tải ảnh, lịch sử

Status: approved (delegated by owner in CLAUDE.md on 2026-12-28/29; continues `docs/sdlc/2026-12-28-ban-1/spec.md` Stage 4)
Base: `19712fa`
Source: conversation 2027-01-01 + `docs/sdlc/2026-12-28-ban-1/spec.md`
Record: none

## Intent

> ok rồi, cứ continue công việc đi nhá, tắt tunnel và các cái cần đi cho đỡ tốn tài nguyên
>
> — owner, 2027-01-01

> 4. Bảng món, form món, tải ảnh, lịch sử.
>
> — `docs/sdlc/2026-12-28-ban-1/spec.md`, Stage 4 (Reqs 7, 8, 9, 10, 13, 14, 16)

Chặng 1–3 và đợt `ui-motion-cart` đã hoàn tất phần nền DB, đăng nhập/tài khoản/FAQs, tải ảnh API và toàn bộ storefront cho khách. Chặng 4 mở cho chủ shop và nhân viên trang quản trị sản phẩm đầy đủ trên `/dashboard/products`: tìm/lọc/sửa giá nhanh ngay trong bảng, tạo và sửa món (từ món đơn giản 1 cỡ 1 giá tới món nhiều màu nhiều cỡ khác giá), tải ảnh từng tệp qua `POST /dashboard/api/photos`, kiểm soát đăng/ẩn có chặn ảnh chưa tách nền lúc đăng, và xem/khôi phục lịch sử phiên bản với kiểm tra xung đột (`stale`).

**Ngoài phạm vi chặng 4:**

- Tách nền ảnh tự động, kéo khung crop trên UI tách nền (Chặng 5). Ở chặng 4, người sửa tải ảnh PNG đã tách nền sẵn hoặc ảnh thường; cột `box` giữ `null` hoặc giữ nguyên giá trị cũ nếu món đã có.
- Quản trị đợt giảm giá, phòng, showroom, cài đặt (Chặng 6).
- Bài viết / CMS Tiptap (Chặng 7).
- Xóa món khỏi DB (chỉ ẩn/hiện).
- Thêm loại hàng mới từ trang quản trị (dùng bảng `category` đã seed).

## Thứ có sẵn đã xem

- `packages/db/src/product.ts`: `productSchema`, `Box`, validate màu/cỡ/phiên bản/ảnh/duy nhất tên và biến thể, giá `>= 1.000`, `<= 2.000.000.000`, chia hết `1.000`, `tileScale` 10–100.
- `packages/db/src/products.server.ts`: `readProduct`, `createProduct`, `saveProduct`, `restoreProduct` (đã có transaction `repeatable read`, `splitSaved` giữ ổn định `colour.id`/`size.id`/`variant.id`, chặn đổi `slug` sau khi đã đăng, ghi `revision` đầy đủ).
- `packages/db/src/history.server.ts`: `createWithHistory`, `saveWithHistory`, `listRevisions`, `readRevision` (đã có khóa `for update` theo `version`, trả `"stale"` khi xung đột).
- `packages/db/src/photos.server.ts` & `apps/dashboard/src/routes/api/photos.ts` & `apps/dashboard/src/lib/photo-upload.server.ts`: endpoint `POST /dashboard/api/photos` đã chạy với middleware `staffRoute`, kiểm tra magic bytes, xoay EXIF, bỏ GPS, tạo WebP `400..2400`, từ chối HEIC (`422 { code: "heic" }`), quá cỡ (`413`), quá tải (`503`).
- `apps/dashboard/src/features/faqs/`: mẫu chuẩn cho bảng quản trị, `WorkDrawer`, `useWork`, `StaleNotice`, `NewerVersion`, `HistoryDialog`, `ConfirmDialog`, `FormError`.
- `apps/dashboard/src/lib/menu.ts` & `apps/dashboard/src/routes/_authed/index.tsx`: nơi thêm mục menu và thẻ lối tắt trên trang tổng quan.

## Requirements

- **R1 — Bảng sản phẩm, tìm lọc & sửa giá nhanh (`/dashboard/products`)**
  - Có mục `"Sản phẩm"` trong sidebar (`apps/dashboard/src/lib/menu.ts`, hiện cho cả `owner` và `staff`) và trên trang tổng quan (`/dashboard`).
  - Tìm kiếm không dấu theo tên, chất liệu (bắt buộc gấp `đ`/`Đ` thành `d` trước khi so sánh với `unaccent`, escape ký tự `%`, `_`, `\`) hoặc mã món `KL-0001` (chấp nhận có/không gạch nối hoặc chỉ số id, kiểm tra `<= 2_147_483_647` tránh tràn `int32`), lọc theo `category` và trạng thái (`all` | `published` | `draft` | `hidden`; quy ước ưu tiên hiển thị: `hiddenAt !== null` là `Đã ẩn`, còn lại `publishedAt !== null` là `Đã đăng`, còn lại là `Nháp`), phân trang 24 món/trang.
  - Mọi bộ lọc và trang nằm trên URL search params (`stripSearchParams`, `loaderDeps`).
  - Hiển thị mã món, ảnh thu nhỏ (`photoUrl(photo.id, Math.min(400, photo.width))` — không hardcode `-400.webp` vì ảnh hẹp hơn 400px sẽ 404), tên (bấm mở `/dashboard/products/$id`), loại, trạng thái, nhãn `"Đang giảm"` nếu có đợt giảm đang hoạt động (để người sửa không nhầm giá gốc `variant.price` với giá khuyến mãi trên storefront), và giá gốc:
    - Món **một giá** (mọi phiên bản chung một mức giá): sửa giá trực tiếp ngay trên dòng bảng (số nguyên đồng `>= 1.000`, `<= 2.000.000.000`, chia hết cho `1.000`), nhấn Enter hoặc nút Lưu gửi `updateProductPrices` kèm `version` hiện tại để cập nhật `price` cho mọi phiên bản mà vẫn giữ nguyên `stock` và `leadDays`; nếu `stale` báo `"Người khác vừa sửa mục này."` và không ghi đè.
    - Món **nhiều giá**: hiện `"Từ <giá>"` (tính cả phiên bản tạm hết vì là giá niêm yết gốc của món trong quản trị) kèm nút mở `WorkDrawer` bảng giá theo cỡ và màu để sửa từng phiên bản (khóa theo `variant.id`) và tình trạng hàng.
  - Menu dòng (`DropdownMenu`): `"Sửa món"`, `"Xem trên web"` (khi đang đăng & không ẩn), `"Đăng"` (khi là nháp & không ẩn), `"Ẩn"` / `"Hiện lại"`, `"Lịch sử"`.
  - **Proved by:** e2e `apps/web/e2e/products.spec.ts` tìm/lọc sản phẩm (gồm `KL-0001` và `đ`/`Đ`), sửa giá ngay trong bảng cho món 1 giá và qua drawer cho món nhiều giá, sau đó mở trang khách `/san-pham/<slug>` thấy giá mới ở lần tải kế tiếp.

### R2 — Form tạo và sửa món (`/dashboard/products/new` & `/dashboard/products/$id`)

- Các trường cố định theo giới hạn `productSchema`: tên (`<= 200` ký tự), đường dẫn (`slug`, tự sinh không dấu từ tên khi tạo mới và cho phép sửa khi là nháp — `toSlug` phải cắt dấu `-` đầu/cuối và xử lý chuỗi rỗng; khóa cố định khi đã đăng), loại hàng (`categoryId`), chất liệu (`material`, `<= 200` ký tự), mô tả (`description`, `<= 5.000` ký tự), thông số tự do (`specs`: tối đa 30 cặp `label`/`value`), cờ `customSize`, `bestSeller`, `wide`, `hanging`, cỡ món trong ô (`tileScale` 10–100, có nút chọn nhanh mức gợi ý theo loại hàng gồm cả fallback `100` cho loại `khac`).
- **Màu sắc (`colours`, tối đa 20):** thêm/sửa/xóa/sắp xếp lên-xuống màu (tên, mã hex `#rrggbb`, nhóm lọc `hue` hoặc để trống). Khi đổi tên một màu, form tự đồng bộ tên màu đó sang tất cả `variants` và `photos` đang tham chiếu theo tên.
- **Kích cỡ (`sizes`, 1–20):** mặc định tạo mới có 1 cỡ `"Tiêu chuẩn"` (rộng/sâu/cao 1–2.000 cm). Thêm/sửa/xóa/sắp xếp lên-xuống cỡ; đổi tên cỡ đồng bộ sang `variants`.
- **Chế độ đơn giản cho món 1 cỡ:** khi món có 1 cỡ và người sửa chưa mở bảng giá chi tiết, chỉ hiện 1 ô giá và 1 chọn tình trạng hàng (`in-stock` | `made-to-order` kèm `minDays`/`maxDays` 1–365 | `sold-out`) áp dụng chung cho mọi phiên bản (mỗi màu 1 phiên bản nếu có màu, hoặc 1 phiên bản `colour: null` nếu chưa có màu). Người sửa tạo món 1 cỡ không cần mở bảng ma trận biến thể.
- **Ma trận biến thể (màu × cỡ, 1–400):** mở ra khi cần (hoặc tự mở khi món có `> 1` cỡ hoặc các phiên bản khác giá/tình trạng hàng). Cho phép bật/tắt từng cặp màu × cỡ, sửa giá và tình trạng hàng riêng từng cặp.
- **Bảo vệ dữ liệu chưa lưu & phiên hết hạn (giữ đầy đủ an toàn như `WorkDrawer`):** dùng `useBlocker` kèm `AlertDialog` xác nhận bỏ thay đổi (tự cho phép điều hướng sau khi tạo món thành công sang `/dashboard/products/$id` trước/qua `onSuccess` bypass), bọc `UnsureContext` (phục vụ `StaleNotice` khi mất kết nối) và hiện `EndedNotice` (mở `/login` ở tab mới) nếu phiên hết hạn giữa chừng khi đang sửa.
- **Proved by:** e2e tạo món có 6 ảnh, 2 màu, 2 cỡ khác giá, đăng, mở `/san-pham/<slug>` đổi cỡ thấy giá đổi; e2e tạo món 1 cỡ chỉ dùng chế độ đơn giản không mở bảng giá.

### R3 — Tải ảnh và quản lý ảnh sản phẩm

- Tải từng tệp ảnh một yêu cầu `POST /dashboard/api/photos` bằng **binary raw body** (`File` / `Blob` / `Uint8Array`, **không** dùng `multipart/form-data` vì `readBody` đọc byte thô và `FormData` sẽ hỏng magic bytes), chấp nhận JPG, PNG, WebP, AVIF `<= 25 MB`.
- Hiện nhắc ngay trên vùng tải ảnh: `"Chụp riêng một món, nền trống, thấy đủ chân."`
- Ánh xạ đủ các mã lỗi từ `photo-upload.server.ts`: `heic` (`"Ảnh HEIC chưa dùng được. Hãy đổi sang JPG rồi tải lại."`), `too_large` (`413`), `too_many_pixels` (`422`), `too_slow` (`408`), `unsupported` (`422`), `broken` (`422`), `busy`/`unavailable` (`503`), `signed_out` (`401` — giữ nguyên state form và hiện `EndedNotice`), `403` CSRF, bỏ qua `499` aborted.
- Hiển thị xem trước `photoUrl(id, Math.min(400, width))` kèm nhãn `"Đã tách nền"` khi `transparent === true`.
- Với mỗi ảnh đã gắn (tối đa 60): chọn vai trò (`main` — tối đa 1 ảnh chính cho mỗi màu / hoặc 1 ảnh chính chung nếu `colour: null`; `extra`), gán vào màu (`colour`), sắp xếp lên/xuống, nhập chữ thay ảnh (`alt` bắt buộc không rỗng theo `line()`, tự điền mặc định theo `"<tên món> - <màu hoặc ảnh phụ>"` lúc vừa tải xong để lưu nháp không bị kẹt, cho phép sửa tùy ý), chỉnh điểm lấy nét `focusX`/`focusY` (0–100), giữ nguyên `box` khi round-trip (không làm mất khung crop của ảnh đã có), gỡ ảnh khỏi món (không xóa file vật lý).
- **Proved by:** unit test helper lỗi tải ảnh + e2e tải ảnh PNG trong suốt & JPEG phòng, gán màu/vai trò, đổi thứ tự, và gửi tệp HEIC giả/tệp hỏng xác nhận hiện đúng thông báo lỗi.

### R4 — Nháp, chặn đăng thiếu ảnh tách nền & ẩn/hiện (không xóa)

- Món mới tạo là **nháp** (`publishedAt: null`). Nút `"Lưu nháp"` cho phép lưu dù chưa có ảnh chính.
- **Đăng món** (`publishProduct` hoặc `saveAndPublishProduct` hoặc `createProduct(..., { publish: true })`): kiểm tra tuần tự (1) có ít nhất 1 biến thể, (2) có ít nhất 1 ảnh `role = 'main'` (trả `"no-main-photo"` nếu không có — giữ tương thích test `products.test.ts:248`), (3) trong các ảnh `main` phải có ít nhất 1 ảnh có `photo.transparent === true` (trả `"no-cutout-main-photo"` nếu chỉ có ảnh không trong suốt). Khi nhấn `"Đăng"` trên form đang có thay đổi chưa lưu (`isDirty`), lưu và đăng trong **một transaction** (`saveProduct(..., { publish: true })`) để tránh lệch version/lưu nửa chừng.
- `packages/db/scripts/import-sample.ts` truyền tùy chọn nội bộ `{ allowOpaqueMain: true }` để vẫn nhập được món mẫu chỉ có ảnh phòng; `apps/dashboard/src/features/products/server.ts` **tuyệt đối không** nhận cờ `allowOpaqueMain` từ client.
- Gọi `publishProduct` trên món đã đăng trả `"unchanged"`. Món nháp bị ẩn (`hiddenAt !== null`) vẫn cho phép hiện nhãn `"Đã ẩn"` và storefront trả 404.
- **Sửa món đang đăng:** vẫn bắt buộc còn ít nhất 1 biến thể và ít nhất 1 ảnh `main` (chấp nhận ảnh không trong suốt để món mẫu cũ vẫn sửa được), đồng thời giữ nguyên `slug`.
- Không có thao tác xóa món. **Ẩn/hiện** (`setProductHidden`) chỉ cập nhật `hiddenAt`, ghi `revision` (`hidden`/`shown`) và tăng `version`.
- **Proved by:** DB unit test trong `packages/db/src/__tests__/products.test.ts` + e2e từ chối đăng khi chỉ có ảnh không trong suốt, đăng thành công khi có ảnh chính PNG trong suốt, ẩn món rồi gọi `/san-pham/<slug>` trả 404, hiện lại trả 200.

### R5 — Lịch sử phiên bản & xử lý xung đột lưu đồng thời

- Mọi lần tạo, lưu, sửa giá nhanh, đăng, ẩn, hiện, khôi phục đều ghi 1 dòng `revision` (`entity = "product"`, `action` dùng đủ `"created" | "saved" | "published" | "hidden" | "shown" | "restored"` vốn đã có sẵn trong `packages/db/src/history.ts` và `revision_action_known`) trong cùng transaction với khóa `for update` trên `product.id` + `product.version`.
- `HistoryDialog` tái sử dụng khung từ `apps/dashboard/src/components/history-dialog.tsx`: `productHistoryQuery` đặt `staleTime: 0`, hiển thị ai, lúc nào, hành động, xem tóm tắt bản cũ (tên, chất liệu, màu, cỡ, biến thể giá/tình trạng, số ảnh) và nút `"Khôi phục"` tạo một phiên bản mới nhưng giữ nguyên `slug` hiện tại. Khi khôi phục từ `/dashboard/products/$id`, reload lại dữ liệu và `version` mới vào form (nếu form đang `isDirty`, hỏi xác nhận bỏ thay đổi đang gõ trước khi ghi đè state form).
- Lưu ý khác biệt kế thừa từ `packages/db/src/products.server.ts`: `ban-1` Req 9 nêu khôi phục tạo id mới, trong khi DB hiện tại giữ lại id bằng `overridingSystemValue()` (được test `products.test.ts:132` khẳng định để ảnh/đơn hàng tương lai giữ liên kết ổn định); Chặng 4 giữ nguyên hành vi hiện có của `products.server.ts`.
- Lưu dựa trên `version` cũ trả HTTP `409` `{ code: "stale" }`. Form và drawer giữ nguyên chữ đã gõ, hiện `StaleNotice` (`"Người khác vừa sửa mục này."`) và nút `"Xem bản mới"` (`NewerVersion`).
- **Proved by:** DB test + e2e hai trình duyệt cùng mở 1 món, lưu đè từ tab cũ thấy `StaleNotice`, giữ nguyên text đã nhập, xem bản mới rồi lưu lại được; e2e khôi phục bản cũ.

### R6 — Phân quyền, quy tắc chung & kiểm chứng

- Mọi server function của `apps/dashboard/src/features/products/functions.ts` phải qua `requireStaff` (được `tooling/__tests__/server-functions.test.ts` kiểm tra). Mọi trang dưới `/dashboard/products` có `Cache-Control: private, no-store` và `noindex`.
- Bọc mọi lời gọi DB bằng `orUnavailable`, kiểm tra input bằng Zod, server function chỉ trả mã lỗi (`code`), không trả câu văn.
- Cập nhật `isOneView` trong `apps/web/e2e/layout.spec.ts` để `/dashboard/products*` không bị ép vừa 1 màn hình `1280×720` như overview.
- Chụp ảnh so sánh `ui-flow` ở `1440px` và `390px` qua origin của `apps/web` (`http://localhost:3000/dashboard/products`, vì `/anh/` được `apps/web` phục vụ chứ `apps/dashboard:3001` không proxy `/anh/`) cạnh trang tham chiếu dashboard (`faqs`/`accounts`), rà soát một lượt `better-interface`, chạy `pnpm check`, `pnpm knip`, `pnpm test`, `apps/web/e2e/products.spec.ts`, `layout.spec.ts`, `unsaved.spec.ts`.

## Design

### Database (`packages/db`)

`packages/db/src/history.ts`, `schema.server.ts`, `0002_content.sql` và `history-dialog.tsx` **đã có sẵn** hành động `"published"` (`"Đăng"`), nên không cần migration SQL mới.

Mọi kiểu/schema chia sẻ cho client dashboard (như `AdminProductFilter`, `AdminProductRow`, `PhotoMeta`) đặt ở tệp **không phải `.server.ts`** (`packages/db/src/product.ts`, export `@workspace/db/product`) để tuân thủ `importProtection`.

Các hàm bổ sung trong `packages/db/src/products.server.ts`:

- `listCategories(db: Db)` — danh sách loại hàng sắp theo `position`.
- `listAdminProducts(db: Db, filter: AdminProductFilter)` — tìm không dấu (`đ`/`Đ` → `d` + `unaccent`, escape `%`/`_`/`\`) hoặc khớp mã `KL-xxxx`/id (`<= 2_147_483_647`), lọc `categoryId`, `status` (`all` | `published` | `draft` | `hidden`), trả tổng số dòng + danh sách 24 món kèm `minPrice`, `maxPrice`, `variantCount`, `hasActiveSale`, `mainPhoto` (`id`, `width`, `height`, `transparent`), `publishedAt`, `hiddenAt`, `version`.
- `readAdminProduct(db: Db | Tx, id: number)` — đọc đầy đủ món (giữ nguyên `productSchema` và `revision.data`) kèm map `photoMeta` (`Record<string, { width: number; height: number; transparent: boolean }>`) để form hiển thị `"Đã tách nền"` và URL thumbnail đúng cỡ.
- `createProduct(db, values, { userId, publish, allowOpaqueMain?: boolean })` — khi `publish`: kiểm tra `!hasMainPhoto` (`"no-main-photo"`) rồi kiểm tra có ảnh chính `transparent = true` (`"no-cutout-main-photo"`, trừ khi `allowOpaqueMain: true` từ `packages/db/scripts/import-sample.ts`).
- `saveProduct(db, id, version, values, userId, options?: { publish?: boolean })` — hỗ trợ lưu và đăng trong 1 transaction (`action: "published"` khi chuyển từ nháp sang đã đăng, vẫn giữ chặn `"no-main-photo"` và `"no-cutout-main-photo"`).
- `publishProduct(db, id, version, userId)` — nếu đã đăng trả `"unchanged"`; kiểm tra `variant >= 1`, `!hasMainPhoto` (`"no-main-photo"`), và có ảnh chính `transparent = true` (`"no-cutout-main-photo"`), set `publishedAt = now()`, ghi revision `"published"`.
- `setProductHidden(db, { id, version, isHidden }, userId)` — cập nhật `hiddenAt`, ghi revision `"hidden"` / `"shown"` (trả `"unchanged"` nếu trạng thái không đổi).
- `updateProductPrices(db, { id, version, mode, price?, variants? }, userId)` — cập nhật nhanh trong 1 transaction có khóa `version`: `mode: "all"` cập nhật `price` cho mọi phiên bản (giữ nguyên `stock`/`leadDays`); `mode: "variants"` cập nhật từng phiên bản theo `variant.id` thuộc đúng `productId`; ghi revision `"saved"` với snapshot `readSaved`.

### Dashboard feature (`apps/dashboard/src/features/products/`)

- `schemas.ts`: Zod schemas cho filter URL (`productsSearchSchema`), `updatePricesSchema`, `productFormSchema`, `productVersionSchema`, `adminProductRowSchema`.
- `slug.ts`: helper thuần `toSlug(name)` (không dấu, thay `đ`/`Đ` thành `d`, lowercase kebab-case) và `tileScalePresets` theo slug loại hàng (`sofa`, `ghe`, `ban`, `giuong`, `tu`, `den`).
- `server.ts`: gọi DB qua `orUnavailable`, ánh xạ `"stale"`, `"slug-taken"`, `"no-main-photo"`, `"no-cutout-main-photo"`, `"unreadable"`, `"unchanged"` sang `ApiError` kèm `status` và `code`.
- `functions.ts`: server functions bọc `requireStaff` + `.validator(...)` (không export builder thiếu handler).
- `queries.ts`: `queryOptions` & `mutationOptions` (`invalidateQueries` trong `onSettled`).
- `components/`:
  - `products-page.tsx`: thanh tìm/lọc, nút `"Thêm món"`, bảng desktop/mobile gọn (không viền/bóng thừa theo `docs/product/design-system.md`), sửa giá nhanh nội tuyến cho món 1 giá, phân trang.
  - `product-price-drawer.tsx`: `WorkDrawer` sửa bảng giá/tình trạng hàng cho món nhiều giá.
  - `product-form-page.tsx`: form trang đầy đủ cho `/products/new` và `/products/$id`, tích hợp `StaleNotice`, `NewerVersion`, `useBlocker`, thanh hành động (`Lưu nháp` / `Lưu thay đổi` / `Đăng` / `Ẩn` / `Lịch sử`).
  - `product-options-editor.tsx`: quản lý màu, cỡ, chế độ 1 giá đơn giản và ma trận biến thể màu × cỡ.
  - `product-photos-editor.tsx`: tải ảnh từng tệp tới `/dashboard/api/photos`, tiến độ/lỗi theo tệp, xem trước `/anh/<id>-400.webp`, badge `"Đã tách nền"`, vai trò, màu, sắp xếp, `alt`, điểm lấy nét.
  - `product-history-dialog.tsx`: `HistoryDialog` xem và khôi phục bản cũ.
  - `product-status.tsx`, `product-error.tsx`.
- Routes:
  - `apps/dashboard/src/routes/_authed/products.index.tsx`
  - `apps/dashboard/src/routes/_authed/products.new.tsx`
  - `apps/dashboard/src/routes/_authed/products.$id.tsx`

## Safe because

- Mọi thao tác ghi sản phẩm đều đi qua `saveWithHistory` / `createWithHistory` (`packages/db/src/history.server.ts`) với `SELECT ... FOR UPDATE` trên `(id, version)` nên hai người sửa đồng thời không thể ghi đè âm thầm.
- Ràng buộc dữ liệu kép (Zod + PostgreSQL `CHECK` / composite FK `(product_id, colour_id)` và `(product_id, size_id)`).
- Chặn đăng món thiếu ảnh chính tách nền nằm ở DB (`products.server.ts`), không chỉ ở nút trên UI.
- `POST /dashboard/api/photos` đã có `staffRoute`, giới hạn `6` yêu cầu song song, `25 MB`, `100 MP`, kiểm tra magic bytes bằng `sharp` và từ chối HEIC.
- **Lạm dụng có thể xảy ra:** khách gọi thẳng server function quản trị (bị `requireStaff` chặn `401/403`); nhân viên gửi tệp giả đuôi `.jpg` (bị magic bytes + `sharp` từ chối `422`); nhân viên gửi JSON biến thể trỏ màu/cỡ của món khác (bị Zod + composite FK chặn).

## Areas of concern

- `apps/dashboard/vite.config.ts` không proxy `/anh/**`, nên khi mở trực tiếp `:3001` thumbnail sẽ không tải; kiểm thử và sử dụng chuẩn qua origin của `apps/web` (`http://localhost:3000/dashboard/products`).
- `useBlocker` trên trang đầy đủ (`/products/new`, `/products/$id`) phải phối hợp tốt với điều hướng sang `/dashboard/products/$id` sau khi tạo món thành công.
- Bảng `/dashboard/products` có sửa giá nội tuyến cần đảm bảo không làm vỡ layout ở 390px và vẫn giữ quy tắc `docs/product/design-system.md` (không viền/bóng thừa ở trạng thái nghỉ).
- `ban-1` Req 9 nêu khôi phục tạo id mới, trong khi `products.server.ts` giữ id bằng `overridingSystemValue()` (được test `products.test.ts:132` khóa lại); giữ nguyên để không làm hỏng liên kết ảnh/đơn hàng tương lai.

## Fresh read

Understood as: Stage 4 adds the staff/owner product management section under `/dashboard/products` (searchable/filterable table with inline single-price edit and multi-price drawer, full-page create/edit form with simple 1-size mode and variant matrix, single-file binary photo upload via `POST /dashboard/api/photos`, draft/publish/hide lifecycle enforcing transparent main photo on publish, and revision history with optimistic concurrency via `version`), completing Stage 4 of `ban-1`. Points: 12, used: 12.

All 12 points from `SDLC Spec Reader (Stage 4)` were verified against the repo and applied above:

1. `"published"` already exists in `history.ts`, `schema.server.ts`, `0002_content.sql`, `history-dialog.tsx`, and `vi.json` — removed fallback/migration wording.
2. Thumbnails use `photoUrl(photo.id, Math.min(400, photo.width))` instead of hardcoded `-400.webp`.
3. Documented raw binary upload body (not `multipart/form-data`), full `photo-upload.server.ts` error codes, and `401` session-expiry handling preserving form state.
4. Added `UnsureContext`, `EndedNotice`, and `AlertDialog` discard guard on the full-page editor plus bypass for post-create redirect.
5. Preserved `"no-main-photo"` before `"no-cutout-main-photo"`, blocked `allowOpaqueMain` from client input, added `saveProduct(..., { publish: true })`, `"unchanged"` for already-published, and hidden-draft precedence.
6. Keyed multi-price updates by `variant.id`, preserved `stock`/`leadDays` on inline single-price edit, noted `<= 2_000_000_000`, added `"Đang giảm"` indicator, and clarified `"Từ <giá>"` includes sold-out base prices.
7. Added `productSchema` bounds, default non-empty `alt` on upload, `box` round-tripping, synchronous colour/size rename propagation, and `photoMeta` outside `product`.
8. Noted `toSlug` trimming hyphens/empty output and `khac` preset fallback `100`.
9. Noted `đ`/`Đ` folding, `LIKE` wildcard escaping, and `int32` overflow guard in `listAdminProducts`.
10. Noted updating `isOneView` in `apps/web/e2e/layout.spec.ts` and verifying thumbnails via `apps/web` origin.
11. Added `staleTime: 0` on `productHistoryQuery`, dirty-form confirmation before restore reload, and explicit note on `overridingSystemValue()`.
12. Placed shared client/server schemas in non-`.server.ts` `@workspace/db/product`.

What the spec adds to the request: keeps `"no-main-photo"` compatibility with existing DB tests, adds `"Đang giảm"` price-clarity indicator on base prices, and documents full-page safety parity with `WorkDrawer` (`UnsureContext`, `EndedNotice`, `AlertDialog`).
