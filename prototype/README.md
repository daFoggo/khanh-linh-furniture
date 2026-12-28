# Khánh Linh, bản thiết kế mẫu

Mọi lệnh và đường dẫn dưới đây tính từ thư mục `prototype/`.

Bản thiết kế website bán nội thất: HTML, JavaScript thuần và Tailwind CSS v4. Bản dựng CSS có sẵn trong repo, nên mở xem không cần cài gì. Chưa có máy chủ, nên giỏ hàng và đơn đặt chỉ chạy thử trong trình duyệt.

Ảnh, tên món, giá, địa chỉ, số Zalo và chính sách đều là mẫu. Thay hết trước khi mở bán.

## Xem web

```
python -m http.server 4829 --directory design
```

Mở http://localhost:4829/

## Có gì trong repo

| Đường dẫn | Nội dung |
|---|---|
| `design/` | Bảy trang của web, ảnh, phông chữ |
| `design/DESIGN.md` | Quy tắc thiết kế: màu, chữ, khoảng cách, góc bo, chuyển động, giọng văn |
| `design/COMPONENTS.md` | Mục lục component: có gì, viết bằng gì, khi nào dùng |
| `design/src/` | CSS nguồn. `theme.css` gán vai trò cho thang giá trị của Tailwind |
| `design/css/` | Bản dựng từ `design/src/`, không sửa tay |
| `design/mau.html` | Trang mẫu component với đủ trạng thái |
| `design/app.js` | Danh sách món, giá, chính sách và phần dùng chung của mọi trang |
| `AGENTS.md` | Hướng dẫn cho agent. `CLAUDE.md` trỏ tới tệp này |
| `docs/chuyen-sang-kit.md` | Bảng đối chiếu khi chuyển sang tanstart-kit |
| `docs/so-do-trang.md` | Mỗi trang có gì, cấu trúc đường dẫn, chính sách mẫu |
| `tools/` | `build.mjs` để dựng CSS, bài thử, và `shapes.mjs` để sinh các shape |
| `../.claude/skills/` | Skill thiết kế dùng khi sửa web bằng Claude Code |

## Quyết định đã chốt

- Trọng tâm là bán hàng: danh mục, giá, thông tin mua. Chỉ dùng ảnh tĩnh, không video.
- Không làm 3D, không đo đạc hay xếp phòng, không popup tự bật.
- Gọn, sạch, bo tròn vừa phải. Shape theo Material 3 Expressive, dùng có chừng mực.
- Hộp thoại chỉ trượt nhẹ hoặc hiện dần. Ảnh không tự đổi khi rê chuột.

## Sửa CSS

Sửa trong `design/src/`, rồi dựng lại:

```
cd tools
pnpm install
pnpm build
```

`pnpm dev` tự dựng lại mỗi khi lưu tệp.

## Chạy bài thử

Cần Node.js và `pnpm install` trong `tools/`. Sau đó `node tools/test-design.mjs` kiểm hệ thiết kế trong vài giây, không cần mở web; `pnpm lint` soát class và CSS theo chuẩn Tailwind.

Muốn chạy mọi bài thử thì cần Node.js và web đang mở ở cổng 4829.

```
cd tools
pnpm install
pnpm exec playwright install chromium webkit
pnpm test
```

## Chưa kiểm

iPhone thật, Firefox và trình đọc màn hình.

## Nguồn và giấy phép

- Ảnh: [Amazon Berkeley Objects](https://amazon-berkeley-objects.s3.amazonaws.com/index.html), CC BY 4.0. Đã cắt, tách nền và đổi cỡ. Ảnh gốc của từng món ghi trong `design/img/nguon.json` và `design/img/sp/nguon.json`.
- Phông chữ: [Allo](https://allo.joshpuckett.me/), SIL OFL, xem `design/fonts/Allo-OFL.txt`. Đã rút gọn cho tiếng Việt.
- Shape: tọa độ từ MaterialShapes của AndroidX, Apache 2.0.
- Skill: xem `../.claude/skills/LICENSES.md`.
