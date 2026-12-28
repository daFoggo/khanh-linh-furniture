# Review: Nền giao diện của Khánh Linh, phần 1 đến 3

Spec: [spec.md](spec.md). Plan: [plan.md](plan.md). Record: none. Base: `1f28e28`. Mức review: một R1 đầy đủ cùng verifier, tối đa hai lượt hẹp; chạy một lần cho cả ba phần.

## Cân nặng

JavaScript và CSS của lần tải đầu, gzip mức 9, đo bằng `tooling/page-weight.ts` trên bản production.

| Bản               | Trang chủ                  | Trang đăng nhập            |
| ----------------- | -------------------------- | -------------------------- |
| trước (`1f28e28`) | 172.836 + 34.606 = 207.442 | 194.694 + 34.606 = 229.300 |
| sau phần 1        | 172.825 + 11.206 = 184.031 | 194.684 + 11.206 = 205.890 |
| sau phần 2        | 165.724 + 11.313 = 177.037 | 187.666 + 11.313 = 198.979 |

Phần 1 không đổi vẻ ngoài: 20 ảnh trang chủ, đăng nhập và ba trang dashboard ở 1440, 820, 390, 320px trùng từng pixel với bản trước, trừ chữ tên app vì hai bản dựng khác `VITE_APP_TITLE`.

## Tải trước phông

Bản production của `web`, Chromium, màn 390 × 844, mạng 1,6 Mbit/s trễ 150 ms, CPU chậm 4 lần, năm lần mỗi cách, xen kẽ. Đơn vị mili giây.

| Trang       | Cách            | Chữ đầu tiên hiện (năm lần) | Giữa | Allo hiện, giữa | Trang xô |
| ----------- | --------------- | --------------------------- | ---- | --------------- | -------- |
| `/vi/`      | không tải trước | 688 656 652 648 648         | 652  | 1.744           | 0        |
| `/vi/`      | tải trước       | 696 716 688 700 736         | 700  | 1.438           | 0        |
| `/vi/login` | không tải trước | 688 684 684 684 680         | 684  | 1.862           | 0        |
| `/vi/login` | tải trước       | 764 756 764 744 744         | 756  | 1.546           | 0        |

Giữ cách không tải trước: chữ đọc được sớm hơn, và lúc đổi sang Allo trang không xô.

## Broken once

| Test                                                    | Bỏ gì khỏi code                                                                                  | Cái gì đỏ                                                                                          |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `tooling/__tests__/css-sources.test.ts`                 | đổi một dòng `@source not` của `web` từ `sidebar.tsx` thành `button.tsx`                         | "apps/web leaves out only components that it does not use"                                         |
| `tooling/__tests__/page-weight.test.ts`                 | bỏ bộ lọc `rel` trong `firstFiles`                                                               | tệp `favicon.svg` và phông bị đếm                                                                  |
| `apps/web/e2e/weight.spec.ts`, giới hạn 200 KB          | chạy `pageWeight` với bản dựng cũ                                                                | 207.442 byte, quá 200.000                                                                          |
| `apps/web/e2e/weight.spec.ts`, nén                      | gọi tệp CSS của bản dựng cũ với `Accept-Encoding: br`                                            | không có `content-encoding`                                                                        |
| `packages/ui/src/lib/__tests__/utils.test.ts`           | chạy trước khi có `cn-tables.ts`; rồi thêm `--text-shout` vào `globals.css`                      | 8 test đỏ, gồm `cn("text-title text-primary")`; rồi "the merge tables follow globals.css"          |
| `packages/ui/src/__tests__/tokens.test.ts`              | đổi `--primary-hover` thành `blue-400`                                                           | "the values of the design" và "--primary-foreground on --primary-hover"                            |
| `tooling/__tests__/lint-classes.test.ts`                | chạy trước khi thêm luật vào `vite.config.ts`                                                    | cả 5 test, gồm `bg-nope`, `p-2 p-4` và import `@workspace/core` trong `packages/ui`                |
| `tooling/__tests__/lint-boundaries.test.ts`             | đổi `regex` của `uiImportRules` thành `^@workspace/xyz`                                          | "the shared components know nothing of the apps"                                                   |
| `apps/web/e2e/light-only.spec.ts`                       | cho `dark` theo máy khách trong `globals.css`                                                    | `/login` và `/dashboard/` đổi màu                                                                  |
| `packages/core/src/errors/__tests__/error-page.test.ts` | đổi nền trang lỗi thành `#eee`                                                                   | "has the colors of the app"                                                                        |
| `packages/ui/gallery/gallery.spec.ts`, phần nền         | thêm chữ `Ж` vào danh sách; góc `tile` về `lg`; `control-lg` về 48px; bỏ một điểm của hình `gem` | "Allo holds every letter", "type, corners and margins", "control-lg is a pill", "every shape cuts" |
