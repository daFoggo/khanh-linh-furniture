# Không làm mất chữ đang gõ: review

Status: closed. Base: `692dd68`. Nhiều nhất ba vòng.

Snapshots: R1 `5490cbc`, R2 `da21b8c`.

## Findings

R1, full: must=0 should=1 minor=0. Người bấm thử độc lập: S1–S7 PASS trong Chromium và WebKit, 390 và 1280 px, trên bản dựng thật.

| #   | Mức    | Điều thấy                                                                                                              | Xử lý                                                                                                                                                 |
| --- | ------ | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Should | Bấm "Tới nội dung" thêm một mục lịch sử mà router không biết; gõ dở rồi Back thì hộp còn nhưng địa chỉ sang trang khác | Sửa ở `packages/ui/src/components/page.tsx`: liên kết chỉ dời tiêu điểm, không thêm mục. Đã tìm mọi `href="#…"` trong hai app: không còn chỗ nào khác |

R2, scoped: must=0 should=0 minor=0. Mục 1 đã sửa đúng. Kit có cùng lỗi ở `SkipLink`, sửa ở đó trên nhánh `skip-link-history`.

Thấy khi bấm thử, không tính là lỗi: chỉ trong WebKit, bấm Back ra khỏi app khi đang gửi rồi chọn ở lại thì mất câu trả lời của máy chủ. Dữ liệu đã lưu, chữ còn nguyên và hộp nói "Máy chủ không phản hồi". Ruling: giữ nguyên, vì lời báo đó đúng với những gì trang biết; giá phải trả nếu sai: người dùng mở Lịch sử xem lại một lần.

## Proof

Chạy trên `0672a14`: bản dựng thật, Postgres thật. `pnpm check`, `pnpm knip` và mọi test đơn vị qua. E2e của `unsaved`, `faqs`, `accounts`, `dashboard`, `auth`, `password`, `forms` trong Chromium và `unsaved` trong WebKit: 127 bài qua. `unsaved` trong WebKit thêm tám lượt: 112 trên 112. Chưa chạy trọn bộ e2e; CI chạy.

| Yêu cầu | Kết quả | Bằng chứng                                                                                                                                                                    |
| ------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1       | PASS    | `apps/web/e2e/unsaved.spec.ts`: "Back asks…" ở 390 và 1280 px, "Forward asks too", "Back does nothing while a save is on its way"                                             |
| 2       | PASS    | `apps/web/e2e/unsaved.spec.ts`: "the browser asks before typed text goes with the page", cho tải lại và đóng tab; Back ra khỏi app chưa có test riêng                         |
| 3       | PASS    | `apps/web/e2e/unsaved.spec.ts`: bốn test về phiên hết; ảnh màn `het-phien-1280.png`, `het-phien-390.png`                                                                      |
| 4       | PASS    | `apps/web/e2e/unsaved.spec.ts`: hai test "after another person signed in…"                                                                                                    |
| 5       | PASS    | `faq-errors.test.tsx`, `account-forms.test.tsx`, từng dòng của bảng; `apps/web/e2e/unsaved.spec.ts`: "a save without an answer…"                                              |
| 6       | PASS    | `apps/web/e2e/unsaved.spec.ts`: "a save without an answer…", "an account without an answer…"; ảnh màn `hoi-bo-sau-khong-tra-loi-1280.png`, `hoi-bo-sau-khong-tra-loi-390.png` |
| 7       | PASS    | `packages/db/src/__tests__/users.test.ts`, "the list follows the Vietnamese alphabet"                                                                                         |

## Lỗi thấy trên đường, không sửa ở đây

Trong WebKit, rời một trang khi nó chưa khởi động xong thì trang sau có thể không chạy: nút khóa mãi, log ghi `t.t=new Map`. `$_TSR.h()` của trang mới đã bị gọi trước khi mã của trang mới chạy; nhiều khả năng do trang cũ gọi. Lỗi có ở trang đăng nhập, không liên quan tới thay đổi này. Lặp lại được trong khoảng 4 trên 10 lần: mở `/login`, rồi gọi ngay `location.assign("/login")`. Nguồn: `hydrateStart` của `@tanstack/react-start-client` 1.168.48.

## Broken once

Mỗi dòng: phá một mảnh của mã, chạy test, thấy đỏ, rồi trả lại. Cả các test này cũng đã xanh trên mã đúng.

| Test                                                                                                              | Đã phá                                                           | Đỏ                                                                                            |
| ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `packages/db/src/__tests__/users.test.ts`                                                                         | bỏ `collate "vi-x-icu"`                                          | thứ tự của Postgres                                                                           |
| `apps/web/e2e/unsaved.spec.ts`, "Back asks…" ở 390 và 1280, "Forward asks too"                                    | mã trước thay đổi này                                            | không có hộp hỏi                                                                              |
| `apps/web/e2e/unsaved.spec.ts`, "Back asks…" ở 390 và 1280                                                        | chặn cả khi không có chữ gõ dở                                   | Back vẫn hỏi khi chưa gõ gì                                                                   |
| `apps/web/e2e/unsaved.spec.ts`, "Back asks after the skip link too, and the address stays"                        | mã trước lượt sửa của R1                                         | lịch sử thêm một mục, cả Chromium và WebKit                                                   |
| `apps/web/e2e/unsaved.spec.ts`, "Back does nothing while a save is on its way"                                    | hỏi cả khi đang gửi                                              | hộp hỏi hiện ra                                                                               |
| `apps/web/e2e/unsaved.spec.ts`, "the browser asks before typed text goes with the page"                           | mã trước thay đổi này; chặn cả khi không có chữ gõ dở            | trình duyệt không hỏi; trình duyệt hỏi khi chưa gõ gì                                         |
| `apps/web/e2e/unsaved.spec.ts`, "typed text outlives Back without a connection"                                   | bỏ `stayOnBlockedBack`                                           | trang lỗi thay chỗ hộp                                                                        |
| `apps/web/e2e/unsaved.spec.ts`, "typed text outlives an ended session and is saved after the sign-in"             | mã trước thay đổi này; bỏ phần bọc `onError` của lần lưu         | sang trang đăng nhập; nút lưu kẹt ở trạng thái đang gửi                                       |
| `apps/web/e2e/unsaved.spec.ts`, "typed text outlives a session that ends before the page reads again"             | mã trước thay đổi này                                            | sang trang đăng nhập                                                                          |
| `apps/web/e2e/unsaved.spec.ts`, "typed text outlives a session that ends before Back is pressed"                  | bỏ `stayOnBlockedBack`                                           | sang trang đăng nhập                                                                          |
| `apps/web/e2e/unsaved.spec.ts`, "an ended session leads to the sign-in when nothing was typed"                    | chặn cả khi không có chữ gõ dở                                   | ở lại trang câu hỏi                                                                           |
| `apps/web/e2e/unsaved.spec.ts`, hai test "after another person signed in…"                                        | `enableBeforeUnload` luôn bật                                    | trình duyệt hỏi trước khi tải lại cho người mới                                               |
| `apps/web/e2e/unsaved.spec.ts`, "a save without an answer is not called unsaved"                                  | hộp không nhớ lần không trả lời; `StaleNotice` không đọc điều đó | hộp hỏi nói "is not saved"; lời báo bản cũ không nhắc lần lưu của chính mình                  |
| `apps/web/e2e/unsaved.spec.ts`, "an account without an answer is not called unsaved either"                       | hộp không nhớ lần không trả lời                                  | hộp hỏi nói "is not saved"                                                                    |
| `apps/dashboard/src/features/faqs/__tests__/faq-errors.test.tsx`                                                  | mã trước bước 5                                                  | sửa, khôi phục và lời báo bản cũ dùng lời chung; thêm và ẩn giữ lời hôm nay nên xanh ở cả hai |
| `apps/dashboard/src/features/accounts/__tests__/account-forms.test.tsx`, "… without an answer says where to look" | mã trước bước 5                                                  | đặt lại mật khẩu dùng lời chung; ba việc kia giữ lời hôm nay nên xanh ở cả hai                |
