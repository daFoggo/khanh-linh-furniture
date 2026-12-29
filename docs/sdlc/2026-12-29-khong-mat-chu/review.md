# Không làm mất chữ đang gõ: review

Status: open. Base: `46a6c1e`. Nhiều nhất ba vòng.

## Broken once

Mỗi dòng: phá một mảnh của mã, chạy test, thấy đỏ, rồi trả lại. Cả các test này cũng đã xanh trên mã đúng.

| Test                                                                                                              | Đã phá                                                           | Đỏ                                                                                            |
| ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `packages/db/src/__tests__/users.test.ts`                                                                         | bỏ `collate "vi-x-icu"`                                          | thứ tự của Postgres                                                                           |
| `apps/web/e2e/unsaved.spec.ts`, "Back asks…" ở 390 và 1280, "Forward asks too"                                    | mã trước thay đổi này                                            | không có hộp hỏi                                                                              |
| `apps/web/e2e/unsaved.spec.ts`, "Back asks…" ở 390 và 1280                                                        | chặn cả khi không có chữ gõ dở                                   | Back vẫn hỏi khi chưa gõ gì                                                                   |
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
