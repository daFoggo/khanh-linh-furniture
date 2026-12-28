# Spec: Giao diện sạch, cho component dùng chung và các màn đang có

Status: approved (chủ dự án ủy quyền ngày 28/12/2026). Source: chủ dự án, 29/12/2026, sau khi xem bản chạy thử, kèm ba ảnh. Record: none

## Intent

"Trông cứ bẩn bẩn sao ấy, nhiều chỗ nên thay đổi để áp dụng component shadcn, hoặc custom theo hướng MUI, làm sao UI nhìn clean, sạch, sáng sủa nhất có thể." Kèm tham khảo https://m3.material.io/components và https://locodeck.app/.

Ba ảnh chỉ vào: mảng xám sau nút con mắt ở cuối ô mật khẩu; nút "Hủy" viền đen dày trên chân hộp thoại nền xám; nút "EN" viền đen dày cạnh nút "VI" đen đặc.

Nguyên nhân là chung, không phải ba chỗ: viền nút 2 px màu mực, khay xám `Frame` bọc quanh thẻ trắng có viền, chân hộp thoại nền xám có đường kẻ, ô nhập trong suốt trên nhiều nền, và các màn của dashboard ghép gần nguyên từ base.

Ngoài phạm vi: màu xanh, phông, bảng tông nhạt, thẻ món, các trang cho khách chưa dựng.

## Requirements

1. Nền trắng, một lớp. Không khay, không hộp trong hộp: `Frame` bị bỏ khỏi `packages/ui`; bảng và form nằm thẳng trên trang, cả trang mở đầu của `web`. Cỡ chữ và lề rộng của trang mở đầu, hôm nay tựa vào `Frame size="lg"`, chuyển sang `Page size="md"`. Proved by: không còn tệp `frame.tsx`; `landing.spec.ts` đo chữ và lề theo trang thay vì khay; ảnh các màn.
2. Lúc nghỉ, không component nào có viền dày hơn 1 px hay đậm hơn viền ô nhập. Trừ lỗi, vòng focus, dấu chọn màu, dấu gạch chéo, và chế độ tương phản cao. Proved by: `packages/ui/gallery/gallery.spec.ts` đo mọi phần tử của trang mẫu, cả khi mở hộp thoại, bảng trượt và menu. Trang mẫu hôm nay chưa có ô nhập, lớp nổi, bảng, menu bên và lời báo lỗi, nên các mẫu đó được thêm trước.
3. Nút phụ (`outline`) là nền trong suốt, chữ mực, viền 1 px nhạt (`border`), rê chuột thì nền xám nhạt. `secondary` là mảng xám nhạt, dành cho chip và nút đặt trên ảnh. Mọi nút giữ hình tròn. Mỗi màn có nhiều nhất một nút xanh. Proved by: trang mẫu; ảnh.
4. Ô nhập: nền trắng, viền 1 px, tương phản với nền từ 3 trở lên nhưng nhạt hơn hôm nay (hôm nay 4,8). Ba loại ô (một dòng, nhiều dòng, chọn) cùng góc bo, cùng lề chữ, cùng độ cao dòng. Nút trong ô không tô mảng khi rê chuột: biểu tượng đậm lên. Vùng bấm của nó rộng 40 px (hôm nay 32 px) và 44 px trên màn chạm. Proved by: `tokens.test.ts`; `gallery.spec.ts`.
5. Hộp thoại, hộp xác nhận, bảng trượt: nền trắng, góc `rounded-panel`, đệm 24 px, bóng mềm, không viền; chân cùng nền, không đường kẻ. Đầu và chân đứng yên, chỉ phần thân cuộn (`DialogBody`); màn quá thấp thì cả hộp cuộn. Nút đóng có tên do app đưa (`closeLabel`), không có tên thì không có nút. Trên điện thoại hai nút chia hết bề ngang theo `ButtonGroup variant="footer"`. Proved by: `gallery.spec.ts` ở 390 × 844 và 320 × 568 chữ 200%; `faqs.spec.ts`, "on a phone no failure hides", còn xanh.
6. Bảng: đường kẻ mảnh giữa các hàng, không khung; hàng dưới chuột nền rất nhạt; tiêu đề cột chữ phụ. Trạng thái là chấm và chữ, không chỉ dựa vào màu:
   - Câu hỏi: "Đang hiện" chấm đặc xanh lá, "Đang ẩn" vòng rỗng.
   - Tài khoản: "Đang dùng" chấm đặc xanh lá, "Đã khóa" biểu tượng khóa và chữ màu cảnh báo.
   - Dưới 768 px, trạng thái và vai trò nằm dưới tên; email không gãy giữa chữ.

   Proved by: `faqs.spec.ts`, `accounts.spec.ts`, `layout.spec.ts`.

7. Menu bên: mục đang mở có nền xám nhạt bo góc và chữ đậm; đủ chỗ thở hơn hôm nay. Proved by: ảnh; tương phản chữ từ 4,5.
8. Đăng nhập, Tổng quan, Tài khoản, Mật khẩu, trang 404 và trang lỗi theo cùng cách. Tổng quan thôi là ba nút xếp hàng: mỗi việc là một hàng có tên, một câu, và mũi tên. Proved by: ảnh ở 1280 và 390 px, chữ 200%.
9. Thông báo lỗi chung là chữ đỏ có biểu tượng trên nền đỏ rất nhạt, không viền. Proved by: trang mẫu.
10. Không mất gì đang có: bàn phím, vòng focus, chế độ màu bắt buộc, tương phản cao, chữ 200%, 320 px. Test đang tìm `frame` chuyển sang thứ thay nó: ở màu bắt buộc, hộp thoại và menu vẫn có viền, nút phụ vẫn có viền; phép đo góc song song dùng hộp thoại và ô nhập. Proved by: `access.spec.ts` và các bộ e2e đang có.

## Design

Nơi sửa là token và `variant` trong `packages/ui`, sửa thẳng component shadcn, không bọc thêm lớp. App chỉ bỏ `Frame`, `Card` thừa và ghép lại.

| Component    | Hôm nay                      | Đổi thành                                                       |
| ------------ | ---------------------------- | --------------------------------------------------------------- |
| Nút chính    | tròn, 2 px viền trong suốt   | tròn, viền trong suốt 1 px                                      |
| Nút phụ      | viền mực 2 px                | viền `border` 1 px, rê `bg-muted`                               |
| Nút phá hủy  | chữ đỏ, nền đỏ nhạt          | giữ; "Ẩn" không phải phá hủy vì hiện lại được, nên là nút chính |
| Ô nhập       | viền `zinc-500`              | viền `zinc-500` pha 80%, 3,29                                   |
| Hộp thoại    | `rounded-xl`, viền, chân xám | `rounded-panel`, bóng mềm, chân trắng                           |
| Chip, bộ lọc | xám nhạt, đang chọn màu mực  | giữ                                                             |
| Nhãn         | `outline` có viền            | mảng nhạt; trạng thái thì là chấm và chữ                        |
| Bảng         | trong `Frame` và `Card`      | trên nền trang                                                  |

Nút EN và VI mất hẳn ở phần A của [chặng 3](../2026-12-29-chang-3/plan.md); thay đổi này chỉ bỏ viền đen của nó.

Thay đổi này nhận từ [nền giao diện](../2026-12-28-nen-giao-dien/plan.md): `dialog`, `alert-dialog`, `sheet` của phần 6 (gồm `DialogBody`, `closeLabel`) và phần nhìn của `field`, `input`, `textarea`, `input-group`, `table`, `sidebar`, `card`, `frame` của phần 7b. Phần 6 còn toast, ô chọn dạng chip, `Dock`, hộp mở từ trên. Phần 7b còn vùng bấm của menu, lời báo của `SubmitButton`, các biến thể tìm kiếm và ảnh nhỏ, và test đếm trang mẫu.

`docs/product/design-system.md` đổi theo: bỏ dòng "Groups" (khay `Frame`) và "Entry pages", thêm lời của chủ dự án. `docs/ui.md` bỏ `Frame`.

## Thứ có sẵn đã xem

| Việc                   | Đã xem                                                                                     | Dùng gì                                             |
| ---------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| Cách tách lớp          | M3 (button, dialog, text field), locodeck đo bằng trình duyệt: nút tròn, hộp thoại một nền | dùng cách đó                                        |
| Nút phụ                | `outline` của shadcn gốc: viền 1 px màu `border`; M3 cũng có nút viền mảnh                 | trở về đúng bản gốc, bỏ nét 2 px màu mực đã tự thêm |
| Bảng, hàng việc        | `table`, `item` của shadcn đã có                                                           | dùng; `frame` là phần kit tự thêm thì bỏ            |
| Hai nút ở chân hộp     | `ButtonGroup variant="footer"` đã chia 1 và 2                                              | dùng                                                |
| Góc hộp thoại          | token `rounded-panel` đã có                                                                | dùng                                                |
| Ô nhập nền đặc kiểu M3 | nền `zinc-100` trên trắng chỉ đạt 1,1, vẫn phải có một đường 3:1 ở dưới                    | bỏ, vì đường dưới đậm lại thành nét nặng            |
| Giữ cho không quay lại | luật lint không thấy được màu đã tính                                                      | đo bằng Playwright trên trang mẫu đang có           |

## Approaches considered

Bốn bản dựng trên cùng sáu màn, mỗi bản một agent, hai hãng, theo bước Compare của `ui-flow`: **A** chia bằng nét mảnh, **B** chia bằng mảng màu, **C** mặt trắng trên nền nhạt, **D** là A với nút phụ và chip là mảng nhạt. A được chọn. Phiếu ở [review.md](review.md).

## Safe because

- Component giữ tên và cách dùng. `git grep` thấy `Frame` ở 4 màn; nơi dùng `variant="outline"` không phải sửa, vì chỉ biến thể đổi. Riêng `showCloseButton` thành `closeLabel`: `pnpm check` chỉ ra từng chỗ gọi.

## Areas of concern

- `tokens.test.ts` buộc token bằng prototype. `--input` là chỗ đầu tiên cố ý khác, chỉ ở chế độ thường: ghi vào danh sách ngoại lệ kèm lý do, vì lời của chủ dự án đến sau prototype. Ở `prefers-contrast: more` vẫn phải bằng prototype.
- Viền ô 3,29 sát ngưỡng 3.
- Viền nút phụ dưới 3:1. Chấp nhận được vì chữ của nút, không phải viền, cho biết đó là nút; chế độ tương phản cao và màu bắt buộc vẫn có viền rõ.

## Fresh read

Understood as: thay nét đen, khay xám và chân hộp xám bằng một mặt trắng với nét mảnh, sửa tận gốc ở `packages/ui`, dựng lại các màn đang có, và đo để không quay lại.

Points: 10, used: 10

Different from what the owner asked: ba điều sau.

- Nút giữ hình tròn dù phiếu nghiêng về góc nhỏ: vẻ đã chốt của prototype, và cả hai trang chủ dự án dẫn đều dùng nút tròn.
- Tổng quan được dựng lại, không chỉ đổi màu: ba nút xếp hàng là phần lấy sẵn của base mà chủ dự án chê.
- Nhận trước một phần của phần 6 và 7b, để hộp thoại không phải sửa hai lần.
