# Plan: form mở trong ngăn kéo

Spec: [spec.md](spec.md). Base: `main` sau `khong-vien` (`6f33404`).

Standards: `.claude/rules/features.md`, `docs/ui.md`, `docs/forms.md`, `docs/testing.md`; skill `ui-flow`, `shadcn`, `tanstart-base`.

1. **Vuốt rồi `cancel()`.** Lấy `packages/ui/src/components/drawer.tsx` của `kit/main`, đổi theo shop, mẫu ở trang mẫu, và thử kéo bằng ngón tay ở Chromium: đóng, về chỗ cũ khi bị giữ. Đây là điều spec còn ghi `unproven`; hỏng thì dừng và báo.
2. **Form và lịch sử.** `WorkDialog` thành `WorkDrawer`; `account-forms.tsx`, `faq-forms.tsx`, `history-dialog.tsx`; `apps/web/e2e/drawer.spec.ts` từ bản của kit, viết cho trang Câu hỏi và Tài khoản; `unsaved.spec.ts` chạy thêm ở 390 px.
3. **Câu hỏi hai lựa chọn.** `ConfirmDialog` trên `AlertDialog`, giữ lỗi, "người khác vừa sửa" và khóa khi đang gửi.
4. **Menu bên và lint.** `sidebar.tsx` dùng `Drawer`; xóa `sheet.tsx` cùng mẫu; luật cấm `Dialog` và `Sheet` trong app; dòng CSS thừa của web.
5. **Email chép được**, `accounts.spec.ts`.
6. **Tài liệu và ảnh.** `docs/ui.md` ("Open something over the page" của kit), `docs/forms.md`, `docs/product/design-system.md`; ảnh ở 1280, 390 và 320 px, chữ 200%, ít chuyển động, màu bắt buộc.

## Khác với kế hoạch

- `useIsMobile` đổi sang `useSyncExternalStore`: trước đó lần vẽ đầu trả lời "màn rộng", nên ngăn trên điện thoại trượt vào từ bên phải.
- Ngăn và hộp hỏi tự giữ `open` thay vì `defaultOpen`: lần Back thứ hai trên Android không hủy được, ngăn sẽ đóng giữa lúc đang lưu.
- `unsaved.spec.ts` ở 390 px là một project riêng tên `phone` trong `playwright.config.ts`.
- Ở màn thấp, chữ 200%, cả ngăn cuộn chứ không chỉ phần giữa; trang mẫu có test riêng cho hộp và cho ngăn.
- `ButtonGroup` `dialog`: nhãn của nút đầu không xuống dòng, vì "Gõ tiếp" gãy đôi ở 320 px.
- Commit đi theo thứ tự menu bên, form cùng câu hỏi và lint, email: form và câu hỏi nằm chung file nên không tách được.

Rủi ro: `unsaved.spec.ts` là bộ test đắt nhất và dựa vào tên hộp; đổi thành phần, không đổi điều nó đòi.
