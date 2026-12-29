# Spec: form mở trong ngăn kéo của shadcn

Status: approved (chủ dự án ủy quyền ngày 28/12/2026). Source: chủ dự án, 29/12/2026: "tại sao ko áp dụng các cái như drawer, vault,... vào vậy?", kèm tài liệu [Drawer](https://ui.shadcn.com/docs/components/base/drawer) và [Dialog](https://ui.shadcn.com/docs/components/base/dialog) của shadcn. Record: none

## Intent

Các form của dashboard mở trong hộp giữa màn, trên điện thoại không vuốt được. Người dùng quen ngăn kéo trượt từ dưới lên, gần ngón cái, vuốt xuống là đóng. Kit (`8358acb`) vừa có ngăn kéo dựng trên shadcn và Base UI, đã soát và có test; shop lấy bản đó thay vì tự dựng.

Ngoài phạm vi: bộ lọc và ảnh món cho khách (chặng 3 dùng lại `Drawer` này); nhiều nấc cao (`snapPoints`); ngăn kéo chồng nhau; phần đo ô ẩn của kit.

## Requirements

1. **Form và lịch sử** (thêm và sửa câu hỏi, thêm và sửa người, đặt lại mật khẩu, lịch sử) mở trong `ResponsiveDrawer`: dưới 48rem từ mép dưới, rộng đủ màn; từ 48rem trở lên đứng sát mép phải, cao đủ màn. Proved by: `apps/web/e2e/drawer.spec.ts` ở 390 và 1280 px.
2. **Câu hỏi có hai lựa chọn** (ẩn, hiện, khóa, mở khóa, "Bỏ thay đổi?") là `AlertDialog` nhỏ ở giữa màn ở mọi cỡ; vuốt hay bấm ra ngoài không trả lời thay được. Lỗi và "người khác vừa sửa" vẫn hiện trong đó. Proved by: `drawer.spec.ts`, `faqs.spec.ts`, `accounts.spec.ts`.
3. **Vuốt để đóng** xuống dưới ở điện thoại. Có chữ chưa lưu thì ngăn kéo về chỗ cũ và hỏi như khi bấm "Hủy"; đang lưu thì về chỗ cũ và không hỏi. Bấm ra ngoài, Esc và nút Back cũng vậy. Proved by: `drawer.spec.ts`, kéo bằng ngón tay giả lập, cả ba trường hợp.
4. **Không mất chữ.** Mọi điều `docs/forms.md` hứa ở phần chữ chưa lưu vẫn đúng, và xoay máy hay đổi bề rộng khi đang gõ giữ chữ và focus. Proved by: `unsaved.spec.ts` ở máy tính và ở 390 px, `leave-early.spec.ts`, `drawer.spec.ts`.
5. **Bàn phím ảo không che nút lưu**, và chữ trong ô là 16 px ở điện thoại để iPhone không tự phóng. Proved by: `drawer.spec.ts` với phần nhìn thấy cao 500 px.
6. **Kéo không cản việc khác:** chỉ phần giữa cuộn, tên và nút đứng yên; chọn chữ bằng chuột không kéo ngăn; màn rất thấp (320×256, chữ 200%) vẫn tới được nút lưu bằng con lăn. Proved by: `drawer.spec.ts`, `gallery.spec.ts`.
7. **Menu bên trên điện thoại** dùng `Drawer` từ mép trái, vuốt về mép thì đóng; `sheet.tsx` hết nơi dùng thì xóa. Proved by: `layout.spec.ts`.
8. **Bàn phím và trình đọc màn hình:** focus vào ô đầu ở máy tính, ở trong ngăn, đóng thì về nút đã mở; có tên; thứ tự Tab như thứ tự nhìn; người muốn ít chuyển động thì không trượt. Proved by: `drawer.spec.ts`, `access.spec.ts`, `gallery.spec.ts`.
9. **Kiểu dáng:** hiệu ứng gốc của shadcn, theo [spec không viền](../2026-12-29-khong-vien/spec.md): lớp phủ đen 10% có làm mờ, không viền, không bóng tự vẽ; góc `rounded-panel` ở phía mở ra trang; có thanh nắm ở điện thoại. Có mép ở tương phản cao và màu bắt buộc như các lớp nổi khác. Proved by: phép đo của trang mẫu.
10. **App không dùng thẳng `Dialog` và `Sheet`.** Lint từ chối và nói dùng gì. Proved by: `tooling/__tests__/lint-boundaries.test.ts`.
11. **Email ở trang Tài khoản bôi đen được bằng chuột** để chép; phần còn lại của hàng vẫn mở "Sửa". Proved by: `accounts.spec.ts`.

## Design

- `packages/ui/src/components/drawer.tsx`: bản của `kit/main`, đổi `cn` và màu, góc, bóng theo shop; giữ `ResponsiveDrawer`, `DrawerBody`, `VirtualKeyboardProvider`. Đổi hướng khi đổi bề rộng là cùng một cây, nên chữ không mất: không cần chọn kiểu một lần lúc mở như bản spec trước.
- `WorkDialog` thành `WorkDrawer` ở `apps/dashboard/src/components/work-drawer.tsx`, giữ nguyên mọi luật giữ chữ. `ConfirmDialog` dựng trên `AlertDialog`; hai bên dùng chung phần chặn đóng khi đang gửi.
- Kit giữ chữ và đóng khi lỡ vuốt; shop hỏi "Bỏ thay đổi?". Giữ cách của shop: nó đã có test cho phiên hết hạn, bản mới của người khác và lưu không rõ kết quả.
- `sidebar.tsx` đổi `Sheet` thành `Drawer`.
- `TableNote` có email đứng trên nút phủ hàng, chỉ rộng bằng chữ.

## Thứ có sẵn đã xem

| Đã xem                                                                 | Dùng hay bỏ | Vì sao                                                                   |
| ---------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------ |
| `ResponsiveDrawer`, `drawer.spec.ts` và luật lint của kit, `8358acb`   | dùng, sửa   | đã soát ở kit; đổi vẻ và câu chữ                                         |
| [Drawer của shadcn](https://ui.shadcn.com/docs/components/base/drawer) | dùng        | là gốc của bản kit; dựng trên `@base-ui/react` 1.10.0 đã cài             |
| `vaul`                                                                 | bỏ          | shadcn đã chuyển khỏi nó và có mục "Migrating from Vaul"                 |
| Mẫu "Responsive" của shadcn, hai cây `Dialog` và `Drawer`              | bỏ          | đổi bề rộng là dựng lại cây và mất chữ                                   |
| [Drawer của Base UI](https://base-ui.com/react/components/drawer)      | dùng        | là Dialog có thêm cử chỉ, nên `onOpenChange` và `cancel()` còn dùng được |
| Skill `mobile-native`, `fix-layout-shift` của kit                      | đọc         | về cùng nhánh `theo-kit-2`                                               |

## Safe because

- Vuốt đi qua `onOpenChange` như nút đóng, và `cancel()` đưa ngăn kéo về chỗ cũ. Đã thử trên Chromium bằng ngón tay giả lập (`Input.dispatchTouchEvent`), ở ngăn cao 252 px của trang mẫu: có `cancel()` thì ngăn đi theo ngón tay từ y = 592 tới 792, thả ra về đúng 592, còn mở và còn chữ; không có `cancel()` thì đóng. Giữ bằng `packages/ui/gallery/drawer.spec.ts`, "a drawer that refuses to close follows the finger and goes back to its place".

## Areas of concern

- Cử chỉ thật trên iPhone không thử được ở máy này; WebKit của Playwright chỉ giả lập. `drawer.spec.ts` chạy ở WebKit cho phần không cần cử chỉ.
- Từ 48rem trở lên form chuyển từ giữa màn sang bên phải. Đó là cách của kit mà chủ dự án đã nhận ngày 29/12/2026; bảng bên dưới vẫn nhìn thấy khi đang sửa.
- `khung-trang` chưa vào `main` và cũng sửa `packages/ui`; phần chung chỉ là tài liệu.

## Fresh read

Understood as: trên điện thoại các hộp làm việc của dashboard thành ngăn kéo từ dưới lên, vuốt xuống để đóng; màn rộng vẫn ở giữa; menu bên cũng thành ngăn kéo và `sheet.tsx` bị xóa.

Points: 8, used: 8. Người đọc xem bản trước khi kit có ngăn kéo. Bản này đổi phần màn rộng (bên phải thay vì ở giữa), tách câu hỏi hai lựa chọn ra `AlertDialog`, thêm yêu cầu 10 và 11; không đọc lại lần hai, theo quy trình.

Different from what the owner asked: chủ dự án nhắc cả `vaul`; shadcn đã bỏ nó nên dùng bản Base UI. Tôi thêm: ở màn rộng form đứng bên phải, menu bên cũng thành ngăn kéo, và email ở trang Tài khoản chép được.
