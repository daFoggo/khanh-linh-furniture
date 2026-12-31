# Plan: Chặng 3, trang cho khách

Spec: [spec.md](spec.md). Record: none

## Global constraints

- Trang khách chỉ đọc hàng qua `packages/db/src/shop.server.ts`. Không route nào của `apps/web` nhập `products`, `faqs` hay `schema` của `@workspace/db`.
- Không thêm cột, bảng hay thư viện. Cần thì dừng và sửa plan trước.
- `apps/web` chỉ ghép component của `packages/ui`. Thiếu dáng nào thì thêm `variant` ở đó, trong một commit riêng.
- Chữ ở `messages/vi.json`; server function trả mã lỗi. Không có chữ "đặt hàng", "giỏ", "đơn của bạn".
- Giờ là tham số `now: Date` của mọi hàm có tính ngày, không hàm nào tự đọc đồng hồ.
- Trước mỗi commit: `pnpm check && pnpm knip && pnpm test`; đổi route hay server function thì thêm `pnpm test:e2e`.

## Tasks

B làm ngay. A làm một mình khi nhánh `soat-truoc-dot-3` đã vào `main`. C sau A. D, E, F song song sau C, mỗi phần một nhánh, một PR, một vòng review.

### A. Chỉ còn tiếng Việt

- Files: xóa `messages/en.json` ở hai app và `packages/core`, `LanguageSwitch` ở cả ba nơi, phần chọn ngôn ngữ trong `packages/core/src/request`, `rewrite` ở hai `router.tsx`, `project.inlang`; sửa mọi e2e sang chữ tiếng Việt; tài liệu, `.agents/skills` và `README.md` nói tới hai ngôn ngữ. Tạo `packages/core/src/request/old-address.ts` và `site-origin.ts`. `tooling/check-sdlc.ts` nhận `review-<phần>.md`, vì mỗi phần của chặng có review riêng.
- Interfaces: produces địa chỉ không tiền tố; `m.key()` giữ nguyên. `/vi/...` cũ chuyển vĩnh viễn (308) về địa chỉ mới, vì link đăng nhập đã được dùng.
  - Khác bản đầu của kế hoạch, sửa khi làm:
    - Chuyển địa chỉ nằm ở cửa vào chung của hai app (`createEntry`), không ở `routeRules` của Nitro: luật `/dashboard/vi/**` về `/dashboard/**` bị h3 lặng lẽ bỏ qua, vì nó tưởng là chuyển về chính nó.
    - Giữ Paraglide: `m.key()`, kiểm tên và tham số, chỉ gửi chữ trang dùng. Bỏ nó thì phải tự viết lại phần đó và sửa mọi component. Phần chọn ngôn ngữ của nó không còn dùng.
    - `/en/...` chưa từng có (tiếng Anh vốn không tiền tố) nên vẫn là 404.
- Test: `tooling/__tests__/messages.test.ts` đòi đúng một ngôn ngữ; `apps/web/e2e/language.spec.ts`: địa chỉ cũ về địa chỉ mới, giữ câu truy vấn, không ra khỏi web, không trang nào còn nút đổi ngôn ngữ.
- Yêu cầu 3. Standards: `docs/language-and-search.md`; skill `tanstart-base`.

### B. Đọc dữ liệu cho khách

- Files: tạo trong `packages/db/src/`: `shop.server.ts`, `shop.ts` (khuôn và hàm thuần dùng ở trình duyệt), `search.ts` (đọc câu tìm), `opening.ts` (ngày nhận hàng, giờ mở cửa); sửa `package.json` (exports `./shop`, `./shop-reader`, `./search`, `./opening`), `scripts/import-sample.ts` (`box` trọn ảnh cho 46 ảnh phụ nền trong, bỏ câu "Lúc đặt có ô ghi chú cho đội giao"), `docs/database.md`. Tên tệp đổi được nếu luật đặt tên của repo đòi.
- Interfaces: produces
  - `type Stock = "in-stock" | "made-to-order" | "sold-out"`; `type ShopFilter = { category?: string; bestSeller?: true; onSale?: true; hue?: Hue; price?: PriceRange; q?: string; sort?: "gia-tang" | "gia-giam"; page: number }`; `type PriceRange = { from: number; to?: number }`, đơn vị đồng, tính `from`, không tính `to`
  - `listProducts(db, filter, now): Promise<{ items: ShopCard[]; total: number; unfiltered: number; hues: { hue: Hue; count: number }[]; prices: { range: PriceRange; count: number }[] }>`. `count` là số món còn lại nếu bấm lựa chọn đó cùng bộ lọc còn lại. `page` quá cuối thì `items` rỗng và `total` đúng; việc chuyển trang là của route. 24 món một trang
  - `ShopCard`: `id`, `slug`, `name`, `material`, `category` (`slug`, `tint`), `wide`, `hanging`, `tileScale`, `photo` (ảnh chính của màu đang lọc hoặc màu đầu), `colours` (`id`, `name`, `hex`, `photo`), `price`, `oldPrice?`, `percent?`, `isFrom`, `isSoldOut`
  - `readShopProduct(db, slug, now): Promise<ShopProduct | undefined>`: thêm `code`, `description`, `specs`, `customSize`, `sizes`, `photos`, `variants` (`id`, `colourId`, `sizeId`, `price`, `oldPrice?`, `percent?`, `stock`, `leadDays?`), `related: ShopCard[]` (cùng loại, tối đa 4, không có chính nó)
  - `listProductsById(db, ids, now): Promise<ShopCard[]>` theo thứ tự của `ids`, tối đa 200; `listCategories(db)` kèm số món đang hiện và ảnh đại diện; `listRooms(db)`; `readRoom(db, slug | undefined, now)`: `undefined` là phòng đầu tiên; `listShopFaqs(db)`; `listShowrooms(db)`; `listSitemap(db)`
  - Thuần: `pickVariant(product, { colour?, size? })`; `priceRanges(prices: number[]): PriceRange[]`; `parseSearch(q): { words: string[]; synonym?: string[]; price?: PriceRange; onSale?: true }`; `arrival(now, policy): { from: Date; to: Date }`; `openState(now, policy): "open" | "closed" | "holiday"`; `zaloText(item, url): string`
  - Khác bản đầu của kế hoạch, sửa khi làm:
    - `parseSearch` trả thêm `synonym`: câu có từ đồng nghĩa thì tìm cả hai cách gọi. Chỉ thay từ thì món shop đặt tên "Đèn ngủ Mây" không tìm được bằng "đèn ngủ".
    - `price` của `parseSearch` lấy `to` là mức khách gõ cộng 1 đồng, vì `PriceRange` không tính `to` mà câu tìm tính cả hai đầu.
    - `ShopPhoto` có `colourId`, nên thẻ biết đang hiện màu nào; `zaloText` nhận `id` thay cho mã, vì `ShopCard` không có mã.
    - `readRoom` trả `products` (trong ảnh), `more` (gợi ý), `total` và `isFrom` của các món trong ảnh còn bán; `total` là `null` khi tạm hết cả.
    - `mainPhoto(photos, colourId)` trong `shop.ts` chọn ảnh chính cho cả thẻ lẫn `pickVariant`: ảnh của màu, rồi ảnh không gắn màu, rồi ảnh chính đầu tiên. Ảnh của màu không có phiên bản nào thì không được đọc ra.
    - Khoảng giá đọc theo hai bước. Bước một tách câu thành từ và gộp số với đơn vị thành khoản tiền (giá trị chính xác, làm tròn một lần ở cuối); số không đơn vị là số trần. Bước hai là một ngữ pháp ngắn: hướng rồi khoản tiền; khoản tiền rồi "trở lên", "trở xuống"; đầu thấp, "đến", "tới" hay "-", rồi khoản tiền. "không" đảo hướng ("không hơn", "không dưới").
    - Chữ nối ngay trước số ("giá", "tầm giá", "khoảng", "có giá") bỏ cùng khoảng giá; "giá sách" giữ nguyên. Từ nối phải đúng dấu hoặc không dấu: "đèn", "đen", "đên" không phải "đến".
    - Số trần ở đầu cao, và chữ số lẻ tách rời ("2 triệu 5"), chỉ nhận khi đứng cuối câu, vì sau giá hay có số chỗ ngồi. Đầu thấp là số trần từ 100 trở lên, đầu cao là triệu thì là nghìn ("từ 500 đến 2 triệu"), trừ khi đọc là triệu vẫn đúng thứ tự ("từ 100 đến 200 triệu"). Đầu thấp lớn hơn đầu cao, dưới 1.000 đồng (trừ đầu thấp là 0) hay quá cỡ số nguyên 32 bit thì không lọc giá.
    - `page` lạ là trang 1, `id` lạ thì bỏ qua, địa chỉ có ký tự rỗng thì không tìm thấy; không hàm nào ném lỗi.
    - `pickVariant` trả `variant`, `colour`, `size`, `sizes` (mỗi cỡ có `isSold` ở màu đang chọn) và `photos` của màu đó. Màu, cỡ không có phiên bản nào đã bị bỏ ngay khi đọc.
    - `prices` không có khoảng lạ đang bật trên địa chỉ: route thêm lựa chọn đó, số món của nó là `total`.
    - `listSitemap` không có `now`, nên không biết có món đang giảm hay không: phần C hỏi `listProducts` với `onSale`.
- Luật khó, viết test trước:
  - Còn bán gồm có sẵn và đặt làm. Món còn ít nhất một phiên bản còn bán thì mọi phép lọc, giá, "Từ" chỉ nhìn phiên bản còn bán; món tạm hết trọn thì nhìn mọi phiên bản.
  - `price` là giá thấp nhất trong các phiên bản khớp, `oldPrice` và `percent` của chính phiên bản đó. `isFrom` khi có hơn một giá.
  - Nổi bật: thứ tự loại, thứ tự món, `id`; đang lọc màu thì món có màu đầu tiên đúng nhóm đứng trước; tạm hết đứng cuối ở mọi cách sắp.
  - Tìm: cấu hình `simple` với `unaccent`; chữ có dấu trong câu phải khớp đúng dấu, trừ khi không món nào khớp; từ cuối khớp phần đầu của từ ở tên và loại, còn ở chất liệu và màu thì chỉ khi không có gì khác khớp ("ghe" không ra đồ gỗ ghép); khớp trọn từ đứng trước; tên nặng hơn loại, loại nặng hơn chất liệu và màu; mã món; bảng từ đồng nghĩa của prototype. Có khoảng giá trong câu thì xếp giá thấp trước, tính cả hai đầu ("dưới 5 triệu" lấy món đúng 5 triệu). Câu dài hơn 100 ký tự thì cắt; chỉ có dấu câu thì không ra gì.
- Test that proves it: `shop.test.ts` (mỗi hàm một ca món nháp, món ẩn, phòng ẩn, câu ẩn, showroom ẩn; đen tạm hết 4 triệu và trắng còn 6 triệu; món không màu; đợt giảm giá bắt đầu và hết hạn theo giờ Việt Nam; trang quá cuối; `version` không có trong kết quả), `search.test.ts` (đọc câu), `scripts/__tests__/search-sample.test.ts` (bảng câu tìm trên dữ liệu mẫu), `shop-pure.test.ts` (khoảng giá, `pickVariant`, `zaloText`), `opening.test.ts` (trước và sau giờ chốt, qua Chủ nhật, Tết, ngày nghỉ hằng năm), `shop-speed.test.ts` (1.000 món tạo sẵn, danh sách có lọc và tìm đều dưới 100 ms, lấy số giữa của 7 lần; in kế hoạch truy vấn khi hỏng; chạy sau các bài khác của gói và thử lại khi máy bận, vì nếu không nó đo máy chứ không đo câu truy vấn), `import-sample.test.ts`.
- Yêu cầu 5, 9 đến 12, 16, phần hàm của 7, 15, 17, 20, 21.
- Standards: `docs/database.md`; skill `supabase-postgres-best-practices`, `tanstart-base`.

### C. Khung, lỗi, máy tìm kiếm

- Files: `apps/web/src/routes/__root.tsx`, route bố cục `_shop.tsx`, `features/shell/`, `lib/seo.ts`, `routes/sitemap[.]xml.ts`, trang 404, 503; bỏ trang chỉ có tên shop và nút đăng nhập.
- Interfaces: consumes B; produces `ShopShell` (đầu trang, chân trang, menu), `publicPage` nhận thêm ảnh chia sẻ và dữ liệu cấu trúc, `shopErrors` (503 cho database ngừng và cho cài đặt thiếu).
- Test: `shell.spec.ts` (tắt JavaScript; đổi cài đặt; bàn phím và Escape của menu), `down.spec.ts` (ngắt và nối database), `seo.spec.ts`, `weight.spec.ts` cho trang danh mục.
- Cần A và phần 7a của nền giao diện. Yêu cầu 2, 4, 6, phần khung của 1 và 7.
- Khác bản đầu của kế hoạch, sửa khi làm:
  - Không có `shopErrors`. `readShell` ném `ApiError(503)` khi database ngừng, `ApiError(503, not-open)` khi thiếu cài đặt; màn báo lỗi chung của web chọn câu theo mã. Trang của khách đứng dưới `_shop` nên có sẵn cả hai.
  - `/danh-muc` có ngay ở phần C, bản nhỏ nhất: tiêu đề và hàng loại hàng. Phần D thêm món và bộ lọc. Trang chủ cũng là bản nhỏ nhất, phần F thay.
  - Địa chỉ chưa có trang đi qua route `_shop/$.tsx`: trả 404 trong khung. `features/shell/addresses.ts` giữ mọi địa chỉ của khung; phần D, E, F đổi từng dòng sang route thật khi thêm trang.
  - `packages/ui`: `Page` thêm `size="full"`, vì chưa có trang nào rộng bằng đầu trang.
  - Sitemap chỉ nêu trang đã mở: `/` và `/danh-muc`. Phần D, E, F thêm loại trang của mình vào `apps/web/src/lib/sitemap.server.ts` cùng lúc với trang; `listSitemap` ở `packages/db` đã đọc sẵn loại, phòng và món.
  - Thanh báo đầu trang không nêu tên thành phố: cài đặt chỉ có mức tiền, tên thành phố trong prototype là mẫu.

### D. Danh mục, tìm kiếm, đã lưu

- Files: `features/catalogue/`, `features/search/`, `features/saved/`; route `danh-muc.index`, `danh-muc.$loai`, `tim-kiem`, `da-luu`.
- Interfaces: consumes B, C, phần 4 và 6 của nền giao diện; produces `useSaved()` cho nút tim ở mọi nơi.
- Test: `catalogue.spec.ts`, `search.spec.ts`, `saved.spec.ts`. Yêu cầu 1, 4 đến 14.
- Khác bản đầu của kế hoạch, sửa khi làm:
  - Mã dùng chung của ba phần D, E, F nằm ngoài thư mục tính năng, trong một commit riêng (`dfeaabd`): thẻ món, giá, ảnh, nút tim ở `apps/web/src/components/`; `saved.ts`, `photo.ts`, `tone.ts`, `addresses.ts` ở `apps/web/src/lib/`. Không có `useSaved()` riêng cho nút tim: mọi nơi dùng `SaveButton`.
  - Lọc, sắp xếp và chuyển trang là liên kết và biểu mẫu GET, nên chạy cả khi không có JavaScript. Vì vậy ô sắp xếp là `NativeSelect`, có nút gửi khi JavaScript tắt.
  - Ngăn kéo lọc và hộp tìm chỉ tải khi bấm. Tải hỏng thì bộ lọc hiện ngay trên trang, kính lúp dẫn sang `/tim-kiem`.
  - Hộp tìm gợi ý sáu món. Bấm Enter thì sang trang kết quả và tiêu đề của trang nhận tiêu điểm.
  - `packages/db` thêm `listSizes(db, ids)`: `ShopCard` không có cỡ, mà trang đã lưu ghi cỡ của món. Trang đã lưu ghi cỡ đầu tiên và số cỡ khác.
  - Món đã lưu mà shop ẩn thì không hiện và không đếm, nhưng vẫn còn trong trình duyệt và trở lại khi shop hiện nó. Danh sách giữ tối đa 200 món.
  - Trang có bộ lọc vẫn cho máy tìm kiếm đọc, địa chỉ chính là trang không lọc. Loại chưa có món, trang tìm có câu tìm và trang đã lưu là `noindex`.
  - Sitemap nêu loại có món; `ban-chay` và `dang-giam` chỉ khi có món.

### E. Món, xem nhanh, Zalo

- Files: `features/product/`, `src/components/ask-on-zalo.tsx`, `src/components/shop-price.tsx`, route `san-pham.$mon`; `packages/ui`: `choice`, `product-gallery`, `dock`, `facts`.
- Interfaces: consumes B, C, phần 5 và 6 của nền giao diện; produces `AskOnZalo` cho F, `QuickView` cho D.
- Test: `product.spec.ts`, `zalo.spec.ts`. Yêu cầu 15 đến 18.
- Đã chọn khi làm:
  - `AskOnZalo` nằm ở `src/components`, không ở `features/zalo`: ba tính năng cùng dùng và nó không đọc dữ liệu. Nó nhận số Zalo, nội dung và mã món.
  - Lời "Đã chép…" hiện ngay dưới nút, không dùng toast: Zalo mở ở tab mới, nên lời phải còn đó khi khách quay lại. Đổi màu hay cỡ thì lời cũ mất.
  - Nội dung chép và địa chỉ chỉ nêu màu, cỡ khi món có thứ để chọn; cỡ "Tiêu chuẩn" không được nêu.
  - `Choice` không có `layout`; màu là chấm màu kèm tên, không phải ảnh nhỏ: tên đọc được, và không tải thêm ảnh.
  - `ProductGallery` không có nút Trước, Sau: vuốt và ảnh nhỏ đủ, như prototype. `Dock` chỉ có một dáng.
  - Đổi màu thì giá đổi ngay, ảnh cũ đứng lại tới khi ảnh mới vẽ được (`usePhotoReady`), không dùng Suspense vì ảnh không phải dữ liệu.
  - Tắt JavaScript thì màu và cỡ là form `GET` với nút "Xem lựa chọn này".
  - `Offer` cho máy đọc là phiên bản mặc định, đúng giá mà địa chỉ `canonical` hiện ra.
  - Món đã đăng luôn có ảnh chính (`createProduct` từ chối nếu thiếu), nên trang không có màn "chưa có ảnh".
  - `drawer.tsx` và `use-mobile.ts` chép nguyên từ nhánh `ngan-keo`, để rebase không đụng nhau.

### F. Trang chủ, phòng, hỗ trợ

- Files: `features/home/`, `features/rooms/`, `features/help/`; route `index`, `theo-phong.index`, `theo-phong.$phong`, `ho-tro`.
- Interfaces: consumes B, C, phần 4 và 7a của nền giao diện.
- Test: `home.spec.ts`, `rooms.spec.ts`, `help.spec.ts`. Yêu cầu 19 đến 21.

- Khác bản đầu của kế hoạch, sửa khi làm:
  - `features/shell/addresses.ts` chuyển sang `apps/web/src/lib/addresses.ts`, vì tính năng không được nhập nhau mà trang nào cũng cần địa chỉ. Thêm `room(slug)` và `product(slug)`.
  - `packages/db`: `ShopFilter.sort` thêm `giam-sau` (giảm nhiều nhất đứng trước), để trang chủ lấy ba món giảm sâu nhất bằng một câu truy vấn thay cho đọc hết các trang. Nó không có trên địa chỉ của danh mục. `days` của `marks.ts` được dùng chung.
  - `packages/ui`: thêm `Feature` (khối màu, khối ảnh, lời hứa có hình), `Item size="lg"` cho hàng món; `Page size="full"` có tên trang cỡ `text-heading`; câu trả lời trong `Disclosure` giữ dòng trống của người gõ.
  - Thẻ món, giá, ảnh, nút tim và danh sách đã lưu lấy nguyên từ `dfeaabd` của nhánh `danh-muc`. Thẻ chỉ có liên kết ở tên, nên trang chủ và trang phòng đưa `PhotoLink` (`apps/web/src/components/photo-link.tsx`) vào chỗ `quickView` để bấm được ảnh. Khi nhánh `mon` tới, thay `PhotoLink` bằng `QuickView` ở ba chỗ gọi rồi xóa nó. `ItemMedia` cỡ `photo` cũng dùng bản của `danh-muc`.
  - `ProductGrid columns={3}`: trên điện thoại món lẻ cuối cùng chiếm cả hàng.
  - Phông thay thế có thêm `ascent-override` và `descent-override` theo Allo, vì tên trang cỡ 48 px nhảy 5 px khi phông tới.
  - Các spec đổi trạng thái của shop chạy trên shop riêng (`e2e/helpers/own-shop.ts`: database và server của nó, cổng +7 đến +9), để không đụng spec khác.
  - Tám món bán chạy: tối đa bốn món rộng, còn lại hẹp, xếp kín hàng bốn cột. Món tạm hết không lên ô đầu trang và khối giảm giá.
  - Khối "Mua theo phòng" hiện ảnh của mọi phòng, bấm vào là sang trang phòng. Prototype đổi phòng tại chỗ và cần JavaScript; danh sách món, giá và tổng đã có ở trang phòng.
  - Trang phòng: nút "Hỏi cả N món qua Zalo" trong `features/rooms/components/room-page.tsx` là liên kết thường tới Zalo. Khi các nhánh gặp nhau, thay nó bằng `AskOnZalo` với `room.products`. Phòng chỉ có một món trong ảnh thì không có dòng tổng, vì nó lặp lại giá của món. Có món tạm hết thì dòng tổng ghi "N món còn hàng". Chưa có phòng nào thì `/theo-phong` mời xem tất cả sản phẩm và không được lập chỉ mục.
  - Trang hỗ trợ không có ảnh ngăn kéo, tay vịn và showroom của prototype: chưa có ảnh nào của shop đúng với lời. Hai mức bảo hành là hai khối màu. Không có câu hỏi, showroom hay mức bảo hành nào thì khối đó và hình dẫn tới nó biến mất. Ngày nhận hàng tính ở server.
  - Tên khối cuối là "Trước khi bạn mua", vì web không nhận đặt hàng.
  - `readShell` trả thêm `policy`, để `readHome` và `readRoomPage` không gọi `readShopSettings()` lần thứ hai (bỏ truy vấn trùng và tránh ghi hai dòng log 503 khi shop chưa mở).
  - Để giữ `/`, `/danh-muc`, `/theo-phong/<phòng>` và `/ho-tro` dưới 200 KB gzip: chuyển `productCode` sang `packages/db/src/marks.ts` (`product.ts` xuất lại) để `shop.ts` không kéo `productSchema` vào `apps/web`; thu hẹp `apps/web/src/styles.css` xuống `packages/ui/src/components` và `packages/ui/src/lib/tone.ts` (bỏ `cn-tables.ts` và các component không dùng của `ui`/`core`); thay `zod/mini` trên đường khách (`apps/web/src/env.ts`, `apps/web/src/routes/login.tsx`, `apps/web/src/features/rooms/schemas.ts`, `apps/web/src/lib/saved.ts`, `apps/web/src/lib/tone.ts`) bằng bộ kiểm chuẩn/thuần gọn để `zod/mini` chỉ tải ở `/login` và server.
  - Sau khi gộp D, E, F (hai đợt hoàn thiện giao diện Polish A và Polish B trên `chang-3`): bỏ `manualChunks` trong `apps/web/vite.config.ts` và thống nhất ngân sách tải `230 KB` gzip cho mọi trang khách (`apps/web/e2e/weight.spec.ts`, `docs/testing.md`); hoàn thiện khung (`SiteBrandName` có chấm 4 cánh cam, ô tìm kiếm từ `xl`, số điện thoại lớn ở chân trang), `ShapeNav` trải rộng, trang chủ (`display` h1, hero sản phẩm + 3 ô không lặp, khối giảm giá nền trắng trên vàng + burst xanh, khối Mua theo phòng bằng liên kết), danh mục (tiêu đề kiểu "8 mẫu sofa", nhịp lưới `tile-spans.ts`, Mua theo phòng cuối trang), trang Hỗ trợ (ảnh giao hàng, 3 ảnh cận chất liệu bảo hành, hình đổi trả, ảnh showroom cắt hình + thẻ showroom), trang món (chung một lưới, chọn màu bằng ảnh nhỏ, ảnh cận có chú thích + `mix-blend-multiply`, "Sofa khác" + trích `ShopPromises` dùng chung với trang chủ), trang phòng (ảnh và danh sách bằng chiều cao, ảnh nhỏ 64 px, dòng giao hàng, `ListFoot` dính ở điện thoại). Hồ sơ review hợp nhất về một tệp `review.md`.

Mỗi phần C đến F đóng `ui-flow`: so với trang tương ứng của prototype và dáng đã chốt ở [thay đổi giao diện sạch](../2026-12-29-giao-dien-sach/spec.md), có bảng `## Screens`.
Standards của C đến F: `.claude/rules/features.md`, `docs/ui.md`, `docs/data.md`; skill `ui-flow`, `shadcn`, `vercel-composition-patterns`, `better-writing`.

## Risks

- `useSaved`, `AskOnZalo`, `QuickView` được dùng chéo giữa D, E, F: route ghép chúng, tính năng không nhập nhau. D và E thống nhất tên ở bảng trên; phần nào xong trước thì vào `main` trước.
- Câu SQL của danh sách làm nhiều việc một lúc. Đo bằng 1.000 món trước khi thêm chỉ mục.
- Dáng dùng chung đang được đổi. C đến F bắt đầu sau khi thay đổi đó vào `main`.

## Review focus

1. Món nháp hay đã ẩn lọt qua một đường phụ: món cùng loại, ảnh đại diện của loại, tổng của phòng, đếm màu.
2. Giá trên thẻ khác giá ở trang món khi đợt giảm giá đổi lúc nửa đêm.
3. Địa chỉ lạ: `mau=xyz`, `gia=abc`, `gia=10-5`, `trang=0`, `trang=99999999999`.
4. Câu tìm chỉ có ký tự đặc biệt, hay có `:*`, `&`, `'`.
5. Món không màu, một cỡ, tên rất dài.
