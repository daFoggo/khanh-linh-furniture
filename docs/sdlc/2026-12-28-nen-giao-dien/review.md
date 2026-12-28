# Review: Nền giao diện của Khánh Linh, phần 1 đến 3

Spec: [spec.md](spec.md). Plan: [plan.md](plan.md). Record: none. Base: `1f28e28`. Mức review: một R1 đầy đủ cùng verifier, tối đa hai lượt hẹp; chạy một lần cho cả ba phần.

## Cân nặng

JavaScript và CSS của lần tải đầu, gzip mức 9, đo bằng `tooling/page-weight.ts` trên bản production.

| Bản               | Trang chủ                  | Trang đăng nhập            |
| ----------------- | -------------------------- | -------------------------- |
| trước (`1f28e28`) | 172.836 + 34.606 = 207.442 | 194.694 + 34.606 = 229.300 |
| sau phần 1        | 172.825 + 11.206 = 184.031 | 194.684 + 11.206 = 205.890 |
| sau phần 2        | 165.724 + 11.313 = 177.037 | 187.666 + 11.313 = 198.979 |
| sau phần 3        | 165.612 + 14.293 = 179.905 | 187.618 + 14.293 = 201.911 |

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

| Test                                                    | Bỏ gì khỏi code                                                                                  | Cái gì đỏ                                                                                                                                                                                                                                                                                                       |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tooling/__tests__/css-sources.test.ts`                 | đổi một dòng `@source not` của `web` từ `sidebar.tsx` thành `button.tsx`                         | "apps/web leaves out only components that it does not use"                                                                                                                                                                                                                                                      |
| `tooling/__tests__/page-weight.test.ts`                 | bỏ bộ lọc `rel` trong `firstFiles`                                                               | tệp `favicon.svg` và phông bị đếm                                                                                                                                                                                                                                                                               |
| `apps/web/e2e/weight.spec.ts`, giới hạn 200 KB          | chạy `pageWeight` với bản dựng cũ                                                                | 207.442 byte, quá 200.000                                                                                                                                                                                                                                                                                       |
| `apps/web/e2e/weight.spec.ts`, nén                      | gọi tệp CSS của bản dựng cũ với `Accept-Encoding: br`                                            | không có `content-encoding`                                                                                                                                                                                                                                                                                     |
| `packages/ui/src/lib/__tests__/utils.test.ts`           | chạy trước khi có `cn-tables.ts`; rồi thêm `--text-shout` vào `globals.css`                      | 8 test đỏ, gồm `cn("text-title text-primary")`; rồi "the merge tables follow globals.css"                                                                                                                                                                                                                       |
| `packages/ui/src/__tests__/tokens.test.ts`              | đổi `--primary-hover` thành `blue-400`                                                           | "the values of the design" và "--primary-foreground on --primary-hover"                                                                                                                                                                                                                                         |
| `tooling/__tests__/lint-classes.test.ts`                | chạy trước khi thêm luật vào `vite.config.ts`                                                    | cả 5 test, gồm `bg-nope`, `p-2 p-4` và import `@workspace/core` trong `packages/ui`                                                                                                                                                                                                                             |
| `tooling/__tests__/lint-boundaries.test.ts`             | đổi `regex` của `uiImportRules` thành `^@workspace/xyz`                                          | "the shared components know nothing of the apps"                                                                                                                                                                                                                                                                |
| `apps/web/e2e/light-only.spec.ts`                       | cho `dark` theo máy khách trong `globals.css`                                                    | `/login` và `/dashboard/` đổi màu                                                                                                                                                                                                                                                                               |
| `packages/core/src/errors/__tests__/error-page.test.ts` | đổi nền trang lỗi thành `#eee`                                                                   | "has the colors of the app"                                                                                                                                                                                                                                                                                     |
| `packages/ui/gallery/gallery.spec.ts`, phần nền         | thêm chữ `Ж` vào danh sách; góc `tile` về `lg`; `control-lg` về 48px; bỏ một điểm của hình `gem` | "Allo holds every letter", "type, corners and margins", "control-lg is a pill", "every shape cuts"                                                                                                                                                                                                              |
| `packages/ui/gallery/gallery.spec.ts`, phần nút         | chạy với nút cũ (`16975e7`); rồi bỏ dòng `@custom-variant data-disabled`                         | 20 test đỏ ở hai trình duyệt: chiều cao, góc khi nhấn, đang gửi, nhãn dài, nút chọn, dấu chờ; rồi "a disabled control looks the same under the mouse". Sau audit, trước khi sửa: 9 test đỏ, gồm "whatever cannot be pressed has the grey", "a button answers the mouse on a grey surface", "with forced colors" |
| `apps/web/e2e/layout.spec.ts`, menu ở chữ 200%          | trả `sidebar.tsx` về bản cũ                                                                      | bốn hàng Overview, Projects, Account, Preferences bị cắt                                                                                                                                                                                                                                                        |

## Audit

Phần 2 (`better-colors`, `better-typography`), agent mới, trang mẫu và bản production. Tám điểm, đều sửa trong phần 3:

1. Chữ 200% bị cắt ở menu dashboard, vì hàng cao cố định (`sidebar.tsx`): đổi sang chiều cao tối thiểu.
2. Tiêu đề trang chồng dòng ở chữ 200%, vì `leading-8` (`page.tsx`): đổi sang `leading-tight`.
3. Nút khóa mờ 50% không đủ tương phản: nay là `accent` với `muted-foreground`.
4. Chữ trong ô nhập đỏ theo khi ô sai (`input.tsx`): ô giữ màu chữ thường.
5. Nút chính không dùng `primary-hover`, `primary-active`: nay có dùng.
6. Lớp nền của hộp thoại là đen 10%: nay là `overlay`.
7. Khó thấy ngôn ngữ đang chọn: nay nền đen chữ trắng.
8. Câu báo lỗi chữ thường: nay đậm 600.

Phần 3 (`better-ui`, `better-motion`, `better-accessibility`), agent mới, trang mẫu cạnh `mau.html#c-nut-chu`, `#c-nut-nho`, trang đăng nhập và khung dashboard. Chín điểm:

1. Liên kết khóa trông như bấm được, vì router tự đặt `aria-disabled`: `data-disabled` nay tính cả hai. Đã sửa, có test.
2. Chip khóa vẫn đổi màu khi rê chuột, chip khóa đang chọn không đọc được. Đã sửa, có test.
3. Rê chuột trên nền xám không thấy gì. Nay là 5% màu chữ như bản thử. Đã sửa, có test.
4. Forced colors: chip và tim mất viền, nút chữ có viền thừa, `aria-current="page"` không được đánh dấu. Đã sửa, có test cho viền.
5. Nút `link` rộng ra khi có dấu chờ. Ghi trong `button.tsx`: nút này không nhận dấu chờ, vì nó không có lề để nhường.
6. Trình đọc màn hình không nghe gì lúc đang gửi. Có từ trước; câu chữ thuộc từng form. Chuyển sang phần 7, đã ghi trong plan.
7. Chữ ô nhập 14px. Nay 16px ở mọi cỡ màn, gồm `textarea` và `native-select`.
8. Số nhỏ che icon trong nút 40px. `CountBadge` chỉ dùng cho nút 48px; trang mẫu bỏ nó khỏi khối `compact`.
9. Ô sai chỉ có viền 1px. Nay thêm viền trong 1px như bản thử.

Tự đo thêm: chữ của nút `destructive` khi nhấn chỉ đạt 4,38:1, nên nền giảm từ 10, 15, 20% còn 8, 13, 13%.
