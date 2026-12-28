# Review: Nền giao diện của Khánh Linh, phần 1 đến 3

Spec: [spec.md](spec.md). Plan: [plan.md](plan.md). Record: none. Base: `1f28e28`. Mức review: một R1 đầy đủ cùng verifier, tối đa hai lượt hẹp; chạy một lần cho cả ba phần.

## Cân nặng

JavaScript và CSS của lần tải đầu, gzip mức 9, đo bằng `tooling/page-weight.ts` trên bản production.

| Bản               | Trang chủ                  | Trang đăng nhập            |
| ----------------- | -------------------------- | -------------------------- |
| trước (`1f28e28`) | 172.836 + 34.606 = 207.442 | 194.694 + 34.606 = 229.300 |
| sau phần 1        | 172.825 + 11.206 = 184.031 | 194.684 + 11.206 = 205.890 |

Phần 1 không đổi vẻ ngoài: 20 ảnh trang chủ, đăng nhập và ba trang dashboard ở 1440, 820, 390, 320px trùng từng pixel với bản trước, trừ chữ tên app vì hai bản dựng khác `VITE_APP_TITLE`.

## Broken once

| Test                                           | Bỏ gì khỏi code                                                          | Cái gì đỏ                                                  |
| ---------------------------------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------- |
| `tooling/__tests__/css-sources.test.ts`        | đổi một dòng `@source not` của `web` từ `sidebar.tsx` thành `button.tsx` | "apps/web leaves out only components that it does not use" |
| `tooling/__tests__/page-weight.test.ts`        | bỏ bộ lọc `rel` trong `firstFiles`                                       | tệp `favicon.svg` và phông bị đếm                          |
| `apps/web/e2e/weight.spec.ts`, giới hạn 200 KB | chạy `pageWeight` với bản dựng cũ                                        | 207.442 byte, quá 200.000                                  |
| `apps/web/e2e/weight.spec.ts`, nén             | gọi tệp CSS của bản dựng cũ với `Accept-Encoding: br`                    | không có `content-encoding`                                |
