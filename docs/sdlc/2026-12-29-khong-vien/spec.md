# Spec: Không viền, không bóng; trạng thái thể hiện bằng nền, hình khối và dấu

Status: approved (chủ dự án ủy quyền ngày 28/12/2026). Source: chủ dự án, 29/12/2026, sau khi xem [giao diện sạch](../2026-12-29-giao-dien-sach/spec.md) trên bản chạy. Record: none

## Intent

"Form, table trông rất bẩn. Kết hợp shadcn và Material (đặc biệt là shape) cùng các style tôi gửi: clean, no border hoặc less. Ngoài no border thì còn cả no shadow, hoặc chỉ cho một số component đặc biệt. Không có border thì các trạng thái phải có cách khác để thể hiện." Về vạch đen bên trái hàng đang chọn của một bản thử: "xấu tởm".

Khi xem bản đang dựng, ngày 29/12/2026, về bóng tự vẽ của spec này: "t đã bảo no shadow rồi mà, shadow chỉ khi cần cho các cái đặc thù như dialog, sheet,... hoặc thậm chí cũng ko có luôn, giữ nguyên gốc effect của shadcn ấy". Cùng ngày: có component của shadcn thì dùng component của shadcn. Các dòng dưới đã sửa theo hai câu này.

Mẫu chủ dự án gửi: một dashboard (nền rất nhạt, thẻ trắng, mục đang mở màu mực) và một app đọc bài (ô tìm nền xám nhạt không viền, danh sách không kẻ).

Nguyên nhân: thay đổi trước bỏ khay xám rồi dùng nét kẻ thay vào. Viền ô 3:1, viền mực khi gõ, kẻ dưới mọi hàng và màn che tối sau hộp thoại là thứ làm bẩn.

Ngoài phạm vi: tính năng mới. Bản dựng thử có tìm kiếm, tab và chọn hàng ở trang câu hỏi; app chưa có thì không thêm. Trang cho khách chưa dựng ở `web`. Tương phản chữ, phông, bảng tông nhạt, thẻ món giữ nguyên.

## Requirements

1. **Không viền lúc nghỉ.** Mọi component của `packages/ui` lúc nghỉ không có nét nào nhìn thấy, trừ: ô đánh dấu (không có gì bên trong để nhận ra, nên viền từ 3:1; công tắc thì chính mảng nền của nó đã từ 3:1); đường 1 px quanh ảnh món (đồ màu nhạt không được chìm vào nền); vòng rỗng của trạng thái "Đang ẩn"; nét mảnh quanh chấm màu; dấu gạch chéo; mép 1 px 10% mực mà shadcn vẽ quanh hộp thoại, menu, danh sách của ô chọn và thông báo nổi. Hàng, mục menu, mục thanh bên và lời báo không có vạch, sọc hay nét kẻ ở trạng thái nào. Proved by: `packages/ui/gallery/gallery.spec.ts` đo mọi phần tử của trang mẫu, cả khi mở lớp nổi, theo danh sách ngoại lệ có tên; một test đòi mọi component của `packages/ui` có mặt ở trang mẫu.
2. **Không bóng ở trạng thái nào**, kể cả thẻ, thanh dính, tab đang chọn, rê chuột. Lớp nổi mặc đúng hiệu ứng gốc của shadcn (`base-nova`), không thêm bóng tự vẽ: hộp thoại không bóng; bảng trượt `shadow-lg`; menu, danh sách của ô chọn và ô tìm `shadow-md`; thông báo nổi `shadow-lg`. Proved by: cùng phép đo, đọc `box-shadow`, mỗi lớp được phép có tên.
3. **Nền tách nhóm.** Trang dashboard và thanh bên nền `canvas`, tên trang nằm trên nền, nội dung nằm trên thẻ trắng, không có hộp trong hộp. Đăng nhập là một thẻ trắng trên nền `canvas`; trang mở đầu nền trắng. Trên điện thoại, menu trượt nền trắng để tách khỏi lớp phủ. Lớp phủ sau hộp thoại và bảng trượt là của shadcn: đen 10% và làm mờ nhẹ. Proved by: ảnh các màn; phép đo độ sáng của lớp phủ.
4. **Ô nhập** (một dòng, nhiều dòng, chọn, nhóm ô) theo bảng trạng thái ở dưới. Proved by: `gallery.spec.ts`, một mẫu cho mỗi trạng thái.
5. **Ô không bao giờ trống trơn:** luôn có chữ gợi ý, biểu tượng, đơn vị hay giá trị ở bên trong, vì WCAG 1.4.11 chỉ cho bỏ viền khi nội dung bên trong cho biết đó là ô. Field dùng chung bắt buộc nhận `placeholder` theo kiểu dữ liệu. Chữ gợi ý dạng "Ví dụ: …" và không thay cho nhãn. Ô mật khẩu ghi việc cần làm ("Nhập mật khẩu"), không ghi mật khẩu mẫu. Ô chọn luôn có giá trị nên không cần. Proved by: `pnpm check` đỏ khi thiếu; e2e đi qua mọi form của hai app.
6. **Mỗi trạng thái khác lúc nghỉ ở ít nhất hai điểm, một điểm không phải là màu** (nền đậm nhạt, góc, dấu, độ đậm chữ, vị trí, lời). Hai ngoại lệ: rê chuột chỉ cần nền đổi một nấc, vì con trỏ đã ở đó; thứ bị khóa chỉ cần mờ, và app nói lý do ở gần đó khi biết. Proved by: bảng trong `docs/ui.md`; trang mẫu bày đủ; `gallery.spec.ts` đo hai điểm của từng trạng thái ở ô, nút, chip, hàng, mục menu.
7. **Hình khối theo thang góc của Material 3.** Góc theo vai đang có, không thêm thang mới: thẻ `rounded-card`, hộp thoại và bảng trượt `rounded-panel`, menu 16, ô và hàng 12, hành động và thứ được chọn thì tròn hẳn. Đang nhấn thì góc vuông lại như hôm nay (8, nút lớn 12). Nhóm liền nhau không có dạng riêng: chưa nơi nào dùng nên `ButtonGroup joined` đã bỏ, nút trong nhóm cách nhau bằng khe 8 hoặc 12. Hình có tên (`--shape-*`) không dùng để trang trí nền; chỗ đang dùng (vòng quay, tim, ảnh đại diện, trang trống) giữ nguyên. Proved by: `tokens.test.ts`; `gallery.spec.ts`.
8. **Nút:** đệm theo cỡ 16, 24, 32 px; bên có biểu tượng còn hai phần ba: 12, 16, 24. Nút ở chân hộp thoại trên điện thoại giữ đệm hẹp để hai nút vừa một dòng. Viền (chỉ ở màu bắt buộc) trừ khỏi đệm; hai nút cạnh nhau cùng cao. "Hủy" có mảng nhạt nhìn thấy được. Biến thể `outline` thành mảng nhạt như `secondary`, gộp làm một nếu không còn khác nhau. Proved by: `gallery.spec.ts`.
9. **Bảng:** không kẻ. Hàng cách nhau bằng khoảng trống, hàng trả lời chuột hay bàn phím hiện hình bo 12. Các hàng thẳng cột với tiêu đề. Dưới 768 px đọc như danh sách. Proved by: `apps/web/e2e/faqs.spec.ts`, `accounts.spec.ts`, `layout.spec.ts`; ảnh.
10. **Tương phản cao và màu bắt buộc:** `prefers-contrast: more` trả lại viền 1 px cho thẻ, ô, nút, chip, lớp nổi; màu bắt buộc thì nút, ô, chip và lớp nổi có viền của hệ thống; đường dẫn trong menu, hàng và mục menu không cần, vì chữ của chúng và màu Highlight khi focus đã nói (câu trước đây ghi "mọi thứ bấm được", rộng quá). Ở tương phản cao, nút con mắt nằm trong ô không cần mép riêng. Proved by: `access.spec.ts`, `gallery.spec.ts`.
11. **Không mất gì đang có:** vòng focus từ 3:1 ở mọi thứ (mục menu và mục của danh sách chọn hôm nay chưa có, nay có nét 2 px trong mép khi dùng bàn phím), chữ từ 4,5:1 cả trên nền khi rê chuột và nền đỏ nhạt, chữ 200%, 320 px, vùng bấm 40 và 44 px, dung lượng trang mở đầu dưới 200 KB, chữ đang gõ không mất. Proved by: các bộ test đang có; `tokens.test.ts`.

## Design

### Bảng trạng thái của ô nhập

| Trạng thái           | Nền                         | Khác nữa                                            |
| -------------------- | --------------------------- | --------------------------------------------------- |
| Nghỉ                 | `field`                     | chữ gợi ý, biểu tượng, đơn vị hay giá trị           |
| Rê chuột             | `field-hover` (thêm 4% mực) | con trỏ gõ chữ                                      |
| Đang gõ              | trắng                       | nét 2 px màu `ring` nằm trong mép, không gì xê dịch |
| Sai                  | đỏ rất nhạt                 | lời báo có biểu tượng ở dưới ô                      |
| Sai, đang gõ         | trắng                       | nét 2 px màu đỏ, lời báo còn nguyên                 |
| Khóa                 | rất mờ                      | chữ phụ                                             |
| Trình duyệt điền sẵn | `field`                     | không đổi sang vàng                                 |

Không có ô "chỉ đọc" hay "đang lưu": chưa form nào có, và lúc lưu thì nút bấm đã nói. Không có biểu tượng trong ô khi sai hay khóa: lời báo ở dưới đã có, và ô giữ nguyên là một phần tử.

Ô chọn là `select` của shadcn (Base UI) thay cho `native-select`: cùng nhãn, dòng giúp, lời báo và `aria-invalid` như trước. Trước khi trang sẵn sàng thì ô bị khóa, như nút gửi. Danh sách mặc hiệu ứng gốc, mục theo dòng "Mục menu" ở dưới.

### Token

Đổi trong `packages/ui/src/styles/globals.css`: `--canvas` là `zinc-100`; `--field` là mực 7%, `--field-hover` mực 11%, trong suốt nên thấy được cả trên thẻ trắng lẫn trên `canvas`; thẻ trắng; `--ring` là xanh `primary` (trên nền mực thì trắng như hôm nay); `--overlay` là đen 10%. Không có token bóng. `--input` giữ cho các ngoại lệ cần 3:1; `--border` chỉ còn cho `prefers-contrast: more` và nét quanh chấm màu; `--field-ring` bỏ.

### Component khác

| Component               | Trạng thái                                                                                                                          |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Nút                     | rê: đậm hơn; nhấn: góc 8; khóa: mờ và con trỏ cấm; bận: giữ màu, vòng quay                                                          |
| Nút biểu tượng          | rê: nền tròn; nhấn và đang mở: góc 8                                                                                                |
| Chip, bộ lọc            | chọn: nền mực như hôm nay, thêm dấu tích                                                                                            |
| Tab, nhóm chọn một      | nhóm nền `field`, mục chọn nền trắng tròn hẳn, không bóng                                                                           |
| Mục thanh bên           | rê: `field`, chữ mực; đang mở: mực đặc, tròn hẳn                                                                                    |
| Mục menu, mục danh sách | rê: `field`; bàn phím: thêm nét 2 px trong mép; chọn: đậm chữ và dấu tích; khóa: mờ                                                 |
| Hàng                    | rê (chỉ khi bấm vào hàng thì mở việc) và nút trong hàng đang focus: `field`, góc 12; chọn: chưa có nơi dùng, chỉ bảo đảm không vạch |
| Lời báo, thông báo nổi  | biểu tượng khác hình cho từng loại, dòng đầu nói chuyện gì                                                                          |
| Trạng thái              | chấm đặc, vòng rỗng, ổ khóa, luôn kèm chữ                                                                                           |

Thành phần nào chưa có nơi dùng (hàng chọn, tab, ô ảnh) thì chỉ sửa cái đang có trong `packages/ui`; dạng mới chờ tính năng cần nó.

### Các màn

Dashboard: Tổng quan, Câu hỏi, Tài khoản, Mật khẩu, mọi hộp thoại, trang lỗi và 404. Trang lỗi tĩnh ở `packages/core/src/errors/error-page.ts` tự ghi màu, sửa cùng kiểu. `web`: mở đầu, đăng nhập. Bản dựng thử và ảnh của nó là đích nhìn (`C:/Users/Foggo/AppData/Local/Temp/kl-nhin/borderless/b/`, thư mục tạm); chỗ nào khác thì spec này thắng.

Tài liệu: `docs/product/design-system.md` ghi lời của chủ dự án và sửa các dòng Borders, Fields, Surfaces, Dashboard, References, Refused; `docs/ui.md` thêm mục "Trạng thái không cần viền".

## Thứ có sẵn đã xem

| Việc                      | Đã xem                                                                                                                                                                | Dùng gì                                             |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Ô không viền có đạt không | [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast): ô chỉ khác nền dưới 3:1 thì không đạt; có nội dung nhìn thấy ở trong thì không cần viền | yêu cầu 5                                           |
| Trạng thái của ô nền đặc  | Token của Material Web: rê 8% mực, focus nét 2 px `primary`, lỗi nét đỏ, khóa 4% nền                                                                                  | rê và focus; nét dưới của Material bỏ, vì là nét kẻ |
| Thư viện có ô không viền  | HeroUI `flat`: rê đậm một nấc, lỗi nền đỏ nhạt; Radix `soft`: focus nét 2 px; Chakra `subtle`: vòng nằm trong mép                                                     | cách đó, trên component shadcn đang có              |
| Cấu trúc                  | component shadcn trong `packages/ui`                                                                                                                                  | sửa tại chỗ, không thêm lớp hay thư viện            |
| Góc và hình               | thang góc M3; `--shape-*`, `rounded-*` đã có                                                                                                                          | dùng                                                |
| Skill giao diện           | `better-ui` khuyên giữ viền ô nhập; không skill nào nói về trạng thái khi bỏ viền                                                                                     | theo chủ dự án, viết phần thiếu vào `docs/ui.md`    |
| Giữ cho không quay lại    | phép đo nét trong `gallery.spec.ts`                                                                                                                                   | mở rộng: nét nhìn thấy, bóng, hai điểm khác         |

## Approaches considered

Ba bản dựng độc lập trên cùng bảy màn: **A** trang trắng, không thẻ; **B** nền nhạt, thẻ trắng; **C** mảng màu và nhóm góc bo của Material 3. B được chọn, gần mẫu của chủ dự án nhất; từ C lấy xám trung tính, chữ gợi ý ở mọi ô và cách nhóm góc. Lớp phủ tối của C và vạch bên hàng của nó bị loại.

## Safe because

- Component giữ tên và cách dùng; chỉ `placeholder` thành bắt buộc, và `pnpm check` chỉ ra từng chỗ. Đã thử: `placeholder` thành bắt buộc ở `packages/core/src/form/components/`, `packages/ui` không đổi vì việc này.
- Trạng thái đọc từ thuộc tính đang có (`aria-invalid`, `disabled`, `readonly`, `aria-current`, `data-*`), nên không đổi hành vi.

## Areas of concern

- Thẻ trắng trên `canvas` chỉ 1,09:1, ô trên thẻ 1,16:1. Đây là cái giá của việc bỏ viền, chủ dự án đã chọn. Mắt kém dựa vào nội dung trong ô, nhãn và chế độ tương phản cao.
- Nhánh [nền giao diện](../2026-12-28-nen-giao-dien/plan.md) phần 7a (đầu trang, bảng Sản phẩm, chân trang) đi song song; bảng Sản phẩm tách khỏi trang bằng nền nhạt, không có bóng.
- Người dùng phải phân biệt chữ gợi ý với chữ đã gõ: màu phụ và "Ví dụ:" lo việc đó.

## Fresh read

Understood as: bỏ viền và bóng lúc nghỉ ở `packages/ui`, thể hiện trạng thái bằng nền, góc, dấu và lời; dashboard thành thẻ trắng trên nền xám nhạt; ô nhập nền xám và luôn có nội dung bên trong; một token bóng cho thứ nổi (điểm này chủ dự án đã bỏ, xem Intent).

Points: 17, used: 17. Bốn điểm làm spec hẹp lại: bỏ ô chỉ đọc, ô đang lưu, biểu tượng trong ô, thang góc 20 và 28.

Different from what the owner asked: chủ dự án nói "no border"; spec giữ viền ở ô đánh dấu, ảnh món, chế độ tương phản cao, và mép mảnh gốc của shadcn ở lớp nổi. Bản đầu của spec còn tự vẽ một bóng riêng dù chủ dự án đã nói "no shadow"; họ phải nói lần thứ hai, và bóng đó đã bỏ. Tôi thêm: chữ gợi ý bắt buộc, danh sách của ô chọn, trang lỗi tĩnh, mọi component có mặt ở trang mẫu.
