# Khánh Linh, bản thiết kế mẫu

Luật ở tệp này chỉ dùng cho `prototype/`. Mọi lệnh và đường dẫn tính từ thư mục này.

Web bán nội thất bằng HTML, JavaScript thuần và Tailwind CSS v4. Không framework, không thư viện giao diện. Đừng thêm.

## Trước khi sửa giao diện

1. Đọc `design/DESIGN.md`: quy tắc màu, chữ, khoảng cách, giọng văn và những điều chủ shop đã chốt.
2. Tìm trong `design/COMPONENTS.md`: component có sẵn, hàm vẽ nó và khi nào dùng.
3. Lấy giá trị từ thang Tailwind và vai trò trong `design/src/theme.css`. Không viết số riêng, không dùng giá trị trong ngoặc vuông như `p-[13px]`.

Khi các nguồn nói khác nhau: giá trị theo `theme.css`, cách dùng theo `DESIGN.md`, kể cả khi trang cũ làm khác.

## Sửa CSS

- Sửa trong `design/src/`, rồi chạy `node tools/build.mjs` (thêm `--watch` để tự dựng). `design/css/` là bản dựng: commit cùng, đừng sửa tay.
- Component viết bằng class trong `@layer components`: `--spacing(4)`, `var(--text-sm)`, `var(--radius-card)`, `theme(--breakpoint-md)`. Chỉnh một chỗ thì thêm tiện ích (`mt-4`) vào HTML.
- Thêm class tiện ích vào HTML hay JS cũng phải dựng lại.
- Lần đầu: `cd tools && pnpm install`. Dùng pnpm, không dùng npm. Chạy `pnpm test` lần đầu thì thêm `pnpm exec playwright install chromium webkit`.

## Dễ làm sai

- Đầu trang, chân trang chép tay ở mọi trang. Bản gốc là `design/index.html`: sửa ở đó rồi chép sang các trang còn lại.
- Sửa CSS hay JS xong phải chạy `node tools/build.mjs`: lệnh này cũng đổi mã `?v=` ở mọi trang, nếu không khách thấy bản cũ.
- Icon chép vào từng trang, bản gốc là `design/mau.html`. Thêm icon thì thêm ở đó trước.
- Giá, phí, ngày giao, bảo hành lấy từ `RULE` trong `design/app.js`. Không gõ lại số. Trong HTML, đặt số vào thẻ có `data-rule` (khóa trong `SAY` của `app.js`); chữ viết sẵn chỉ để đọc khi không có JavaScript.
- Thêm trang: chép khung từ `design/ho-tro.html`. CSS riêng đặt ở `design/src/<trang>.css`, lệnh dựng tự nhận; thêm một dòng `@import` vào `tools/lint.css` để linter biết class. Ghi trang mới vào `docs/so-do-trang.md`.
- Mã, chú thích và tài liệu viết tiếng Việt, theo cách đặt tên của tệp đang sửa.

## Kiểm

- `node tools/test-design.mjs`: vài giây, không cần mở web. Kiểm thang Tailwind, tài liệu và tương phản của các cặp màu bày ở `design/mau.html#mau-sac`; thêm cặp màu mới thì thêm vào bảng đó.
- `cd tools && pnpm lint`: ESLint soát class trong HTML và JS, Stylelint soát CSS. Chạy cả hai lệnh sau mỗi lần sửa CSS, HTML hay JS; sửa tài liệu thì chạy `test-design`.
- `cd tools && pnpm test`: mọi bài thử, gồm mua hàng trên Chromium và WebKit. Cần web mở ở cổng 4829: `python -m http.server 4829 --directory design`.
- Sửa giao diện thì xem tận mắt ở 1440, 820, 390 và 320px. Component thì xem ở `design/mau.html`.
