# Spec: ngăn kéo của shadcn trên điện thoại

Status: approved (chủ dự án ủy quyền ngày 28/12/2026). Source: chủ dự án, 29/12/2026: "tại sao ko áp dụng các cái như drawer, vault,... vào vậy?", kèm tài liệu [Drawer](https://ui.shadcn.com/docs/components/base/drawer) và [Dialog](https://ui.shadcn.com/docs/components/base/dialog) của shadcn. Record: none

## Intent

Trên điện thoại, hộp thoại có form đang nằm giữa màn hình, đóng bằng nút, Esc hay bấm ra ngoài, không vuốt được. Người dùng quen ngăn kéo trượt từ dưới lên, ở gần ngón tay cái, vuốt xuống là đóng. shadcn có sẵn thứ này và dự án đã cài thư viện bên dưới.

Ngoài phạm vi: bộ lọc và ảnh món cho khách (chặng 3 dùng lại `Drawer` này); nhiều nấc cao (`snapPoints`); ngăn kéo chồng nhau.

## Requirements

1. **Hộp làm việc** (mọi nơi dùng `WorkDialog`: các form, lịch sử, và ẩn, hiện, khóa, mở khóa) là ngăn kéo từ dưới lên khi màn hẹp hơn 48rem, và là hộp thoại giữa màn khi rộng hơn. Proved by: `apps/web/e2e/drawer.spec.ts` ở 390 và 1280 px.
2. **Vuốt xuống thì đóng.** Có chữ chưa lưu thì ngăn kéo về chỗ cũ và hỏi như khi bấm "Hủy"; đang lưu thì về chỗ cũ và không hỏi. Proved by: cùng tệp, kéo bằng ngón tay giả lập, cả ba trường hợp.
3. **Xoay máy không mất chữ.** Kiểu hộp chọn lúc mở và giữ tới khi đóng. Proved by: cùng tệp, đổi 390×844 thành 844×390 khi đang gõ.
4. **Bàn phím ảo không che nút lưu.** Ngăn kéo đứng trên bàn phím: mép dưới dùng `--drawer-keyboard-inset` của `Drawer.VirtualKeyboardProvider`. Màn rất thấp thì cả ngăn kéo cuộn, như hộp thoại hôm nay. Proved by: `gallery.spec.ts` đặt biến đó rồi đo nút lưu còn trong phần nhìn thấy; màn 320×256 cuộn tới nút lưu bằng con lăn, không bằng mã.
5. **Kéo chỉ để đóng, không cản việc khác:** cuộn nội dung dài, chọn chữ và kéo trong ô nhiều dòng vẫn như thường. Proved by: cùng tệp với một câu trả lời dài.
6. **Menu bên trên điện thoại** dùng ngăn kéo từ cạnh, vuốt về cạnh thì đóng. Proved by: `apps/web/e2e/layout.spec.ts`.
7. **Hộp hỏi "Bỏ thay đổi?"** (`AlertDialog`) vẫn ở giữa màn: nó đòi một câu trả lời, không vuốt cho qua được. Proved by: `drawer.spec.ts`.
8. **Không cần vuốt vẫn đóng được:** nút đóng, Esc, bấm ra ngoài; focus về nút đã mở; người muốn ít chuyển động thì không trượt. Proved by: `gallery.spec.ts`, `access.spec.ts`.
9. Kiểu dáng: hiệu ứng gốc của shadcn, theo [spec không viền](../2026-12-29-khong-vien/spec.md): lớp phủ đen 10% có làm mờ, không bóng, không viền; góc `rounded-panel` ở hai góc trên; có thanh nắm. Proved by: phép đo của trang mẫu.

## Design

- `packages/ui/src/components/drawer.tsx`: lấy bản `base-nova` của shadcn, sửa tại chỗ như các component khác.
- `packages/ui/src/components/work-panel.tsx` không có: chỗ chọn hộp hay ngăn kéo nằm trong `WorkDialog` của dashboard, nơi duy nhất cần nó. Hai cây dùng chung nội dung; kiểu được đọc một lần khi mở, bằng chính câu hỏi `MOBILE_QUERY` của `use-mobile.ts` (xuất ra để dùng chung, không dùng hook vì lần vẽ đầu nó luôn trả `false`), vì hộp chỉ mở sau một lần bấm, không bao giờ vẽ ở máy chủ.
- Ngăn kéo mang cách xếp của hộp thoại: đệm, form là `contents`, `DialogBody` là phần cuộn, chân đứng yên. Các form không phải sửa.
- `sidebar.tsx` đổi `Sheet` thành `Drawer`. `sheet.tsx` mất nơi dùng cuối thì xóa, cả mẫu của nó.

## Thứ có sẵn đã xem

| Đã xem                                                                 | Dùng hay bỏ        | Vì sao                                                                                                                                                                             |
| ---------------------------------------------------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Drawer của shadcn](https://ui.shadcn.com/docs/components/base/drawer) | dùng               | nay dựng trên Base UI, đã cài `@base-ui/react` 1.10.0, không thêm thư viện                                                                                                         |
| `vaul`                                                                 | bỏ                 | shadcn đã chuyển khỏi nó và có mục "Migrating from Vaul"                                                                                                                           |
| Mẫu "Responsive" của shadcn                                            | dùng, sửa một điểm | mẫu đổi kiểu theo bề rộng khi đang mở, nên xoay máy sẽ dựng lại cây và có thể mất chữ                                                                                              |
| [Drawer của Base UI](https://base-ui.com/react/components/drawer)      | dùng               | là Dialog có thêm cử chỉ, nên `onOpenChange` và `cancel()` của hộp hiện tại còn dùng được; `VirtualKeyboardProvider` cho form; `data-base-ui-swipe-ignore` cho phần không được kéo |

## Safe because

- Vuốt đi qua `onOpenChange` như nút đóng, và `cancel()` đưa ngăn kéo về chỗ cũ. `unproven`: thử đầu tiên khi dựng, bằng test của yêu cầu 2 trên trình duyệt thật.

## Areas of concern

- Cử chỉ thật trên iPhone không thử được ở máy này; WebKit của Playwright chỉ giả lập. `drawer.spec.ts` chạy cả ở WebKit (thêm vào `testMatch`).
- Dung lượng dashboard tăng nhẹ; trang cho khách chưa tải `Drawer`.

## Fresh read

Understood as: trên điện thoại các hộp làm việc của dashboard thành ngăn kéo từ dưới lên, vuốt xuống để đóng; màn rộng vẫn ở giữa; kiểu chọn một lần lúc mở; menu bên cũng thành ngăn kéo và `sheet.tsx` bị xóa.

Points: 8, used: 8.

Different from what the owner asked: chủ dự án nhắc cả `vaul`; shadcn đã bỏ nó nên dùng bản Base UI. Tôi thêm: giữ kiểu hộp khi xoay máy, và đổi menu bên.
