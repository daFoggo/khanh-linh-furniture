# Spec: Chặng 6 — Đợt giảm giá, Cài đặt, Showroom, Phòng

Status: approved (owner delegated stage specs on 2026-12-28). Source: [Bản 1](../2026-12-28-ban-1/spec.md), Chặng 6. Record: none.

## Intent

> **Mục 9.** Món không xóa được, chỉ ẩn. Đường dẫn món và bài viết cố định từ lần đăng đầu. Phòng, bài viết, câu hỏi, showroom, đợt giảm giá cũng chỉ ẩn được, không xóa; ẩn đợt giảm giá là dừng ngay.

> **Mục 12.** Đợt giảm giá: chọn nhiều món, phần trăm 1–90 cho mọi phiên bản của món, ngày bắt đầu, ngày kết thúc (hết 23:59:59 giờ Việt Nam). Giá gốc không bị sửa. Giá bán làm tròn xuống 1.000đ. Món nằm trong hai đợt cùng lúc thì lấy giá thấp hơn. Hết hạn thì giá tự về như cũ, không cần tác vụ chạy nền. Proved by: test giá ở giây trước, đúng lúc và sau hạn; e2e giảm 12 món.

> **Mục 13.** Mỗi lần lưu món, đợt giảm giá, phòng, bài viết, câu hỏi, showroom hoặc cài đặt đều ghi lịch sử: ai, lúc nào, bản đầy đủ. Khôi phục là một lần lưu mới nên cũng hoàn tác được. Lịch sử cài đặt chỉ chủ shop xem và khôi phục được. Proved by: test sửa, khôi phục, khôi phục lần khôi phục, gồm màu, ảnh, chữ thay ảnh và điểm lấy nét.

> **Mục 14.** Người lưu dựa trên bản cũ bị từ chối với lời "Người khác vừa sửa mục này.", chữ đã gõ vẫn còn, có nút xem bản mới. Áp dụng cho mọi thứ ở mục 13. Proved by: e2e hai trình duyệt với món; test từng loại còn lại.

> **Mục 15.** Chủ shop sửa cài đặt có kiểm giá trị: phần trăm cọc, mức miễn phí giao, phí giao, ngày giao, giờ chốt, ngày nghỉ, bảo hành, đổi trả, giờ mở cửa, số Zalo, thông tin người bán. Mọi trang lấy số từ đây. Proved by: e2e đổi số ngày đổi trả, thấy đổi ở trang sản phẩm và hỗ trợ.

> **Mục 16.** Hai vai trò. Nhân viên: món, ảnh, đợt giảm giá, phòng, bài viết, câu hỏi, showroom, lịch sử và khôi phục của các mục đó. Chủ shop: thêm cài đặt và tài khoản. Khách không tự đăng ký được. Proved by: test gọi mọi server function của dashboard với khách, nhân viên, chủ shop; test đỏ khi một server function hay server route của dashboard thiếu `requireStaff` hoặc `requireOwner`, kể cả khi nó dùng `requireUser` của kit.

Chặng 6 hoàn thiện phần quản trị còn lại trước khi làm bài viết ở chặng 7: **Showroom**, **Đợt giảm giá**, **Phòng**, và **Cài đặt** (riêng chủ shop). Câu hỏi (`faq`) đã hoàn thiện từ trước ở `apps/dashboard/src/features/faqs/` theo đúng mục 9, 13, 14, 16; chặng này không thay đổi `faq` và không cần migration SQL mới vì toàn bộ bảng `showroom`, `promotion`, `promotion_product`, `room`, `room_product`, `setting`, `revision` cùng các ràng buộc CHECK/FK đã có sẵn trong `packages/db/src/schema.server.ts`.

Ngoài phạm vi chặng 6: bài viết (`post` — chặng 7), xóa cứng dữ liệu (mục 9 chỉ cho ẩn), tác vụ nền hủy khuyến mãi hết hạn (mục 12 tính động theo giờ Việt Nam).

## Requirements

1. **Showroom (`/dashboard/showrooms`, `requireStaff`).** Nhân viên và chủ shop thêm, sửa (`name`, `address`), đổi thứ tự (`up`/`down` có `pg_advisory_xact_lock(hashtext('showroom order'))`), ẩn/hiện lại (lặp cùng trạng thái trả `"unchanged"`, không tăng `version`), xem lịch sử và khôi phục showroom. Không có thao tác xóa. Showroom bị ẩn biến mất khỏi `/ho-tro`, `/` và `/san-pham/<slug>` (`ShopPromises`) ngay lần tải kế tiếp. Proved by: `packages/db/src/__tests__/showrooms.test.ts` (gồm cả test đổi thứ tự đồng thời), `apps/dashboard/src/features/showrooms/__tests__/functions.test.ts`, `apps/web/e2e/stage6.spec.ts`.
2. **Đợt giảm giá (`/dashboard/promotions`, `requireStaff`).** Chọn nhiều món (có thể lưu mảng rỗng `[]` khi chưa chọn món) qua query tùy chọn món nhẹ không phân trang `listPromotionProducts(db)` (tối đa mọi món kèm `id`, `code`, `name`, `categoryName`, `isHidden`, `isPublished`; món nháp/ẩn được gắn nhãn để người sửa biết, món đang gắn vẫn hiện để không bị mất khi sửa). Picker hỗ trợ tìm theo tên/mã/loại và nút chọn/bỏ chọn nhanh tất cả kết quả đang lọc (dễ chọn 12+ món). Phần trăm 1–90 áp cho mọi phiên bản; ngày bắt đầu/kết thúc theo giờ Việt Nam (`startsOn <= endsOn`). Thứ tự ưu tiên trạng thái: `Đã ẩn` (nếu `hiddenAt != null`), sau đó `Sắp chạy` (`today < startsOn`), `Hết hạn` (`today > endsOn`), còn lại `Đang chạy`. Ẩn đợt giảm giá dừng ngay trên `apps/web`; không sửa giá gốc; hết hạn tự về giá cũ; hai đợt trùng nhau lấy `max(percent)` (tương đương giá thấp nhất) và làm tròn xuống 1.000đ với sàn `greatest(1000, ...)` trong `sale-price.server.ts`. Xem lịch sử giải mã tên/mã món qua danh sách tùy chọn món đang tải. Proved by: `packages/db/src/__tests__/promotions.test.ts` (gồm race hai kết nối), `sale-price.test.ts`, `apps/dashboard/src/features/promotions/__tests__/functions.test.ts`, `apps/web/e2e/stage6.spec.ts` (giảm 12 món rồi ẩn).
3. **Phòng (`/dashboard/rooms`, `requireStaff`).** Thêm, sửa (`name`, `slug` tự sinh từ tên lúc tạo và cho phép sửa kèm cảnh báo link `/theo-phong/<old-slug>` sẽ đổi khi sửa phòng đang có, `photoId` tải qua `/dashboard/api/photos`, `alt`, `focusX`/`focusY` nhập số 0–100 kèm xem trước khung ảnh `object-position`, danh sách món theo thứ tự kèm cờ `inPhoto`: có trong ảnh / gợi ý thêm; cho phép phòng rỗng `[]`), đổi thứ tự (`up`/`down` có `pg_advisory_xact_lock(hashtext('room order'))`), ẩn/hiện lại (no-op `"unchanged"`), xem lịch sử (kèm tên/mã món từ danh sách tùy chọn món và kích thước ảnh qua `photoId`) và khôi phục. `listRoomsAdmin(db)` trả kèm `photo: { width, height, transparent }` để hiển thị không lệch khung. Trùng `slug` hoặc thiếu ảnh/món bị từ chối bằng mã lỗi sạch (`slug-taken`, `missing-photo`, `missing-product`) ở cả tạo, sửa và khôi phục, không 500. Phòng ẩn trả 404 ở `/theo-phong/<slug>`, và biến mất khỏi `/theo-phong` lẫn `/sitemap.xml`. Proved by: `packages/db/src/__tests__/rooms.test.ts` (gồm thứ tự + race + storefront `listRooms`/`readRoom`), `apps/dashboard/src/features/rooms/__tests__/functions.test.ts`, `apps/web/e2e/stage6.spec.ts`.
4. **Cài đặt (`/dashboard/settings`, `requireOwner`).** Chia 3 nhóm độc lập (`policy`, `seller`, `legal`) theo `settingSchemas` (`packages/db/src/settings.ts`). Mỗi hàm server (`getSettings`, `getSettingHistory`, `getOldSetting`, `updateSetting`, `restoreSetting`) dùng `requireOwner` và tra cứu `setting.id` trực tiếp từ `key` trong DB — client không bao giờ gửi `entityId` nên không thể đọc hay khôi phục lịch sử chéo giữa các khóa. Mở rộng kiểm tra dữ liệu: `holidays` nhận danh sách cách nhau bởi xuống dòng hoặc dấu phẩy (bỏ dòng trống, khử trùng), kiểm tra ngày thực hợp lệ (`dd/mm` hoặc `dd/mm/yyyy`, chặn `32/13`), `opensAt < closesAt` (cùng ngày). Khi một nhóm bị hỏng hoặc thiếu trong DB, `listSettingsAdmin` trả `{ unusable: SettingKey[] }` để báo rõ lỗi không thể sửa mù từ UI (tránh ghi đè mất dữ liệu gốc). Nhân viên không thấy mục `"Cài đặt"` trong menu và bị chặn 403 nếu gọi thẳng đường dẫn hoặc server function. Đổi `returnDays` (> 0; lưu ý `0` ẩn khối đổi trả) hiện ngay trên `/san-pham/<slug>`, `/ho-tro` và dấu `{tra}` trong FAQ. Proved by: `packages/db/src/__tests__/settings.test.ts`, `apps/dashboard/src/features/settings/__tests__/functions.test.ts` (nhân viên nhận 403 trên mọi hàm kể cả lịch sử/khôi phục), `tooling/__tests__/server-functions.test.ts`, `apps/web/e2e/stage6.spec.ts`.
5. **Lịch sử & hoàn tác (Mục 13) và xung đột phiên bản (Mục 14).** Mọi lần tạo, sửa, ẩn, hiện lại và khôi phục của showroom, đợt giảm giá, phòng, cài đặt đều ghi `revision` với **đúng cấu trúc JSON v1** của `packages/db/scripts/import-sample.ts` (đã khử trùng `productIds` / `products` theo `productId` để khớp đúng hàng DB khi khôi phục). Lưu dựa trên `version` cũ bị từ chối `409 { code: "stale" }`, giao diện giữ nguyên chữ đã gõ, hiện `StaleNotice` và nút `Xem bản mới`. Proved by: test stale (kể cả race hai kết nối cho `promotion`), test khôi phục và khôi phục lần khôi phục trong cả 4 tệp test `packages/db/src/__tests__/`.
6. **Phân quyền toàn bộ dashboard (Mục 16).** `tooling/__tests__/server-functions.test.ts` xanh với mọi server function mới; test từng feature gọi với khách (`redirect /login`), nhân viên, chủ shop và trạng thái `unavailable` (`503`). Proved by: `pnpm test`.

## Design

- **Database (`packages/db`, không migration mới):**
  - Export thêm `./showrooms`, `./promotions`, `./rooms` trong `packages/db/package.json`; mở rộng `packages/db/src/settings.server.ts` (giữ nguyên `readSettings`).
  - Export types `Showroom`, `Room`, `Promotion` từ `packages/db/src/content.ts`; export `settingKeys`, `SettingKey`, `settingKeySchema` từ `packages/db/src/settings.ts`.
  - Bổ sung refine kiểm tra ngày thực của `holidays` và `opensAt < closesAt` trong `packages/db/src/settings.ts` (cũng kiểm tra không phá dữ liệu mẫu `import-sample.ts`).
  - Khử trùng `productIds` (promotion) và `products` theo `productId` (room, giữ lần xuất hiện đầu) trước khi ghi DB và ghi `revision.data`.
  - Bắt mã lỗi Postgres theo `error.cause.constraint` (cùng mẫu `isSlugTaken` trong `products.server.ts`):
    - `room_slug_unique` -> `"slug-taken"`
    - `room_photo_id_photo_id_fk` -> `"missing-photo"`
    - `room_product_product_id_product_id_fk` -> `"missing-product"`
    - `promotion_product_product_id_product_id_fk` -> `"missing-product"`
      Áp dụng cho cả tạo, sửa và khôi phục (`restoreRoom` / `restorePromotion`).
  - Đổi thứ tự `showroom` và `room` dùng `pg_advisory_xact_lock(hashtext(...))` giống `faqs.server.ts`.
  - Ngày hiện tại của Việt Nam tính bằng `Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(now)`.
  - `listPromotionProducts(db)` (tái dùng chung cho cả picker của `promotion` và `room`, export từ `./promotions` hoặc `./shop` — chọn export từ `./promotions` để giữ thay đổi nhỏ gọn): trả `{ id, code, name, categoryName, isHidden, isPublished }[]`.
- **Dashboard (`apps/dashboard`):**
  - Menu (`apps/dashboard/src/lib/menu.ts`): thêm `/promotions`, `/rooms`, `/showrooms` (staff & owner) và `/settings` (`isForOwner: true`).
  - 4 feature mới theo đúng kiến trúc `faqs`/`accounts`: `schemas.ts` -> `server.ts` -> `functions.ts` -> `queries.ts` -> `components/*` -> route `apps/dashboard/src/routes/_authed/*.tsx`.
  - Dùng lại `WorkDrawer`, `HistoryDialog`, `StaleNotice`/`NewerVersion`, `ConfirmDialog`, `FormError`, `EndedNotice` (quản lý state `hasEnded` nội bộ trong form phòng khi `/dashboard/api/photos` trả 401, tương tự `product-form-page.tsx`), `useWork`, `useAppForm`, `readAgain`, `finish`.
  - Không dùng `useEffect`, tuân thủ `react/jsx-no-literals` (mọi chuỗi ở `apps/dashboard/messages/vi.json`, dấu thanh hiện đại, không trùng key).
  - Route `/dashboard/settings` tải dữ liệu bằng `settingsQuery` (chạy qua `requireOwner`), đúng mẫu `accounts.tsx`.
  - **Vệ sinh e2e (`apps/web/e2e/stage6.spec.ts`):** khôi phục `returnDays` gốc trong `finally`; tạo showroom/phòng/đợt giảm giá mới với nhãn riêng và ẩn lại (hoặc khôi phục) trong `finally` để không ảnh hưởng các test khác.
- **Giao diện đối chiếu:** Dashboard không có bản tương ứng trong `prototype/`; bám sát bố cục, khoảng cách và component của `faqs.tsx` và `accounts.tsx`. Chụp và kiểm ảnh ở `1440px` và `390px` trước khi viết e2e.

## Safe because

- Toàn bộ bảng, FK composite, `version` và CHECK constraint (`promotion_percent`, `promotion_dates_in_order`, `room_focus`, `revision_entity_known`, `revision_action_known`) đã tồn tại và đang chạy thật trên Postgres 18.
- Cơ chế tính giá giảm theo giờ Việt Nam và `max(percent)` đã được kiểm trong `packages/db/src/__tests__/sale-price.test.ts`.
- **Ai có thể lạm dụng:**
  - Khách gọi thẳng server function -> bị chặn redirect `/login` bởi `requireStaff` / `requireOwner`.
  - Nhân viên gọi thẳng server function cài đặt hoặc lịch sử/khôi phục cài đặt -> bị chặn `403 { code: "role_required", fields: ["owner"] }` bởi `requireOwner`.
  - Gửi `entityId` giả để xem/khôi phục lịch sử khóa cài đặt khác -> không thể vì API chỉ nhận `key: SettingKey`, server tự tra `setting.id` từ `key`.
  - Gửi payload sai định dạng (phần trăm ngoài 1–90, ngày kết thúc trước ngày bắt đầu, ngày nghỉ `32/13`, `opensAt >= closesAt`, `returnDays` âm, `productId` không tồn tại, `slug` trùng) -> bị chặn bởi Zod + DB CHECK + bắt lỗi theo `constraint`.
  - Hai người sửa cùng lúc -> bị chặn bởi `saveWithHistory` (`SELECT ... FOR UPDATE` + so khớp `version`), trả `409 { code: "stale" }`.
- `unproven` (sẽ chứng minh trong chặng này): hành vi e2e đầy đủ của 4 trang mới, chọn và giảm 12 món thực tế trên storefront, đổi `returnDays` cập nhật ở `/san-pham/<slug>` và `/ho-tro`, nhân viên bị chặn 403 trên `/dashboard/settings`, race hai kết nối cho `promotion`, `room` và `showroom`.

## Areas of concern

- `setting` bảng có 3 khóa (`policy`, `seller`, `legal`) được seed sẵn trong `import-sample.ts`. Nếu DB thiếu khóa hoặc hỏng, `listSettingsAdmin` trả `{ unusable: SettingKey[] }` để hiển thị lỗi rõ mà không ghi đè mù.
- `room` tải ảnh qua `/dashboard/api/photos` hiện có (`staffRoute`). Uploader phải giữ `hasEnded` state cục bộ và hiện `<EndedNotice />` trên `401`.
- `promotion` có thể chọn 12+ món nên picker cần ô lọc theo tên/mã/loại và nút chọn/bỏ chọn nhanh tất cả kết quả đang lọc.
- `holidays` trong `policy` nhập bằng ô văn bản nhiều dòng hoặc dấu phẩy, parse và bỏ dòng trống/khử trùng trước khi validate Zod.

## Fresh read

Understood as: Chặng 6 hoàn thiện 4 màn quản trị còn lại (Showroom, Đợt giảm giá, Phòng cho staff/owner; Cài đặt chia 3 nhóm cho owner) trên schema Postgres sẵn có (không migration mới), theo mẫu `faqs`/`accounts` với `version`, lịch sử JSON v1 và ẩn thay cho xóa. Points: 10, used: 10.

- Point 1 (Sửa đánh số blockquote bị Prettier đổi): fixed — dùng `> **Mục X.**`.
- Point 2 (Query tùy chọn món không phân trang cho picker): fixed — chốt `listPromotionProducts(db)` dùng chung.
- Point 3 (Hiển thị tên/mã món trong lịch sử và kích thước ảnh phòng): fixed — giải mã qua danh sách tùy chọn món và trả `photo: { width, height, transparent }` từ `listRoomsAdmin`.
- Point 4 (Ràng buộc `(key, id)` của `setting` và hành vi khi row hỏng): fixed — server tự tra `setting.id` từ `key`, khóa sửa mù khi `{ unusable }`.
- Point 5 (So khớp chính xác `constraint` cho `23505`/`23503` cả lúc restore): fixed — ghi rõ 4 tên constraint từ `0000_init.sql`.
- Point 6 (`EndedContext` của `WorkDrawer` không export): fixed — dùng state `hasEnded` cục bộ và `<EndedNotice />` như `product-form-page.tsx`.
- Point 7 (Edge cases: `holidays`, `opensAt < closesAt`, mảng rỗng, dedup `revision.data`, ưu tiên trạng thái promotion, no-op `"unchanged"`): fixed.
- Point 8 (UX `room.slug` và `focusX`/`focusY`): fixed — tự sinh từ tên lúc tạo, cảnh báo khi đổi slug phòng đang có, ô số 0–100 kèm xem trước `object-position`.
- Point 9 (Hệ quả storefront & vệ sinh e2e): fixed — ghi rõ `/`, `/san-pham/<slug>`, `/theo-phong`, `/sitemap.xml`, `returnDays = 0`, `{tra}`, và dọn dữ liệu trong `finally`.
- Point 10 (Sàn `1.000đ` của `salePrice` và test đồng thời thứ tự `showroom`/`room`): fixed.
- Differences from Bản 1: none; bổ sung thêm kiểm tra ngày thực cho `holidays` và `opensAt < closesAt` (mục 15 yêu cầu "có kiểm giá trị").
