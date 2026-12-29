# Mang đợt mới của kit về: review

Status: closed. Base: `5121eb6`, rebase lên `6f33404`. Nhiều nhất ba vòng: R1 đọc cả thay đổi, tối đa hai vòng sau chỉ đọc phần sửa. Viết: Claude Opus 5.6, tiếp phần dở của hai agent trước. Soát: `sdlc:reviewer` và `sdlc:verifier`, hai người mới, không viết dòng nào.

## Findings

Bốn điểm của người đọc spec đã sửa trước vòng 1, xem `## Fresh read` của spec.

**R1, trọn vẹn**, trên `cb9d06d` (snapshot `8113e46`). Counts: must=0 should=0 minor=3. Sửa cả ba trong một lượt:

| #   | Điểm                                                                                                                                | Sửa                                                                                                                              |
| --- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Minor. Phép kiểm trích dẫn từ chối "lệnh trong `docs/kit.md` chỉ liệt kê…", là lời về lệnh; và bỏ qua đường dẫn viết thành liên kết | bỏ "chỉ" trước động từ; đọc cả đường dẫn trong liên kết                                                                          |
| 2   | Minor. Giới hạn ngang 30 px cho qua một cú đẩy 24 px                                                                                | 18 px (16 px trước khi rebase). Chỗ mù còn lại, và chỗ mù người kiểm thấy ở hai trang có nội dung ở giữa, ghi trong `docs/ui.md` |
| 3   | Minor. Trình định dạng đổi `__tests__` thành chữ đậm trong `docs/sdlc/lessons.md`                                                   | đường dẫn đứng trong dấu nháy ngược, cả ở các dòng cũ                                                                            |

**Sau rebase** lên `6f33404`, không xung đột: Tổng quan nhảy 21 px, câu đã ngắn lại; độ trôi ngang lành lớn hơn nên giới hạn ngang là 18, không phải 16; hai chỗ còn bảo chờ `khong-vien` đã sửa.

**R2, chỉ phần sửa**, trên `5e68e8b`, gồm cả phần sau rebase. Verdict: ship. Counts: must=0 should=0 minor=0. Người soát tự chạy `check-sdlc.test.ts`: 72 xanh. Nhắc: "chỉ nói" không trích dẫn nay lọt qua phép kiểm, là giá của lần sửa điểm 1; hạn trả của món nợ về chữ tiếng Anh và nút không tên trong `packages/ui` đã tới, nên đổi thành việc kế tiếp chạm `packages/ui`.

**CI đỏ sau R2**, trên `9010c88`: `/dashboard` nhảy 21 px và `/dashboard/password` nhảy 20 px ở 390 px, chỉ trên Linux, vì phông tạm ở đó có bề rộng khác. Sửa gốc: `@font-face` cho Arial, Liberation Sans và Roboto với `size-adjust` đo từ Allo; giới hạn ngang hạ từ 18 xuống 10.

**R3, chỉ phần sửa đó**, trên `d8c281f`. Counts: must=1 should=0 minor=2. Sửa cả ba:

| #   | Điểm                                                                                                                | Sửa                                                                                                                                                                                                                                                    |
| --- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Must. CI vẫn đỏ: không còn nhảy dòng, nhưng ở 1440 px nút dời ngang 12 px, cột dời 10,6 px, trong khi hồ sơ ghi 4,8 | Đo trong container Linux: Chromium ở đó làm tròn bề rộng từng chữ cái tới pixel nguyên, cả với Allo ("Thêm câu hỏi" 94 px thay vì 89). Điện thoại không làm vậy, nên trình duyệt của e2e chạy với `--font-render-hinting=none`. Giới hạn 10 giữ nguyên |
| 2   | Minor. Món nợ về chữ tiếng Anh hẹn trả ở lần sửa `packages/ui` kế tiếp, mà lần này đã là lần đó                     | hẹn rõ: lần sửa component kế tiếp                                                                                                                                                                                                                      |
| 3   | Minor. Plan còn nói không đụng `packages/ui`                                                                        | plan ghi chỗ khác và lý do                                                                                                                                                                                                                             |

Một Must sửa sau vòng ba nên có thêm một lượt soát hẹp, theo luật của repo.

**Lượt soát hẹp thêm**, trên `8e1f0fa`: Verdict: ship. Counts: must=0 should=0 minor=0. CI 52479574072 xanh, cả 390 và 1440 px. Chưa đo: còn cách giới hạn 10 px bao nhiêu trên Linux.

## Proof

Người kiểm chạy trên `cb9d06d`, trong một bản sao riêng.

| Yêu cầu | Kết quả | Bằng chứng                                                                                                                                                                                                        |
| ------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1       | PASS    | `git rev-parse HEAD:<tệp>` bằng `kit/main:<tệp>` ở cả 6 tệp của bốn skill; `git ls-files -s` thấy bốn liên kết 120000                                                                                             |
| 2       | PASS    | `docs-links.test.ts` và `skills.test.ts`: 116 xanh, 25 bỏ qua; đọc diff                                                                                                                                           |
| 3       | PASS    | `playwright test layout-shift --project=chromium`: 4 xanh. Đặt lại câu cũ: đỏ ở 390 px, `Received: 20`. Khối đến muộn 40 px: đỏ ở hai cỡ. Thêm 60 tài khoản hoặc 40 câu hỏi: vẫn 4 xanh                           |
| 4       | PASS    | `git commit` thật có hook: từ chối khi không hồ sơ, không số, sai thứ tự; nhận `limit 4, healthy 1, broken 20`. Spec ngày 30/12 không trích thì bị từ chối với động từ Việt và Anh, hồ sơ ngày 29/12 không bị xét |
| 5       | PASS    | một câu đứng ở cả `docs/ui.md` và `docs/testing.md` làm `docs-links.test.ts` đỏ                                                                                                                                   |
| 6       | PASS    | đọc `CLAUDE.md` và `docs/sdlc/README.md`, như spec yêu cầu                                                                                                                                                        |
| 7       | PASS    | `taskkill /F /T` giữa chừng chỉ để lại `test-results/lint-*`; `git status --porcelain` rỗng, `pnpm check` và `pnpm knip` trả 0                                                                                    |
| 8       | PASS    | đọc `CLAUDE.md`, `docs/kit.md`, và `git diff 010fb34..309225e`                                                                                                                                                    |
| Cả bộ   | PASS    | `pnpm test:e2e`: 332 xanh và 259 xanh, 24 bỏ qua, không bài nào đỏ                                                                                                                                                |

## Broken once

| Test                                                                                                                 | Đã phá                                                                                                                              | Đỏ                                                                                                                                                                             |
| -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `apps/web/e2e/layout-shift.spec.ts`, chiều dọc: limit 4, healthy 0, broken 20                                        | câu cũ ở trang Câu hỏi; rồi, lần khác, cả trang bị đẩy xuống 40 px sau khi tải 150 ms; câu cũ ở Tổng quan trên giao diện không viền | câu cũ: `/dashboard/faqs` ở 390 px dời 20 px. Bị đẩy: cả bảy lượt mở ở hai cỡ, 20 px (trang có nội dung ở giữa) hoặc 40 px. Tổng quan ở 390 px trên Windows: 21 px             |
| `apps/web/e2e/layout-shift.spec.ts`, chiều ngang: limit 10, healthy 4.8, broken 13.4                                 | phông tạm chưa kéo cho vừa Allo; rồi, lần khác, cả trang bị đẩy sang 24 px sau khi tải 150 ms                                       | bốn trang của dashboard ở hai cỡ, `/` và `/login` ở 390 px: từ 24 px. Ở 1440 px `/` và `/login` chỉ dời 12 px nên xanh. Phông tạm chưa kéo: 12,2 trên Windows, 13,4 trên Linux |
| `apps/web/e2e/layout-shift.spec.ts`, "a small thing that jumps counts beside five large ones that drift"             | chỉ tin danh sách năm phần tử của trình duyệt                                                                                       | dời xuống 0 thay vì 100 px                                                                                                                                                     |
| `apps/web/e2e/layout-shift.spec.ts`, "small jumps add up, and so does one there and back"                            | xét từng lần dời riêng; rồi, lần khác, chỉ so chỗ trước và sau mà không cộng dồn                                                    | mười bước 4 px: 4 thay vì 40; nhảy 40 px rồi về: 40 thay vì 80                                                                                                                 |
| `tooling/__tests__/check-sdlc.test.ts`                                                                               | bỏ lời gọi `limitProblems`, rồi `quoteProblems`, trong `tooling/check-sdlc.ts`                                                      | năm ca của "a limit", hai ca của "a cited doc in a spec", và ca "a part of a change has a review of its own"                                                                   |
| `tooling/__tests__/check-sdlc.test.ts`, "knows the verbs of our own specs, which are in Vietnamese"                  | viết trước khi `tooling/check-sdlc.ts` biết động từ tiếng Việt                                                                      | đúng bài đó                                                                                                                                                                    |
| `tooling/__tests__/check-sdlc.test.ts`, "reads a path that is written as a link", và ca "chỉ liệt kê" trong bài trên | viết trước khi sửa `citedDoc`                                                                                                       | cả hai bài                                                                                                                                                                     |
| `tooling/__tests__/docs-links.test.ts`                                                                               | thêm "Measure radii, contrast and widths." vào `docs/ui.md`                                                                         | "no sentence of five words or more repeats across guides and skills"                                                                                                           |
| `tooling/__tests__/skills.test.ts`                                                                                   | đổi liên kết của `ui-research` thành junction                                                                                       | "Claude Code reads every skill through a relative link", nêu tên `ui-research`                                                                                                 |
| `tooling/__tests__/lint-prototype.test.ts`                                                                           | tắt `prototype/no-import` trong `vite.config.ts`                                                                                    | cả tám chỗ bị cấm                                                                                                                                                              |
| `tooling/__tests__/lint-classes.test.ts`                                                                             | tắt `tailwind/no-unknown-classes` trong `vite.config.ts`                                                                            | cả ba chỗ                                                                                                                                                                      |

Ngoài test:

- Test lint bị dừng (`taskkill /T /F`) khi đủ 12 mẫu thử trên đĩa: git status không đổi, không mẫu nào trong mã nguồn, `pnpm knip` và `vp check` vẫn 0. Trước đây lượt dừng để lại 12 tệp.
- `openAs` cũ: 2 trên 14 lượt trên Linux hỏng vì thấy hai nút menu. Bản mới: 18 trên 18.
