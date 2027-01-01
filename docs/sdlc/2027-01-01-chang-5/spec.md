# Spec: Chặng 5 — Tách nền ảnh sản phẩm

Status: approved (chủ dự án ủy quyền duyệt spec từng chặng ngày 28/12/2026 và chốt "propose it and do it" ngày 29/12/2026). Base: `e8f15d9`.

## Intent

> continue
> — chủ dự án, sau khi chặng 4 (`chang-4`, PR #25) merge vào `main` ngày 01/01/2027.

Yêu cầu gốc từ [spec Bản 1](../2026-12-28-ban-1/spec.md):

> 11. Tách nền: người sửa kéo khung quanh món, bấm "Tách nền", xem kết quả trên nền thật của web rồi chọn dùng, làm lại, hoặc tải PNG đã tách sẵn. Máy không tự dùng kết quả khi chưa ai xem. Khung món đồ tính tự động từ vùng không trong suốt, để mọi món đứng cùng đường nền. Ảnh thêm (trong phòng, cận cảnh) không cần tách. Màn tải ảnh nhắc: "Chụp riêng một món, nền trống, thấy đủ chân." Proved by: test khung tính từ ảnh trong suốt; thử với ảnh mẫu trong `prototype/` (chủ dự án chọn ngày 28/12/2026, thay cho 20 ảnh thật của shop), ghi số ảnh dùng được ngay.

> **Tách nền.** Một hàm nhận ảnh và khung, trả ảnh trong suốt. Cách làm chọn ở chặng 5 trên ảnh mẫu của prototype, theo thứ tự: BiRefNet qua Cloudflare Images, rồi mô hình chạy trên PC. Tải PNG tách sẵn luôn dùng được, nên không cách nào đạt thì shop vẫn đăng được món.

Ở chặng 4, nhân viên đã tải được ảnh gốc, gán vai trò chính/thêm, màu, thứ tự, nhưng chưa tách nền được ngay trong trang quản trị và khung `box` (đường nền) chưa được tính tự động từ vùng không trong suốt. Chặng 5 hoàn thiện luồng tách nền có người duyệt: kéo khung → tách nền (qua dịch vụ `CUTOUT_URL` có thể trỏ Cloudflare Images BiRefNet hoặc sidecar BiRefNet chạy trên PC) → xem trước trên đúng nền thật `bg-tone` và `<Cutout>` của web → chọn **Dùng ảnh này**, **Làm lại** hoặc **Tải PNG tách sẵn** (cũng tự tính `box` và xem trước trước khi áp dụng).

Ngoài phạm vi chặng 5:

- Nhúng mô hình AI (`onnxruntime-node`) trực tiếp vào image `apps/dashboard` (Alpine musl không chạy được `onnxruntime-node`, và BiRefNet lite tốn ~12 GB RAM).
- Tự động đăng ký `workers.dev` subdomain hoặc triển khai Worker trả phí trên tài khoản Cloudflare của chủ dự án khi chưa có đồng ý.
- Tự động áp dụng ảnh tách nền khi chưa có người xem và bấm xác nhận.
- Backfill `product_photo.box` cho ảnh trong suốt đã lưu từ chặng 4 (không đổi schema bảng `photo`).
- Tự động xóa ảnh gốc hoặc ảnh tách nền cũ khỏi `DATA_DIR` (lịch sử bản 1 còn dùng).

## Requirements

1. **Tính khung món đồ tự động (`computeAlphaBox`).** Hàm `computeAlphaBox(bytes)` trong `packages/db/src/photos.server.ts`:
   - Mở ảnh với `{ failOn: "error", limitInputPixels: maxPixels }`, gọi `.autoOrient().toColourspace("srgb").ensureAlpha().extractChannel("alpha").raw().toBuffer({ resolveWithObject: true })` (tự chuẩn hóa PNG 16-bit, grayscale+alpha, palette `tRNS` về kênh alpha 8-bit).
   - Quét điểm ảnh: coi ảnh là **không trong suốt** (trả `null`) nếu không có điểm nào có `alpha < 255` (tránh coi ảnh nhiễu `alpha = 254` là trong suốt, đồng thời dùng ngưỡng `alpha <= 240` cho ít nhất một điểm trong suốt để loại bỏ nhiễu 1-pixel `alpha = 254` khi kiểm `cutoutPhoto` — chi tiết ở mục 3).
   - Tìm khung bao sát nhất các điểm có `alpha > 15` (bỏ qua rìa mờ); nếu không có điểm nào `> 15` thì quay về `alpha > 0`; nếu vẫn rỗng (trong suốt hoàn toàn) thì trả `null`.
   - Quy đổi pixel sang phần nghìn bằng `Math.floor` cho cạnh trái/trên và `Math.ceil` cho cạnh phải/dưới (không cắt mất chân/mép món đồ), giới hạn trong `0 <= x <= 999`, `0 <= y <= 999`, `1 <= width <= 1000 - x`, `1 <= height <= 1000 - y`.
   - `boxSchema` được export từ `packages/db/src/product.ts` và thêm `z.refine(({ x, y, width, height }) => x + width <= 1000 && y + height <= 1000, { error: "box-out-of-bounds" })` (đã kiểm 30/30 `box` mẫu trong `prototype/` đều hợp lệ).
     **Proved by:** unit test `packages/db/src/__tests__/photos.test.ts` (ảnh giữa, lệch góc, 1px, viền mờ `alpha <= 15`, chỉ có điểm mờ, EXIF xoay, đặc hoàn toàn, rỗng hoàn toàn, PNG nhiễu `alpha = 254` một pixel) và kiểm `boxSchema` từ chối tọa độ vượt `1000`, số âm, số thập phân.

2. **Tự động trả `box` khi tải PNG/WebP trong suốt (`storePhoto` & `POST /dashboard/api/photos`).**
   - `storePhoto(db, dataDir, bytes)` trả thêm `box: Box | null` (`null` nếu `!transparent`). Không thêm cột vào bảng `photo` để giữ migration chặng 5 bằng 0.
   - Cả ảnh mới lẫn ảnh trùng băm SHA-256 đã có trong DB đều chạy `computeAlphaBox(bytes)` **bên trong `inTurn(...)`** (không vượt semaphore `maxRunning = 2` khi tải lặp ảnh lớn).
   - `createPhotoUploadHandler` trả `{ id, width, height, transparent, box }` trong JSON `201`.
   - Trong `ProductPhotosEditor`, ảnh tải lên có `transparent === true && box !== null` tự lưu `box` và hiển thị bằng `<Cutout>` ngay; nếu `transparent === true && box === null` thì fallback về `<Photo>` và không tự đặt `role: "main"` như ảnh tách nền hợp lệ.
     **Proved by:** unit test `packages/db/src/__tests__/photos.test.ts` (ảnh mới, ảnh trùng SHA-256, ảnh đặc `box: null`, ảnh trong suốt rỗng `box: null`), `apps/dashboard/src/lib/__tests__/photo-upload.server.test.ts`, và e2e `apps/web/e2e/cutout.spec.ts`.

3. **Hàm cắt khung và tách nền trong `packages/db`.**
   - `readOriginalPhoto(dataDir, photoId)` kiểm nghiêm `/^[0-9a-f]{32}$/` trước khi đụng đĩa (chống traversal), đọc tệp gốc `originals/<id>`, trả `null` nếu thiếu hoặc sai định dạng.
   - `cropPhoto(bytes, crop)` kiểm `crop` hợp lệ qua `boxSchema`, mở với `{ failOn: "error", limitInputPixels: maxPixels }`, gọi `.autoOrient().toColourspace("srgb")`, quy đổi `crop` sang pixel nguyên nằm trong biên ảnh đã xoay (`left`, `top`, `width >= 1`, `height >= 1`), cắt và thu nhỏ vừa `2048x2048` (`withoutEnlargement: true`), xuất PNG.
   - `cutoutPhoto(db, dataDir, { photoId, crop, removeBackground, signal })`:
     1. Kiểm `photoId` hợp lệ (`/^[0-9a-f]{32}$/`), tra bảng `photo` và đọc tệp gốc → `{ error: "not-found" }` nếu thiếu.
     2. Kiểm `signal?.aborted` trước `inTurn`, trước `removeBackground`, và trước `storePhoto` (ném `DOMException("aborted", "AbortError")` để không tốn quota provider hay ghi tệp mồ côi).
     3. Chạy `cropPhoto` bên trong `inTurn`, rồi **nhả slot trước khi gọi `removeBackground`** để lời gọi HTTP không chặn nén ảnh khác.
     4. Gọi `removeBackground(croppedPng, signal)`; lỗi provider (trừ abort) trả `{ error: "cutout-failed" }`.
     5. Kiểm kết quả provider **trước khi ghi DB/đĩa**: kiểm loại tệp, kích thước `<= maxPhotoBytes`, `sharp.stats()` + `computeAlphaBox` (phải có ít nhất một pixel `alpha <= 240` và `box !== null`). Tệp lỗi/quá cỡ/không hợp lệ trả `{ error: "cutout-failed" }`; tệp đặc hoặc chỉ có nhiễu `alpha >= 241` trả `{ error: "cutout-opaque" }` mà **không để lại dòng DB hay tệp mồ côi**.
     6. Chỉ khi hợp lệ mới gọi `storePhoto(db, dataDir, resultBytes)` và trả `{ id, width, height, transparent: true, box }`.
        **Proved by:** unit test `packages/db/src/__tests__/photos.test.ts` (`readOriginalPhoto` chặn traversal, `cropPhoto` xử lý EXIF/ảnh nhỏ, `cutoutPhoto` đường dẫn thành công, `inTurn` được nhả trước `removeBackground`, abort trước/trong provider, thiếu ảnh `not-found`, provider trả đặc `cutout-opaque` không ghi DB/đĩa, provider trả tệp hỏng/quá cỡ `cutout-failed`).

4. **Endpoint tách nền `POST /dashboard/api/photo-cutout` và cấu hình dịch vụ rời.**
   - Bảo vệ bởi `staffRoute` (nằm trong danh sách route có kiểm của `tooling/__tests__/server-functions.test.ts`).
   - Đọc hai biến môi trường tùy chọn ở `apps/dashboard/src/env.server.ts`: `CUTOUT_URL` (`http`/`https`, sai định dạng thì báo lỗi lúc khởi động) và `CUTOUT_TOKEN` (tùy chọn). Để trống thì app khởi động bình thường và endpoint trả `503 { code: "not_configured" }`.
   - `createHttpCutoutRemover({ url, token, timeoutMs = 45_000 })` gửi `POST` PNG thô với `Content-Type: image/png` (và `Authorization: Bearer <token>` nếu có), `redirect: "error"` (chống rò token hoặc SSRF qua redirect), kết hợp `AbortSignal.timeout(timeoutMs)` với `signal` của request bằng `AbortSignal.any`, đọc body phản hồi tối đa `maxPhotoBytes`. Mọi mã HTTP khác `2xx`, redirect, timeout hoặc vượt quá `maxPhotoBytes` đều coi là lỗi (`cutout-failed`).
   - `createCutoutHandler` luôn gắn `Cache-Control: private, no-store`, giới hạn `maxInFlight = 2` (`503 busy`), đọc JSON body tối đa `16 KB` / `10s` (`413 too_large`, `408 too_slow`, `499` khi abort), kiểm JSON + `{ photoId, crop }` bằng Zod (`400 invalid_crop`), ánh xạ lỗi (`404 not_found`, `422 cutout_opaque`, `502 cutout_failed`, `499` khi client ngắt kết nối). Mọi lỗi bất ngờ được log qua `logError("route", request, error)` và trả `502 cutout_failed`.
   - `docs/cutout.md` ghi rõ cả 2 cách triển khai cùng giao thức `POST` PNG → `200 image/png`: (1) Cloudflare Worker dùng `env.IMAGES.input(req.body).transform({ segment: "foreground" }).output({ format: "image/png" })` (BiRefNet, 5.000 ảnh miễn phí/tháng, cần đăng ký `workers.dev` trước); (2) Sidecar Node trên PC chạy `onnx-community/BiRefNet_lite-ONNX` (MIT, offline). Ghi rõ khuyến nghị dùng HTTPS khi `CUTOUT_URL` nằm ngoài mạng nội bộ.
     **Proved by:** unit test `apps/dashboard/src/lib/__tests__/cutout.server.test.ts` (đủ các mã `200`, `400`, `404`, `408`, `413`, `422`, `499`, `502`, `503 busy`, `503 not_configured`, `Cache-Control`, header `Authorization`, `redirect: "error"`, phản hồi quá `maxPhotoBytes`, malformed JSON), `tooling/__tests__/server-functions.test.ts`, và e2e kiểm `401` khi chưa đăng nhập.

5. **Khung kéo cắt tương tác `CropFrame` (`packages/ui`).**
   - Logic thuần `packages/ui/src/lib/crop.ts`: `MIN_CROP_SIZE = 50`, `clampCrop`, `moveCrop`, `resizeCrop` cho 4 góc `"nw" | "ne" | "sw" | "se"` (làm tròn số nguyên, chặn `NaN`/giá trị âm, giữ kích thước tối thiểu khi kéo vượt góc đối diện, không vượt `0..1000`).
   - Component `CropFrame` (`packages/ui/src/components/crop-frame.tsx`): nhận `src`, `width`, `height`, `alt`, `value`, `onChange`, `labels`, `disabled`. Hiển thị ảnh (từ URL `/anh/<id>-<width>.webp` cỡ phù hợp `<= 1200`) trong khung tỷ lệ gốc trên `bg-tone` (giữ chỗ tránh CLS), phủ mờ vùng ngoài khung cắt (`bg-foreground/50`), viền `border-primary`, lưới chia ba nhẹ, 4 tay nắm góc có vùng chạm thoải mái (`touch-none`), kéo thả bằng Pointer Capture để di chuyển khung hoặc đổi cỡ góc.
   - Bàn phím & ARIA: vùng khung cắt (`role="group"` với `aria-label` từ `labels.frame`) có `tabIndex={0}` để dùng `Arrow*` (±10‰) / `Shift+Arrow*` (±50‰) **di chuyển** khung; 4 tay nắm góc là nút tương tác dùng `Arrow*` (±10‰) / `Shift+Arrow*` (±50‰) **đổi cỡ** đúng góc đó. Tuân thủ `outtrue/semantic-tokens-only`, không cảnh báo Tailwind.
     **Proved by:** unit test `packages/ui/src/lib/__tests__/crop.test.ts`, ảnh chụp `ui-flow` 1440px & 390px, và e2e `cutout.spec.ts` (gồm thao tác bàn phím).

6. **Ngăn kéo tách nền `ProductCutoutDrawer` và tích hợp `ProductPhotosEditor`.**
   - Màn tải ảnh giữ nguyên dòng nhắc `"Chụp riêng một món, nền trống, thấy đủ chân."`. Ảnh thêm không bắt buộc tách.
   - Mỗi dòng ảnh trong `ProductPhotosEditor` có nút `"Tách nền"` (trừ khi form đang bị khóa) mở `ProductCutoutDrawer` (`WorkDrawer size="lg"`). Khi ảnh đã là bản tách nền, người sửa vẫn mở được để tải PNG khác thay thế hoặc tách lại.
   - `ProductCutoutDrawer`:
     - Dùng `AbortController` cho request tách nền đang chạy; đóng ngăn kéo hoặc bấm `"Hủy"` khi đang tách sẽ hủy request (`controller.abort()`), bỏ qua phản hồi cũ nếu đã đổi dòng ảnh, và `isBusy` chỉ khóa nút gửi chính chứ không chặn người dùng hủy tác vụ treo.
     - **Bước 1 (Kéo khung):** `<CropFrame>` khởi tạo `{ x: 50, y: 50, width: 900, height: 900 }` trên URL `/anh/<id>-<w>.webp` (với `w = Math.min(1200, ...)` từ `photoWidths`); nút chính `"Tách nền"` gọi `POST /dashboard/api/photo-cutout`; nút phụ `"Tải PNG tách sẵn"` tải tệp qua `/dashboard/api/photos`, kiểm `transparent && box !== null` (từ chối ảnh đặc/rỗng với lời báo rõ ràng, không làm mất `result` cũ nếu đang ở bước 2). Nếu `POST` trả `401` thì gọi `onSessionEnded()` để hiện `EndedNotice`.
     - **Bước 2 (Xem trước trên nền thật):** hiển thị kết quả trong `<ProductTileMedia align={hanging ? "top" : "bottom"}>` + `<Cutout frame={result.box} scale={safeTileScale} />` (trong đó `safeTileScale` là số nguyên hợp lệ `10..100`, fallback `100` nếu ô form đang rỗng/lỗi). Ba hành động:
       - `"Dùng ảnh này"` (nút chính): chỉ cập nhật **đúng dòng ảnh theo `key`** trong draft (thay `photoId`, cập nhật `photoMeta` và `box`, giữ nguyên `alt`/`focusX`/`focusY`/`colourKey`/vị trí; nếu nhóm `colourKey` đó chưa có ảnh chính nào thì tự đặt `role: "main"`). Thay đổi chỉ nằm trong draft đến khi người sửa bấm lưu sản phẩm.
       - `"Làm lại"` (nút phụ): xóa `result`, quay lại Bước 1 và giữ nguyên `crop` trước đó.
       - `"Tải PNG tách sẵn"` (nút phụ): mở hộp chọn tệp; nếu tải tệp mới hợp lệ thì thay `result` xem trước, nếu lỗi/không trong suốt thì giữ nguyên `result` hiện tại kèm thông báo lỗi.
     - Đóng, hủy, bấm Escape hoặc bấm nền ngoài **không bao giờ** tự áp dụng kết quả vào draft; khi `result !== null`, `isDirty` là `true` để `WorkDrawer` hỏi xác nhận bỏ.
   - `ProductPhotosEditor` hiển thị badge `"Đã tách nền"` khi `meta?.transparent && item.box !== null`, và thu nhỏ bằng `<Cutout>` (fallback `<Photo>` khi thiếu `box`).
     **Proved by:** ảnh chụp `ui-flow` 1440px & 390px và e2e `apps/web/e2e/cutout.spec.ts` (dùng `apps/web/e2e/helpers/fake-cutout-server.mjs` chạy kèm Playwright để không phụ thuộc Cloudflare Worker thật).

7. **Thử nghiệm thực tế trên 20 ảnh mẫu `prototype/` (yêu cầu 11).**
   - **Thử ưu tiên 1 (BiRefNet qua Cloudflare Images):** Đã dựng Worker mẫu bằng `cf init` với `IMAGES: bindings.images({ dev: { remote: true } })`, xác thực bằng tài khoản `cf` hiện có. Lệnh `cf dev` báo lỗi API Cloudflare **`10063`**: tài khoản chưa đăng ký subdomain `workers.dev` (`https://dash.cloudflare.com/d602ab2838f583ea0d4335833bbeaed8/workers/onboarding`). `cf zones list` trả 0 tên miền; `cf images stats` trả `403` (`5403`); Workers AI `bria/rmbg-3.0` tính phí `$0.018/ảnh`. Không tự đăng ký `workers.dev` thay chủ dự án.
   - **Thử ưu tiên 2 (BiRefNet chạy trên PC — `onnx-community/BiRefNet_lite-ONNX`, giấy phép MIT, `@huggingface/transformers@4.4.0`, `dtype=fp32`, Node `26.15.1` trên Windows 11 / 31 GB RAM):** Chạy thực tế trên 20 ảnh phòng trong `prototype/design/img/sp/*-p0-1600.webp` (đủ 6 loại: 3 bàn, 2 đèn, 5 ghế, 2 giường, 4 tủ/tab, 4 sofa), cắt khung giả lập thao tác nhân viên trước khi tách nền (crop boxes lưu cùng kết quả JSON `local-results.json` và 2 ảnh contact sheet `local-cutouts-tone.jpg`, `local-cutouts-dark.jpg` trong thư mục scratch của phiên).
   - **Hiệu năng đo được:** tải model `8.5s` (`604 MB` RSS), trung bình `~6.5s/ảnh` trên CPU PC, **RAM đỉnh `12.17 GB`** (xác nhận lý do không nhúng trực tiếp vào container `dashboard`).
   - **Kết quả kiểm tra bằng mắt:** **`5/20` ảnh (25%) dùng được ngay**, **`8/20` (40%) cần chỉnh nhẹ**, **`7/20` (35%) chưa đạt**:

| #   | Ảnh mẫu (`prototype/design/img/sp/*-p0-1600.webp`) | Crop (‰ `x,y,w,h`) | Thời gian | Đánh giá       | Ghi chú kiểm tra mắt (`#f5f4f0` & `#2b303a`)                    |
| --- | -------------------------------------------------- | ------------------ | --------- | -------------- | --------------------------------------------------------------- |
| 1   | `ban-an-tron`                                      | `160,380,580,580`  | 6852ms    | Chưa đạt       | Giữ lại 2 ghế ăn đứng cạnh và cốc trên bàn                      |
| 2   | `ban-goc`                                          | `160,260,720,740`  | 6533ms    | Cần chỉnh      | Cạnh sạch, chân đẹp; giữ sách và bình nước trên mặt bàn         |
| 3   | `ban-tra-doi`                                      | `0,350,550,580`    | 6718ms    | Cần chỉnh      | Tách sạch nền tường/thảm; giữ chậu cây, chân đèn, sách dưới gầm |
| 4   | `den-dong`                                         | `210,120,280,520`  | 6481ms    | Chưa đạt       | Giữ lại tranh sau đèn và phần mặt bàn bên dưới                  |
| 5   | `den-tha`                                          | `720,0,220,360`    | 6423ms    | Dùng được ngay | Tách rất sạch chao đèn và dây treo mảnh                         |
| 6   | `ghe-canh`                                         | `150,320,520,620`  | 6427ms    | Dùng được ngay | Sắc nét từng chân gỗ, không viền trắng                          |
| 7   | `ghe-da-xoay`                                      | `370,150,590,810`  | 6450ms    | Dùng được ngay | Giữ trọn chân xoay mảnh, tách nền cực sạch                      |
| 8   | `ghe-dan`                                          | `560,420,410,540`  | 6589ms    | Chưa đạt       | Giữ nửa cạnh bàn tròn đứng sát bên trái khung cắt               |
| 9   | `ghe-nhung-cam`                                    | `0,400,380,540`    | 6468ms    | Chưa đạt       | Giữ góc mặt bàn và chân bàn bên phải khung cắt                  |
| 10  | `ghe-xanh-reu`                                     | `620,420,380,500`  | 6426ms    | Cần chỉnh      | Ghế sạch; sót 1 mảnh nhỏ chân bàn gỗ phía sau bên trái          |
| 11  | `giuong-go`                                        | `40,360,960,580`   | 6491ms    | Cần chỉnh      | Tách sạch giường; giữ bàn nhỏ sát trái và đôi dép dưới gầm      |
| 12  | `giuong-xam`                                       | `440,100,560,780`  | 6539ms    | Chưa đạt       | Mất thân/khung giường xám, chỉ còn gối và chăn                  |
| 13  | `ke-tivi`                                          | `100,400,800,580`  | 6478ms    | Cần chỉnh      | Cạnh tủ và 5 chân rất sạch; giữ đồ decor/gương/ly trên mặt tủ   |
| 14  | `tab`                                              | `130,440,380,530`  | 6511ms    | Cần chỉnh      | Cạnh tủ và chân sạch; giữ chồng sách trên mặt tủ                |
| 15  | `tu-dai`                                           | `80,420,840,570`   | 6389ms    | Cần chỉnh      | Tủ sạch; giữ một phần gương tròn góc phải và tượng trên nóc     |
| 16  | `tu-vay`                                           | `320,340,520,660`  | 6491ms    | Cần chỉnh      | Cạnh tủ đẹp; giữ chai lọ/sách trên nóc tủ                       |
| 17  | `sofa-ba`                                          | `50,360,900,500`   | 6574ms    | Chưa đạt       | Mất phần đáy/chân sofa, giữ dải gỗ/bóng lạ dưới gầm             |
| 18  | `sofa-da-bo`                                       | `0,460,980,480`    | 6565ms    | Chưa đạt       | Mất tay phải & phần góc phải sofa                               |
| 19  | `sofa-goc`                                         | `20,340,960,580`   | 6477ms    | Dùng được ngay | Tách cực sạch cả 4 chân gỗ và nệm góc chữ L                     |
| 20  | `sofa-vang`                                        | `250,450,730,490`  | 6360ms    | Dùng được ngay | Tách hoàn hảo, chân gỗ sắc nét, không viền trắng                |

**Proved by:** bảng thử nghiệm thực tế ở trên (cùng `local-results.json`, `local-cutouts-tone.jpg`, `local-cutouts-dark.jpg`).

## Safe because

- Endpoint tách nền `POST /dashboard/api/photo-cutout` đứng sau `staffRoute` (tự kiểm phiên và vai trò trong DB mỗi request) và nằm trong danh sách route được `tooling/__tests__/server-functions.test.ts` quét AST.
- `readOriginalPhoto` chặn path traversal bằng regex `/^[0-9a-f]{32}$/`.
- `createHttpCutoutRemover` dùng `redirect: "error"`, timeout `45s`, và giới hạn body trả về `maxPhotoBytes`; `createCutoutHandler` giới hạn `maxInFlight = 2` và kiểm abort trước khi tốn quota provider hay ghi DB/đĩa.
- `cutoutPhoto` kiểm tính hợp lệ & độ trong suốt **trước** khi gọi `storePhoto`, không để lại rác DB/đĩa khi provider trả ảnh đặc hoặc lỗi.
- `ProductCutoutDrawer` giữ kết quả trong state tạm, chỉ cập nhật `draft` khi người sửa bấm `"Dùng ảnh này"`, và hủy request `fetch` khi đóng/chuyển.

## Areas of concern

- **Ai có thể lạm dụng:** Khách/tài khoản bị khóa gọi `POST /dashboard/api/photo-cutout` (chặn bởi `staffRoute` `401`); nhân viên gửi đồng loạt nhiều yêu cầu gây nghẽn (chặn bởi `maxInFlight = 2` → `503 busy`); provider trả redirect/tệp độc hại/quá cỡ (chặn bởi `redirect: "error"`, `maxPhotoBytes` và kiểm `sharp`).
- **Tài khoản Cloudflare chưa đăng ký `workers.dev`:** Hiện mới kiểm được BiRefNet trên PC (`onnx-community/BiRefNet_lite-ONNX`); khi chủ dự án đăng ký `workers.dev` và triển khai Worker mẫu trong `docs/cutout.md`, cần chạy lại 20 ảnh trên `env.IMAGES` để so chất lượng với bản PC.
- **Tải PNG tách sẵn trong `ProductCutoutDrawer`:** vẫn đi qua `/dashboard/api/photos` nên nếu nhân viên vô tình tải ảnh JPG/PNG đặc ở nút này thì ảnh vẫn được lưu vào `originals/` (chỉ bị client từ chối dùng cho bước xem trước). Chấp nhận ở bản 1 để không nhân đôi API upload; sẽ cải tiến nếu thực tế gây rác dung lượng.

## Fresh read

Understood as: Chặng 5 thêm luồng tách nền có người duyệt gồm `computeAlphaBox` + siết `boxSchema` + `storePhoto` trả `box`, `readOriginalPhoto`/`cropPhoto`/`cutoutPhoto`, `POST /dashboard/api/photo-cutout` gọi dịch vụ rời `CUTOUT_URL`, `CropFrame` trong `packages/ui`, `ProductCutoutDrawer` xem trước trên `bg-tone`/`<Cutout>`, và bảng thử 20 ảnh mẫu `prototype/`.
Points: 16, used: 16.

- Điểm 1–2 (`computeAlphaBox` ngưỡng alpha, `alpha = 254`, `floor`/`ceil`, `srgb`, `limitInputPixels`, `failOn: "error"`): đã chốt rõ trong mục 1.
- Điểm 3 (cột DB `box` & backfill chặng 4): đã chốt không đổi schema bảng `photo`, không backfill chặng 4 (ghi rõ ngoài phạm vi).
- Điểm 4 (`storePhoto` chạy `computeAlphaBox` cho ảnh trùng bên trong `inTurn`): đã chốt trong mục 2.
- Điểm 5 (`transparent: true && box: null` fallback `<Photo>` và không tự gán `main`): đã chốt trong mục 2 & 6.
- Điểm 6 (`cropPhoto` giới hạn pixel, `boxSchema`, `srgb`, `maxPhotoBytes`): đã chốt trong mục 3.
- Điểm 7 (`cutoutPhoto` kiểm trong suốt trước `storePhoto` tránh ghi rác DB/đĩa): đã chốt trong mục 3.
- Điểm 8 (kiểm `signal?.aborted`, ánh xạ lỗi `storePhoto`, kiểm regex `photoId` trước DB): đã chốt trong mục 3.
- Điểm 9 (tách lại ảnh đã tách): đã chốt trong mục 6 (giữ mở được để thay thế/tách lại).
- Điểm 10 (`redirect: "error"`, HTTP error status, khuyến nghị HTTPS, fail fast env): đã chốt trong mục 4.
- Điểm 11 (`413`, `408`, `400` JSON hỏng, timeout `502`, `logError`): đã chốt trong mục 4; rate limit theo từng user giữ ghi chú nhỏ ở `maxInFlight = 2` vì shop có tối đa 10 người sửa nội bộ.
- Điểm 12 (`CropFrame` URL `/anh/<id>-<w>.webp`, giữ chỗ CLS, `role="group"` + 4 nút góc bàn phím, clamp/inverted drag): đã chốt trong mục 5.
- Điểm 13 (`AbortController` hủy khi đóng, `EndedNotice` khi `401`, bỏ qua response cũ, xử lý `503 not_configured` qua thông báo lỗi rõ ràng): đã chốt trong mục 6.
- Điểm 14 (tải ảnh đặc qua nút tải PNG tách sẵn được ghi rõ ở `Areas of concern`; lỗi upload ở Bước 2 giữ nguyên `result` cũ; `safeTileScale` fallback `100`): đã chốt trong mục 6.
- Điểm 15 (thay đúng dòng theo `key`, giữ `alt`/`focus`/`colourKey`, cùng quy tắc `main` cho `colourKey === null`, điều kiện badge `"Đã tách nền"` = `transparent && box !== null`, chỉ lưu draft): đã chốt trong mục 6.
- Điểm 16 (bổ sung test chi tiết trong `Proved by:`, `fake-cutout-server.mjs` cho e2e, cột Crop + runtime version cho bảng 20 ảnh): đã chốt trong mục 1–7.
