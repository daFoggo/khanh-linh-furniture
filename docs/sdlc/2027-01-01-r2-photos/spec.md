# Spec: Kho ảnh trên Cloudflare R2

Status: approved (owner delegated stage specs on 2026-12-28). Source: chủ dự án, 01/01/2027. Record: none.

## Intent

> Việc 2: Chuyển lưu trữ ảnh sang Cloudflare R2 (nhánh riêng `r2-photos` từ `main`, SDLC Lane M risky) [...]
> Bucket R2 đã tạo sẵn: `khanh-linh-furniture` (APAC, Standard, `jurisdiction: default`, **`r2.dev` đang `enabled: false`** — giữ nguyên private để `originals/<id>` không bao giờ lộ ra internet).
> Giữ nguyên URL ảnh cố định `/anh/<id>-<width>.webp` [...] và giữ nguyên CSP `default-src 'self'` [...]
> Tạo `packages/db/src/photo-store.server.ts` (export `./photo-store` trong `packages/db/package.json`) chỉ dùng Node built-ins [...] + `fetch` — **không thêm dependency npm mới và tuyệt đối không import `sharp` hay `drizzle-orm`** [...]
> Giao diện `PhotoStore`: `putOriginal(id, bytes)`, `readOriginal(id)`, `putPhoto(file, bytes)`, `readPhoto(file)`, `statPhoto(file)` với chặn traversal chặt [...]
> `localPhotoStore(dataDir)` giữ nguyên fallback đọc/ghi đĩa để CI, `pnpm test`, Playwright e2e và Docker `check-image.sh` chạy offline bình thường.
> Báo lỗi `Invalid environment variables` ngay lúc khởi động nếu cấu hình R2 bị thiếu một phần hoặc không có cả R2 lẫn `DATA_DIR`; khi đủ 4 biến R2 thì ưu tiên R2 hơn `DATA_DIR`.
> Đồng bộ toàn bộ ảnh hiện có trong `.data/originals` và `.data/photos` lên bucket `khanh-linh-furniture` và verify round-trip thật

Ảnh đang nằm trên đĩa của một máy. Chuyển chúng sang R2 để ảnh không mất theo máy và hai app không phải chung một ổ đĩa; khách và người sửa không thấy gì khác. Ngoài phạm vi: tên miền riêng cho bucket, CDN, xóa ảnh, sao lưu bucket, tệp script đồng bộ trong repo (chỉ chạy một lần, vì chưa có máy chạy thật nào giữ ảnh).

## Requirements

1. `PhotoStore` có `putOriginal(id, bytes)`, `readOriginal(id)`, `putPhoto(file, bytes)`, `readPhoto(file)`, `statPhoto(file)`. Hai hàm đọc trả `Uint8Array` hoặc `null` khi không có; `statPhoto` trả `{ size }` hoặc `null`. `id` phải khớp `/^[0-9a-f]{32}$/`, `file` phải qua `isPhotoFile`: đọc tên sai trả `null`, ghi tên sai thì ném lỗi, và cả hai không chạm đĩa hay mạng. Proved by: `photo-store.test.ts`, chạy cùng một bộ test cho cả hai kho.
2. `r2PhotoStore` ký AWS Signature V4 bằng `node:crypto`, `region = "auto"`, `service = "s3"`, địa chỉ mặc định `https://<accountId>.r2.cloudflarestorage.com`, khóa `originals/<id>` và `photos/<file>`. Ảnh đã đổi cỡ ghi kèm `Content-Type: image/webp` và `Cache-Control: public, max-age=31536000, immutable`. Proved by: test với máy chủ S3 giả tự tính lại chữ ký từ yêu cầu nhận được và trả 403 khi lệch; một phép so với ví dụ chữ ký công bố của AWS; và một lượt ghi, đọc thật trên bucket.
3. Khi đọc, `NoSuchKey` (và 404 của `HEAD`) là "không có"; mọi kết quả khác ngoài thành công, kể cả `NoSuchBucket`, hết hạn chờ và mất mạng, đều ném lỗi, để khách nhận lỗi máy chủ chứ không phải 404. Khi ghi, mọi kết quả không thành công đều ném lỗi, kể cả 404, nên không có dòng `photo` nào thiếu tệp. Hạn chờ tính cả lúc đọc thân: 10 giây cho đọc, 120 giây cho ghi. Lỗi hết hạn không mang tên `AbortError`, vì `cutout.server.ts` coi tên đó là người dùng đã rời đi. Lỗi và log không chứa khóa, chữ ký hay header `Authorization`. Proved by: `photo-store.test.ts` (403, 500, máy chủ không trả lời); `serve-photo.server.test.ts`: lỗi không kèm `Cache-Control` vĩnh viễn.
4. `readPhotoStore()` thay `readDataDir()`: đủ `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` thì dùng R2, kể cả khi có `DATA_DIR`; không có biến R2 nào thì dùng `DATA_DIR`; có một phần, hoặc không có gì, thì báo `Invalid environment variables` và tên biến thiếu ngay khi nạp `env.server.ts`, y như khi thiếu `DATA_DIR` hôm nay (`docs/operations.md`). Ô trống coi như không có. `R2_ENDPOINT` tùy chọn, phải là `https`, trừ `http` tới `localhost` hoặc `127.0.0.1`; đặt nó một mình cũng là cấu hình một phần. Proved by: bảng trường hợp trong `photo-store.test.ts`, và `env.server.test.ts` của hai app.
5. Tải ảnh, tách nền, nhập dữ liệu mẫu và `/anh/$file` đều đi qua kho này. URL ảnh, CSP, header trả về, mã 404 và `HEAD` không đổi. Tệp ảnh ghi xong hết rồi mới thêm dòng vào bảng `photo`. Proved by: `photos.test.ts`, `serve-photo.server.test.ts`, `photos.spec.ts`, `cutout.spec.ts`.
6. Test, e2e và `check-image.sh` không bao giờ chạm R2 thật, kể cả khi `.env.local` hay `packages/db/.env` trên máy có khóa thật. Proved by: đặt khóa R2 giả với `R2_ENDPOINT` trỏ vào một cổng đếm yêu cầu, chạy test và một tệp e2e tải ảnh, số đếm bằng 0.
7. Image `web` không chứa `sharp`. `photo-store.server.ts` không import `sharp`, `drizzle-orm` hay gói npm mới. Proved by: `check_no_sharp` ở job `images`.
8. Mọi tệp trong `.data/originals` và `.data/photos` có trên bucket; đọc lại ra đúng từng byte. `r2.dev` vẫn tắt; khóa chỉ đọc ghi được object của đúng bucket này. Proved by: script đồng bộ đọc lại và so từng tệp; `cf r2 buckets domains managed get`; đọc object không kèm chữ ký bị từ chối; khóa này liệt kê bucket bị từ chối.

## Design

- `packages/db/src/photo-store.server.ts`, export `./photo-store`: kiểu `PhotoStore`, `localPhotoStore(dataDir)`, `r2PhotoStore(config)`. Phép ghi trọn tệp (`writeWhole`) và đọc đĩa chuyển từ `photos.server.ts` và `serve-photo.server.ts` sang, không viết lại.
- `env.server.ts` của `packages/db` có `readPhotoStore()`; mỗi app export `photoStore` thay cho `dataDir`.
- `photos.server.ts` nhận `PhotoStore | string`, để test cũ truyền thư mục vẫn chạy.
- `servePhoto(store, file, method)`: kho thay cho tham số `disk`.
- Các hàm nhận kho qua tham số nên test truyền kho của mình; e2e đặt `DATA_DIR` và để trống cả năm biến `R2_*` một cách tường minh cho mọi máy chủ nó mở, kể cả `own-shop.ts`; `env.server.test.ts` của hai app cũng xóa cả năm.
- Tài liệu: `.env.example` của web và `packages/db`, `docs/database.md`, `docs/operations.md`, `docs/apps.md`. Theo `docs/standards.md` và `.claude/rules/`.

## Approaches considered

- **Tự ký SigV4 (chọn)**: chừng vài chục dòng cho ba động từ, image `web` không nặng thêm.
- `@aws-sdk/client-s3`: làm sẵn, nhưng kéo hàng chục gói vào image `web` chỉ để đọc một tệp. Chủ dự án đã loại.
- Mở bucket qua tên miền riêng, bỏ `/anh`: nhanh hơn cho khách nhưng lộ luôn `originals/`, và phải đổi CSP.

## Safe because

- Mã ảnh là mã băm của bản gốc, nên ghi lại cùng tên luôn là cùng một tấm ảnh. Bản đổi cỡ có thể khác vài byte sau khi nâng `sharp`, vì vậy đồng bộ chỉ chạy một lần, trước khi bucket nhận ảnh mới.
- R2 nhận chữ ký tự viết: `unproven`, kiểm bằng lượt ghi, đọc thật ở mục 8.
- Ai có thể lạm dụng: khách đoán đường dẫn ảnh gốc thì gặp `isPhotoFile` và bucket kín; người đọc log không thấy khóa (mục 3); ai lấy được khóa chỉ chạm được một bucket.

## Areas of concern

- Mỗi ảnh chưa có trong bộ nhớ đệm phải đi máy chủ → R2 → máy chủ. Header cache một năm giữ cho trình duyệt chỉ hỏi một lần; khi mở web, proxy phía trước nên nhớ `/anh/*`. Ghi trong `docs/operations.md`.
- Mất mạng ra ngoài thì ảnh mất theo, khác với khi đọc đĩa. Chấp nhận: web chạy qua internet thì lúc đó khách cũng không vào được.
- `web` chỉ cần đọc, nhưng chủ dự án yêu cầu một khóa đọc ghi cho cả ba tệp. `docs/operations.md` nên khuyên khóa chỉ đọc cho `web` ở máy chạy thật.

## Fresh read

Understood as: cho việc đọc ghi ảnh đi qua một `PhotoStore`, dùng bucket R2 kín khi đủ bốn biến, còn lại dùng đĩa; địa chỉ và header ảnh không đổi; ảnh trên máy được chép lên một lần. Points: 6, used: 6.

Different from the request: nothing. Added: ghi gặp 404 là lỗi, hai hạn chờ, kiểu lỗi hết hạn, `R2_ENDPOINT` phải là `https`, e2e không chạm R2 thật.
