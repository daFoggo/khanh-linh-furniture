# Plan: Không làm mất chữ đang gõ

Spec: [spec.md](spec.md). Base: `lam-sach` ở `46a6c1e`, chuyển lên `main` khi PR 11 merge.

Standards: `.claude/rules/features.md`, `docs/forms.md`, `docs/auth.md`, `docs/testing.md`. Test đỏ trước cho từng bước, và mỗi test mới chạy cả trên mã đúng lẫn mã đã phá.

1. **Tên theo tiếng Việt.** `packages/db/src/users.server.ts`, `listUsers`. Test trên Postgres trong `packages/db/src/__tests__/users.test.ts` với bảy tên của mục 7.
2. **Chặn rời trang.** `apps/dashboard/src/components/work-dialog.tsx`: `useBlocker({ shouldBlockFn, disabled: !isDirty, enableBeforeUnload })`. `apps/web/e2e/unsaved.spec.ts` mới: Back khi có và không có chữ gõ dở, khi đang gửi; hộp `beforeunload`; 390 và 1280 px. `playwright.config.ts` thêm project `webkit` với `testMatch: "unsaved.spec.ts"`. Thêm khi làm: `apps/dashboard/src/router.tsx` không tải lại trang sau một lần Back bị chặn. Router tự tải lại lúc đó; phiên đã hết hay mất mạng thì lần tải ấy gỡ mất hộp, dù cái chặn vẫn chạy.
3. **Hết phiên.** `apps/dashboard/src/router.tsx` bọc `mutationCache.config.onError` để không chờ; `WorkDialog` hiện lời báo với liên kết `target="_blank"`; `FormError` trả `null` cho lời chuyển hướng. E2e: lưu khi hết phiên, đăng nhập ở tab khác, lưu lại; và phiên hết lúc trang tự đọc lại. Test đang có "a write without a session says that the session has ended" (`dashboard.spec.ts`) đổi theo: nó gõ rồi mới xóa cookie, nên giờ hộp ở lại.
4. **Người khác đăng nhập.** Một hàm tải lại dùng chung trong `packages/core/src/request/`, cho `server-fn-fetch.ts` và `features/auth/queries.ts`. E2e: có chữ gõ dở, người khác đăng nhập ở tab kia; bấm lưu, và quay lại tab; không hộp nào hỏi, không có gì được ghi.
5. **Lời báo đúng.** `WorkDialog` nhận `error`, nhớ `isUnsure` cho tới khi lưu được (hộp đóng). Bốn lời của mục 5; `StaleNotice` nhận `isUnsure`. Khi làm: `StaleNotice` và `FaqError` đọc nó từ `UnsureContext` của `WorkDialog`, nên không hộp nào phải tự nhớ và chuyền tay. Chuỗi ở `apps/dashboard/messages/vi.json` và `en.json`. Test component; e2e: `page.route` cho máy chủ lưu thật rồi cắt trả lời.
6. **Tài liệu và hồ sơ.** `docs/auth.md` (hết phiên khi đang gõ), `docs/forms.md` (hộp có chữ gõ dở được bảo vệ thế nào), `verify-web` nếu bảng tính năng nhắc tới; `review.md` với `## Broken once` và `## Proof`.

Rủi ro: `useBlocker` chặn cả lần chuyển trang của chính app sau khi lưu xong. Hôm nay không hộp nào làm vậy; test "Back đi luôn khi không có chữ gõ dở" và các bộ e2e đang có giữ điều đó.
