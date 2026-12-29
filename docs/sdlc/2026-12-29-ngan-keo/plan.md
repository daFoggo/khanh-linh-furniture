# Plan: ngăn kéo

Spec: [spec.md](spec.md). Base: nhánh `khong-vien` sau khi nó vào `main`.

Standards: `.claude/rules/features.md`, `docs/ui.md`, `docs/testing.md`; skill `ui-flow`, `shadcn`, `tanstart-base`.

1. **Vuốt rồi `cancel()`.** Dựng `packages/ui/src/components/drawer.tsx` từ bản `base-nova`, mẫu ở trang mẫu, và test kéo bằng ngón tay ở Chromium và WebKit: đóng, về chỗ cũ khi bị giữ. Đây là điều spec còn ghi `unproven`; hỏng thì dừng và sửa spec.
2. **`WorkDialog`.** Chọn kiểu lúc mở; `apps/web/e2e/drawer.spec.ts` cho yêu cầu 1, 2, 3, 5, 7; `unsaved.spec.ts` chạy thêm ở 390 px. Bàn phím ảo và màn rất thấp ở `gallery.spec.ts`.
3. **Menu bên.** `sidebar.tsx` dùng `Drawer`; xóa `sheet.tsx` cùng mẫu; `layout.spec.ts`.
4. **Tài liệu và ảnh.** `docs/ui.md`, bảng "What keeps typed text" của `docs/forms.md`, `docs/product/design-system.md`; ảnh ở 390 và 320 px, chữ 200%, ít chuyển động, màu bắt buộc.

Rủi ro: hai cây dùng chung nội dung, nên `DialogTitle` và `DialogClose` phải chạy trong gốc của `Drawer`; kiểm ở bước 1.
