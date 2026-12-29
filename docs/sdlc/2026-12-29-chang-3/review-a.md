# Chặng 3, phần A, chỉ còn tiếng Việt: review

Status: closed. Base: `83ac6f5` (trước khi rebase: `861f86f`). Snapshot: `739cb3e`. Nhánh `chi-tieng-viet`. Nhiều nhất ba vòng; vòng 1 do agent chính chạy.

## Đã chọn khi làm

- Giữ Paraglide với một ngôn ngữ. Nó cho `m.key()` có kiểm tên và tham số, và mỗi trang chỉ tải chữ mình dùng. Bỏ nó thì phải tự viết phần đó và sửa mọi component. Phần chọn ngôn ngữ của nó không còn dùng ở đâu.
- `/vi/...` cũ trả 308, giữ câu truy vấn. Việc này nằm ở cửa vào chung của hai app, không ở `routeRules` của Nitro: đã chạy thử, luật `/dashboard/vi/**` về `/dashboard/**` bị h3 lặng lẽ bỏ qua.
- Các dấu `/` đầu của phần còn lại gộp thành một, nên `/vi//evil.example` ở lại trên web.
- `/en/...` chưa từng có, vì tiếng Anh vốn không có tiền tố, nên vẫn là 404. Địa chỉ không tiền tố trước đây hiện tiếng Anh, nay hiện tiếng Việt.
- `og:locale` là `vi_VN` thay cho `vi`: Open Graph đòi cả vùng.
- `tooling/check-sdlc.ts` nhận `review-<phần>.md`, cùng luật với `review.md`.

Test bỏ đi vì thứ nó kiểm không còn: nút ngôn ngữ đang chọn khi máy ép màu; liên kết giữa hai app giữ ngôn ngữ. Test chạy hai lần, mỗi ngôn ngữ một lần, nay chạy một lần bằng tiếng Việt.

## Vòng 1, trọn vẹn

Counts: must=0 should=0 minor=1. Người soát chạy thêm nhiều địa chỉ dễ dẫn ra khỏi web, địa chỉ nào cũng ở lại trên web và không quay vòng.

- Minor: dòng ngày 27/12 trong `docs/sdlc/lessons.md` mất dấu gạch dưới của một đường dẫn, nên ai chép ra sẽ không tìm thấy gì. Đã sửa: chỉ nêu tên tệp và ngày bỏ. Chỉ sửa chữ, nên không có vòng 2.

Người kiểm bằng cách dùng (bản dựng thật, cơ sở dữ liệu riêng) cho cả hai mục PASS: mọi màn và lỗi đều là tiếng Việt, trình duyệt đòi tiếng Anh vẫn nhận tiếng Việt, địa chỉ cũ trả 308 và giữ câu truy vấn, đăng nhập với địa chỉ cũ về đúng trang.

## Proof

Chạy trên bản chụp `00ad603`: bản dựng thật, Postgres thật. `pnpm check`, `pnpm knip`, `pnpm test` đều thoát 0. Trọn bộ e2e, Chromium và WebKit: 242 bài qua.

| Yêu cầu                          | Kết quả | Bằng chứng                                                                                                                                                                                                                               |
| -------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3, chỉ còn tiếng Việt            | PASS    | `tooling/__tests__/messages.test.ts`; `apps/web/e2e/language.spec.ts`: "no page offers another language", "a browser in another language gets the same page"; ảnh `dang-nhap`, `tong-quan`, `cau-hoi`, `menu-tai-khoan` ở 1280 và 390 px |
| 3, địa chỉ không còn `/vi`       | PASS    | `apps/web/e2e/language.spec.ts`: 15 địa chỉ cũ trả 308 về địa chỉ mới, "the dashboard moves an old address by itself too", "an old link into the dashboard survives the sign-in"                                                         |
| Địa chỉ cũ không dẫn ra khỏi web | PASS    | `packages/core/src/request/__tests__/old-address.test.ts`; `apps/web/e2e/language.spec.ts`: "a sign-in with /vi//evil.test/x stays on this site"                                                                                         |

## Broken once

Mỗi dòng: phá một mảnh của mã, chạy test, thấy đỏ, rồi trả lại.

| Test                                                      | Đã phá                                                    | Đỏ                                                                                     |
| --------------------------------------------------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `apps/web/e2e/language.spec.ts`                           | mã trước thay đổi này                                     | 23 trên 27 bài; bốn bài xanh là `/video`, `/en/login`, `/dashboard/video` và `//login` |
| `packages/core/src/request/__tests__/old-address.test.ts` | không gộp dấu `/`; bỏ câu truy vấn                        | bốn địa chỉ `evil.test`; ba địa chỉ có câu truy vấn                                    |
| `apps/web/src/__tests__/server.test.ts`                   | không chuyển địa chỉ; không gộp dấu `/`                   | "an old address moves before the page is drawn", cả hai lần                            |
| `tooling/__tests__/messages.test.ts`                      | thêm `apps/web/messages/en.json`; thêm `en` vào `locales` | "holds Vietnamese only"; "is Vietnamese, from the shared texts and its own"            |
| `tooling/__tests__/check-sdlc.test.ts`                    | bản cũ của `tooling/check-sdlc.ts`                        | "a part of a change has a review of its own, judged like any other"                    |
