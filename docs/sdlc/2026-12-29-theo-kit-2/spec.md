# Spec: mang đợt mới của kit về

Status: approved; chủ dự án đã giao quyền duyệt. Lane M; lưu lại vì có nhiều phần. Source: chủ dự án, 29/12/2026: "tanstart kit có big update, chia các subagent neon high ra mà xử lý" và "nó update còn cả skill, workflow ui các kiểu nhiều thứ đấy, check update cho kĩ". Kit: `010fb34..309225e`, sáu commit. Record: none

Different from what the owner asked: Claude viết chứ không phải Neon, vì Neon hết hạn mức và cùng ngày chủ dự án bảo quay lại Claude. Ngăn kéo và bài đo ô ẩn chưa về, chúng đến sau `khong-vien`. Thêm so với kit: mẫu thử của hai test lint không còn nằm trong mã nguồn; test trang nhảy đo bằng pixel; một câu ở trang Câu hỏi và một câu ở Tổng quan ngắn lại; `openAs` của e2e hết một lỗi tùy thời điểm.

## Intent

Kit có thêm bốn skill giao diện, một test cho trang tự nhảy, ba phép kiểm lúc commit và cách chia việc bằng T3 Code. Mang về những gì hợp với shop, giữ lựa chọn riêng của shop: chỉ tiếng Việt, giao diện riêng, mục `Thứ có sẵn đã xem`, đăng nhập và database riêng.

## Requirements

1. Bốn skill `ui-research`, `break-ui`, `fix-layout-shift`, `mobile-native` giống từng chữ bản của kit, có giấy phép, và Claude Code đọc chúng qua liên kết tương đối. Proved by: `tooling/__tests__/skills.test.ts`, so mã băm của git với `kit/main`.
2. `ui-flow` và `docs/ui.md` nói lúc nào dùng chúng và chỗ nào shop làm khác. Không câu nào trỏ tới thứ chưa có ở đây. Proved by: `tooling/__tests__/docs-links.test.ts`, đọc.
3. Test mở `/`, `/login` và bốn trang của dashboard ở 390 và 1440 px khi chữ và mã đến muộn, và đỏ khi nội dung tự nhảy. Giới hạn tính cho cả lượt tải: nhiều bước nhỏ cộng lại, và một phần nhỏ nhảy vẫn thấy khi nhiều phần lớn cùng dời. Kết quả không tùy số hàng mà test khác đã thêm. Proved by: `apps/web/e2e/layout-shift.spec.ts`.
4. Commit bị từ chối khi giới hạn mới của một test thiếu số đo lành và hỏng, khi spec nói thay một hướng dẫn mà không trích nguyên văn, bằng động từ tiếng Anh hay tiếng Việt (nói, ghi, nêu, kể, viết, liệt kê…). Luật áp cho hồ sơ từ 30/12/2026; commit không hồ sơ thì áp ngay. Proved by: `tooling/__tests__/check-sdlc.test.ts`.
5. Không câu nào từ năm chữ trở lên đứng hai lần trong các hướng dẫn. Proved by: `tooling/__tests__/docs-links.test.ts`.
6. Agent biết chia việc khi có T3 Code: Claude viết, người không viết thì đọc soát, nhà cung cấp thứ hai đọc cùng khi còn hạn mức. Proved by: đọc `CLAUDE.md` và `docs/sdlc/README.md`.
7. Test lint bị dừng giữa chừng không để lại gì trong git status, và test khác không đọc phải mẫu thử. Proved by: dừng thật giữa chừng, `tooling/__tests__/lint-prototype.test.ts`, `tooling/__tests__/lint-classes.test.ts`.
8. `CLAUDE.md` nêu `309225e`, và `docs/kit.md` kể từng phần còn nợ, cả câu chữ và bài học, và đòi một bảng mọi phần đã đổi cho lần sau. Proved by: đọc.

## Từng thay đổi của kit

| Commit    | Thay đổi                                                                                                | Quyết định | Vì sao                                                                                                                    |
| --------- | ------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------- |
| `40fd86d` | Bốn skill, liên kết, `skills-lock.json`                                                                 | mang về    | nguyên văn                                                                                                                |
| `40fd86d` | Giấy phép trong `LICENSES.md`                                                                           | mang về    | thêm đúng một mục, các mục khác là của skill ở shop                                                                       |
| `40fd86d` | Test liên kết tương đối, câu về junction trong `README.md`                                              | mang về    | nguyên văn                                                                                                                |
| `40fd86d` | `ui-flow` gọi các skill theo giai đoạn                                                                  | mang về    | nguyên văn, trừ câu của hai commit sau                                                                                    |
| `40fd86d` | `docs/ui.md`: bảng chọn skill, chỗ skill và repo khác nhau, dòng kiểm trang nhảy                        | sửa        | `break-ui` ở kit đưa số liệu vào một máy chủ giả, shop dùng database thật; bỏ chuyện nhiều ngôn ngữ và nền tối            |
| `40fd86d` | `layout-shift.spec.ts`                                                                                  | sửa        | trang của shop; đo bằng pixel, không bằng phần màn hình; xem Design                                                       |
| `40fd86d` | Bài học về dòng kiểm trang nhảy                                                                         | bỏ         | chuyện riêng của kit, shop có dòng riêng                                                                                  |
| `62a5ff8` | Ba bài học khi soát skill                                                                               | mang về    | cái chắn của chúng nay có ở đây                                                                                           |
| `ffa96a2` | Ba phép kiểm: giới hạn, trích dẫn, câu lặp, cùng test                                                   | mang về    | giữ phần `review-<phần>.md` và `Thứ có sẵn đã xem` của shop; thêm một ca cho `review-<phần>.md` và các động từ tiếng Việt |
| `ffa96a2` | Test trang nhảy thôi chờ theo mili giây                                                                 | mang về    | nguyên văn                                                                                                                |
| `ffa96a2` | Luật T3 Code trong `CLAUDE.md` và `docs/sdlc/README.md`                                                 | sửa        | người viết là Claude                                                                                                      |
| `ffa96a2` | Sửa câu lặp trong `docs/apps.md`                                                                        | mang về    | nguyên văn; `docs/language-and-search.md` có một câu lặp riêng của shop, cũng sửa                                         |
| `ffa96a2` | Hình x-ray, `state-boxes.spec.ts`, câu trong `ui-flow`, `docs/ui.md`, `design-system.md`                | để sau     | đi cùng phần sửa trong `packages/ui`, mà `khong-vien` đang viết lại                                                       |
| `ffa96a2` | Khoảng cách trong `button`, `input-group`, `pagination`                                                 | để sau     | như trên                                                                                                                  |
| `ffa96a2` | `frame.tsx`, trang và bảng Projects                                                                     | bỏ         | shop không có khay `Frame` và các trang đó                                                                                |
| `ffa96a2` | Bài học                                                                                                 | sửa        | lấy bài về ba phép kiểm; bỏ bài về lần thử luật vì hồ sơ của nó ở kit; bài về nút biểu tượng đến cùng bài đo              |
| `8358acb` | Ngăn kéo, form tạo và sửa, `drawer.spec.ts`, luật lint, `docs/forms.md`, "Open something over the page" | để sau     | việc riêng, sau `khong-vien`                                                                                              |
| `59190bc` | Ba bài học                                                                                              | sửa        | lấy hai bài về ý chủ dự án; bài về ô ẩn đến cùng bài đo                                                                   |
| `309225e` | Neon viết mọi mã                                                                                        | sửa        | giữ các luật về lời giao việc, gửi lỗi lại cho người viết, đọc diff; bỏ Neon                                              |
| cả sáu    | Hồ sơ `docs/sdlc/` của kit                                                                              | bỏ         | hồ sơ riêng của kit                                                                                                       |

## Design

- **Trang nhảy.** Kit cộng phần màn hình bị dời, với giới hạn 0,001. Ở shop con số đó lớn theo số hàng, mà mọi test e2e cùng thêm hàng vào một database: `/dashboard/accounts` trên Linux đã là 0,0013 với ba người. Nên test đo bằng pixel, dọc và ngang riêng: nhớ chỗ của mọi phần tử trong màn hình trước khi thả chữ và mã, rồi so lại lúc xong. Danh sách của trình duyệt chỉ có tối đa năm phần tử mỗi lần dời, nên chỉ dùng thêm để thấy cú nhảy rồi trở lại; các lần dời trong đó được cộng dồn. Phần tử bị thay bằng phần tử khác cũng làm test đỏ. Số lành và hỏng ở `review.md`.
- **Lỗi thật tìm ra.** Trang Câu hỏi ở 390 px nhảy 20 px khi chữ Allo đến, vì câu dưới tiêu đề vừa khít một dòng. Câu ngắn lại thì hết. Sau khi rebase lên giao diện không viền, Tổng quan ở 390 px cũng nhảy 21 px vì cùng lý do; câu về trang Câu hỏi ở đó cũng ngắn lại. Gốc là phông thay thế có bề ngang khác. Lần chạy CI đầu cho thấy trên Linux còn hai trang khác nhảy 20 px, nên gốc được chữa ngay ở đây, không để thành nợ: phông tạm trong `globals.css` của `packages/ui` được kéo cho rộng bằng Allo.
- **Mẫu thử lint.** `tooling/lint-probe.ts` dựng cây thư mục giống thật trong `test-results/`, thư mục git đã bỏ qua, và chạy lint với đúng cấu hình của repo. Luật đi theo đường dẫn nên cho cùng kết quả.
- **`openAs`.** Đếm nút menu rồi mới hỏi nó đã bật chưa; giữa hai lần React có thể có hai bản. Nay là một câu hỏi: đúng một nút đang bật.

## Thứ có sẵn đã xem

- Commit của kit là nguồn. Mỗi tệp được trộn ba chiều với bản của shop rồi đọc phần khác.
- Playwright không có phép đo trang nhảy. Trình duyệt có `PerformanceObserver` loại `layout-shift`; danh sách `supportedEntryTypes` của WebKit đi kèm không có loại đó.
- oxlint không đọc mã từ stdin và luật ở đây đi theo đường dẫn. Đã thử chỉ thêm tên mẫu thử vào `.gitignore`: git status sạch, nhưng `pnpm knip` vẫn đỏ vì tệp sót và năm tệp test khác vẫn đọc phải.
- `size-adjust` của CSS chữa gốc của trang nhảy; dùng, với số đo trên 151 câu tiếng Việt của hai app.
- Skill `fix-layout-shift` có bộ đo riêng; không dùng, vì cần cài thêm gói.

## Areas of concern

- Test trang nhảy chỉ chạy trong Chromium. WebKit không báo trang nhảy, và ngừng vẽ khi mã bị giữ lại nên bài này treo ở đó. Đo riêng một lần trong WebKit, so vị trí trước và sau khi chữ đến: không gì dời theo chiều dọc.
- Phông thay thế khác nhau giữa các máy. Đã đo trên Windows và trong ảnh Linux của Playwright; máy của khách có thể khác.
- Cột của bảng vẫn dời ngang tới 4,8 px khi chữ đến; giới hạn ngang 10 px cho qua điều đó. Số cho Roboto đo từ tệp phông của Google, chưa xem trên điện thoại Android thật.
- Trên `/` và `/login` nội dung ở giữa nên chỉ dời một nửa: khối đến muộn cao 8 px, hay ở cửa sổ rộng một cột 24 px, vẫn xanh ở hai trang đó. `docs/ui.md` có ghi.
- Câu chữ của luật T3 Code ở đây khác bản kit đã thử 20 phiên; unproven, accepted: chưa thử lại, vì mỗi lần thử là một phiên mới.
- `khong-vien` đã vào `main` trước thay đổi này; rebase không có xung đột, và trang nhảy được đo lại trên giao diện mới.

## Fresh read

Understood as: mang sáu commit của kit vào shop: bốn skill giao diện, một test trình duyệt cho trang tự nhảy, ba phép kiểm, và luật chia việc bằng T3 Code. Ngăn kéo và test ô ẩn chờ `khong-vien`. Shop còn đưa mẫu thử lint ra khỏi mã nguồn, rút ngắn một câu ở trang Câu hỏi và sửa `openAs`.

Points: 4, used: 4. Người đọc đã chạy thử hai điểm đầu. Sau khi đọc: phép kiểm trích dẫn biết động từ tiếng Việt (1); test đo chính các phần tử, không chỉ danh sách năm phần tử của trình duyệt (2); giới hạn tính cho cả lượt tải (3); `docs/kit.md` kể đủ phần để sau (4).

Khác với điều chủ dự án yêu cầu và phần thêm: xem dòng "Different from what the owner asked" ở đầu.
