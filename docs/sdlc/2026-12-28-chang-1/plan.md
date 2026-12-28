# Plan: Chặng 1

Spec: [spec.md](spec.md). Làm trong phiên này, từng bước có test đỏ trước. Bước 1 đã viết một lần theo khuôn một món một giá, trước plan này và trước test; viết lại theo khuôn phiên bản.
Standards: `docs/standards.md`, skill `supabase-postgres-best-practices`, `docker-compose-patterns`, `docker-build-strategies`.

1. **Cấu trúc và quyền.** `compose.yaml` (postgres), `schema.server.ts`, `migrations/`, `migrate.server.ts`, `scripts/migrate.ts`. Test: `migrate.test.ts`, `schema.test.ts`, `tooling/__tests__/compose.test.ts`. Yêu cầu 1, 2, 3, 4.
2. **Kết nối.** `client.server.ts`. Test: `client.test.ts`. Yêu cầu 11.
3. **Món.** `product.ts`, `products.server.ts`: `createProduct(db, product, { userId, publish })` trả id, `saveProduct(db, id, version, product, userId)` trả phiên bản mới hoặc `"stale"`, `restoreProduct(db, id, version, from, userId)`, `readProduct(db, id)`. Test: `products.test.ts`, `product.test.ts`. Yêu cầu 5, 6, 7.
4. **Giá bán.** `sale-price.server.ts`: `discounts(db, now)` là bảng con món và phần trăm, `salePrice(variant.price, discount)` là biểu thức. Test: `sale-price.test.ts`. Yêu cầu 8.
5. **Ảnh.** `photo-sizes.ts`, `photos.server.ts`: `storePhoto(db, dataDir, bytes)` trả ảnh hoặc `{ error }`. Test: `photos.test.ts`. Yêu cầu 9.
6. **Dữ liệu mẫu.** `settings.ts`, `scripts/prototype.ts` (đọc), `scripts/import-sample.ts` (ghi). Test: `scripts/__tests__/import-sample.test.ts`. Yêu cầu 10.
7. **Image.** đích `ops` trong `Dockerfile`; route thử tạm cho `pg` và `sharp`, ghi kết quả vào `review.md`, không commit. CI bật Postgres trước `pnpm test`. Yêu cầu 12.

Rủi ro: test nhiều database chạy song song trên một Postgres. Tài khoản của app là của cả máy chủ, nên chỉ tạo một lần trước mọi test.

Khác plan lúc đầu: `saveProduct` cho nhiều người gọi trong một transaction có sẵn, để lệnh nhập mẫu ghi tất cả hoặc không ghi gì; mỗi ảnh tạo lần lượt từng cỡ, vì tạo cùng lúc chiếm hết luồng nền của Node và làm kết nối Postgres quá giờ; lệnh migrate tự cấp quyền trên schema; `drizzle-orm` được vá trong `patches/`, vì một transaction không mở được thì giữ luôn kết nối; `saveProduct` và `createProduct` còn trả `"slug-taken"`, `"no-main-photo"`.
