# Spec: Nền chung để làm song song ba nhóm tính năng

Status: approved (29/12/2026, chủ dự án giao quyền tự duyệt spec từng chặng). Source: mục 6, 8, 9, 10, 13, 14, 15 của [bản 1](../2026-12-28-ban-1/spec.md); chủ dự án đồng ý làm song song các nhóm tính năng ngày 29/12/2026. Record: none

## Intent

Ba nhóm tính năng sẽ được xây cùng lúc: trang cho khách (chặng 3), món (chặng 4), và nội dung còn lại (chặng 6). Cả ba dùng một database. Hai nhóm sau cùng cần lưu có lịch sử, khôi phục, báo khi người khác vừa sửa, và tải ảnh. Nếu mỗi nhóm tự làm thì có ba kiểu lưu và ba tệp SQL giẫm số nhau.

Chặng này làm các phần đó một lần, và chứng minh bằng một việc thật, trọn từ database tới màn hình: **sửa câu hỏi thường gặp**. Hai nhóm sau chép đúng khuôn đó.

Ngoài phạm vi: đăng món đang là nháp (chặng 4, vì điều kiện "ảnh chính đã tách nền" thuộc về nó); màn sửa của món, phòng, showroom, đợt giảm giá, cài đặt; ô chọn ảnh trong form; trang cho khách; bảng và trang bài viết (chặng 7 làm một mình, nên tự thêm được).

Đọc lại mã đang có thì thấy ba chỗ hổng, chặng này lấp luôn:

- Database mới không có loại hàng nào, mà app chỉ được đọc bảng `category`. Máy chạy thật sẽ không tạo được món đầu tiên, vì lệnh nhập dữ liệu mẫu chỉ chạy ở máy phát triển.
- Lệnh nhập dữ liệu mẫu thêm phòng, câu hỏi, showroom, đợt giảm giá, cài đặt mà không ghi lịch sử. Lần sửa đầu tiên sẽ làm mất nội dung gốc.
- Cài đặt có thể chưa có dòng nào, và chưa ai nói trang khách làm gì khi đó.

## Requirements

1. Món, phòng, đợt giảm giá, câu hỏi, showroom và cài đặt có chung một cách lưu: khóa dòng theo số bản, ghi, tăng số bản, ghi lịch sử, trong một transaction. Lưu trên bản cũ trả `"stale"` và không đổi gì. Proved by: test hai kết nối lưu cùng lúc, lặp 20 lần, với món và câu hỏi.
2. Lịch sử ghi ai, lúc nào, bản đầy đủ, và việc gì: tạo, sửa, ẩn, hiện lại, đăng, khôi phục. Việc tạo cũng ghi, kể cả từ lệnh nhập dữ liệu mẫu. Proved by: test cho tạo, sửa, ẩn, hiện lại, khôi phục với câu hỏi; tạo, sửa, khôi phục với món; test nhập mẫu đếm mỗi mục có một dòng lịch sử.
3. Khôi phục là một lần lưu mới, chỉ đổi nội dung; không đổi đường dẫn, thứ tự, hay trạng thái ẩn. Khôi phục được cả lần khôi phục. Bản cũ không còn hợp khuôn hiện tại thì trả `"unreadable"` và không đổi gì; hôm nay `restoreProduct` ném lỗi ở đó. Proved by: test.
4. Nâng cấu trúc trên database đang có món và lịch sử không làm mất hay sai dòng nào. App vẫn không xóa được dòng có địa chỉ riêng, không sửa được lịch sử. Proved by: test nâng từ hai tệp SQL đang có, đã có dữ liệu; test quyền bằng tài khoản của app.
5. Database mới, chưa nhập gì, đã có đủ loại hàng của prototype và loại "Khác". Chạy lại hay chạy trên database đã có loại thì không thêm trùng, không đổi loại đang có. Proved by: test migrate; test tạo món trên database chỉ mới migrate.
6. Trang Câu hỏi ở `/dashboard/faqs`, cho nhân viên và chủ shop: danh sách theo thứ tự khách thấy, thêm, sửa, ẩn, hiện lại, đổi thứ tự bằng Lên và Xuống. Proved by: e2e từng việc; bài kiểm lớp kiểm của mọi server function có sẵn.
7. Hộp đang có chữ gõ dở thì hỏi trước khi đóng. Người lưu trên bản cũ thấy "Người khác vừa sửa mục này.", chữ đã gõ còn nguyên, có nút "Xem bản mới". Bấm thì bản mới hiện ngay trong hộp, trên các ô đang gõ; lưu lại thì ghi đè có chủ ý, bản kia vẫn nằm trong lịch sử. Proved by: e2e hai trình duyệt.
8. Mỗi câu có Lịch sử: ai, lúc nào, việc gì, nội dung bản đó, và nút Khôi phục ở mọi bản trừ bản hiện tại. Người làm đã bị khóa vẫn hiện tên; dữ liệu nhập bằng lệnh ghi "Hệ thống". Proved by: e2e sửa, khôi phục, khôi phục lần khôi phục.
9. Câu trả lời dùng được các dấu `{coc}`, `{ngay}`, `{xa}`, `{phi}`, `{free}`, `{tra}` để lấy số từ cài đặt, nên đổi cài đặt thì câu trả lời đổi theo. Số viết như ở prototype: `30%`, `2 đến 4` không kèm chữ "ngày", `300.000 ₫`. Một hàm chung thay dấu; màn sửa để nguyên dấu và ghi chúng ở dưới ô, nên không cần có cài đặt. Dấu lạ, hay một dấu ngoặc nhọn lẻ như `{coc`, bị từ chối ngay ở ô, có nói dấu nào dùng được. Proved by: test hàm; e2e gõ dấu lạ.
10. Cài đặt có thêm khóa `legal`, gồm `privacy` và `complaints`: chữ thường, đoạn cách nhau bằng dòng trống, 1 đến 20.000 ký tự (mục 6 của bản 1 cần, khuôn hiện chưa có). Đọc cài đặt trả đủ cả ba khóa, hoặc `undefined` khi còn thiếu một khóa. Trang khách khi đó báo 503 "chưa mở", dashboard vẫn chạy để chủ shop điền; phần giao diện này thuộc chặng 3. Proved by: test hàm đọc; lệnh nhập mẫu ghi `legal` với dòng đầu "Bản mẫu, phải thay trước khi mở web."
11. Tải ảnh qua `POST /dashboard/api/photos`, mỗi yêu cầu một ảnh, thân yêu cầu là nội dung tệp. Xong thì trả 201 và `{ id, width, height, transparent }`; lỗi thì `{ code }`:

    | Khi                                                       | Mã  | `code`                                             |
    | --------------------------------------------------------- | --- | -------------------------------------------------- |
    | khách, hoặc người vừa bị khóa; không chuyển hướng         | 401 | `signed_out`                                       |
    | ảnh không dùng được                                       | 422 | `heic`, `unsupported`, `too_many_pixels`, `broken` |
    | quá 25 MB, dừng đọc ngay ở đó                             | 413 | `too_large`                                        |
    | gửi quá 2 phút                                            | 408 | `too_slow`                                         |
    | đã có sáu ảnh đang nhận hoặc xử lý; trả lời trước khi đọc | 503 | `busy`                                             |
    | database không trả lời                                    | 503 | `unavailable`                                      |

    Trong sáu ảnh đó, hai ảnh được xử lý cùng lúc. Proved by: test route với từng trường hợp; e2e tải một ảnh thật rồi mở nó ở `web`.

12. `web` phục vụ ảnh ở `/anh/<mã>-<rộng>.webp`: đúng kiểu, cache vĩnh viễn, tên khác mẫu thì 404, không bao giờ trả tệp gốc. Proved by: test đường dẫn lạ gồm `..%2f`; e2e.
13. Image Docker của `dashboard` nhận và thu nhỏ được một ảnh; image của `web` phục vụ được ảnh từ cùng thư mục, chỉ đọc. Proved by: `tooling/check-image.sh` gửi ảnh thật qua hai image.

## Design

**Hàm lưu.** `packages/db/src/history.server.ts`, là nơi duy nhất ghi vào `revision`:

- `createWithHistory(db, entity, userId, create)` và `saveWithHistory(db, { entity, id, version, userId, action }, write)`. `write(tx)` ghi nội dung và trả bản đầy đủ để cất, hoặc một lời từ chối; bị từ chối thì cả transaction hủy. Hàm lo khóa dòng, so và tăng số bản, ghi lịch sử.
- `listRevisions(db, entity, id)` và `readRevision(db, entity, id, version)`.

`createProduct`, `saveProduct`, `restoreProduct` chuyển sang dùng hai hàm này, giữ nguyên kết quả trả về và test đang có.

Khuôn của năm loại còn lại (phòng, đợt giảm giá, câu hỏi, showroom, cài đặt) nằm ở `packages/db` từ chặng này, vì lệnh nhập mẫu phải cất đúng khuôn mà chặng 6 sẽ đọc.

**Đổi database**, một tệp SQL:

| Đổi                                                                                                 | Vì sao                                                                                                          |
| --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `revision.entity` nhận thêm `room`, `promotion`, `faq`, `showroom`, `setting`, có ràng buộc `check` | một bảng lịch sử cho mọi loại; cột chữ không có gì chặn tên gõ sai                                              |
| `revision.action`; dòng cũ: bản 1 là `created`, còn lại `saved`                                     | mục 2                                                                                                           |
| `setting.id`, số tự tăng, không trùng; `key` vẫn là khóa chính                                      | lịch sử trỏ bằng số                                                                                             |
| tiện ích `unaccent`                                                                                 | tìm không dấu ở hai nhóm sau                                                                                    |
| các loại hàng, `on conflict (slug) do nothing`                                                      | mục 5. Loại hàng cố định trong bản 1, nên là một phần của cấu trúc. Lệnh nhập mẫu đọc lại chúng thay vì tự thêm |

Chưa có máy chạy thật, nên chỉ database phát triển đã nhập mẫu trước đây có câu hỏi, phòng, cài đặt không có lịch sử, và thiếu `legal`. Không viết mã vá cho nó: `docs/database.md` ghi cách tạo lại database phát triển.

**Không thêm cột** cho thứ suy ra được hoặc chưa ai sửa: món nổi bật ở trang chủ, ảnh đại diện của loại, hình cắt của phòng, loại ảnh phụ. Trang khách chọn chúng theo quy tắc, ghi ở spec của chặng 3.

**Thứ tự** không nằm trong số bản: đưa một câu lên đầu không nên làm người đang sửa câu khác bị báo cũ, và không ghi lịch sử. Câu mới đứng cuối. Các lượt Lên, Xuống chờ nhau bằng một khóa riêng của Postgres (advisory lock), không chặn người đang sửa; mỗi lượt sắp theo `position` rồi `id`, đổi chỗ hai câu và đánh số lại; nhờ vậy hai câu trùng số cũng đổi chỗ được. Câu ẩn vẫn giữ chỗ và vẫn nằm trong danh sách, có nhãn "Đang ẩn". Không kéo thả: danh sách ngắn, và menu dùng được bằng bàn phím.

**Khuôn trang sửa.** `features/faqs` theo các lớp của `docs/add-a-feature.md`; bảng, hộp thoại và menu dòng theo trang Tài khoản. Phần dùng lại nằm ở `apps/dashboard/src/components/`, vì feature không được import nhau:

- `StaleNotice`: lời báo, nút xem bản mới, chỗ hiện bản mới.
- `HistoryDialog`: danh sách các lần, nút Khôi phục. Nội dung một bản do feature vẽ.

Hai mảnh chỉ nhận dữ liệu và hàm, không biết đang nói về loại gì, không tự gọi máy chủ.

**Ảnh.** `staffRoute` ở `packages/auth/src/session.ts` cạnh `requireStaff`, trả 401 hoặc 503 dạng JSON. Chỉ nhân viên và chủ shop được tải ảnh, nên chưa cần `ownerRoute`. Hàng chờ xử lý ảnh theo cách hàng chờ băm mật khẩu của chặng 2. `DATA_DIR` thành biến bắt buộc của cả hai app, đọc bằng `readDataDir()` ở `env.server.ts` của từng app; image `ops` và lệnh tạo chủ shop không cần nó. Địa chỉ ảnh ghép ở một hàm, `photoUrl(id, width)`, cho cả hai app. **Bỏ biến `PHOTO_BASE_URL` của bản 1**: `/anh` cố định, và khi có Cloudflare hay R2 thì chuyển hướng chính đường dẫn đó ở phía trước, không cần app biết hay CSP nới ra. Bớt được một giá trị phải khớp giữa lúc dựng và lúc chạy.

**Tài liệu.** `docs/database.md`: cách lưu một loại mới, và quy tắc "đổi khuôn thì bản cũ trong lịch sử phải còn đọc được hoặc bị từ chối êm". `docs/add-a-feature.md` trỏ tới `features/faqs` làm mẫu. `docs/operations.md`: `DATA_DIR`.

## Thứ có sẵn đã xem

| Việc                               | Đã xem                                                                                                                                                                                                                                                               | Dùng gì                                                                                                |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Nhiều cỡ ảnh                       | TanStack Start không có component ảnh. Unpic chỉ ghép địa chỉ, ảnh phải có sẵn ở nơi khác. [Cloudflare Images](https://developers.cloudflare.com/images/pricing/) cho 5.000 lượt đổi cỡ miễn phí mỗi tháng, trong khi 1.000 món nhiều ảnh nhiều cỡ cần khoảng 30.000 | `sharp` tạo sẵn các cỡ lúc tải lên: đọc ảnh chỉ còn là đọc tệp, máy chủ không phải đổi cỡ khi có khách |
| Giới hạn cỡ và thời gian nhận      | server function gói trọn tệp vào bộ nhớ trước khi app được hỏi                                                                                                                                                                                                       | đọc luồng của `Request` chuẩn, đếm byte, dừng ở 25 MB                                                  |
| Hai người lưu cùng lúc             | khóa dòng và advisory lock của Postgres                                                                                                                                                                                                                              | dùng thẳng, không thêm thư viện                                                                        |
| Tìm không dấu                      | tiện ích `unaccent` của Postgres                                                                                                                                                                                                                                     | dùng                                                                                                   |
| Hỏi trước khi bỏ chữ đang gõ       | [Dialog của Base UI](https://base-ui.com/react/components/dialog) có mẫu "close confirmation"                                                                                                                                                                        | làm theo mẫu đó                                                                                        |
| Biết form đã đổi chưa              | TanStack Form có `isDefaultValue`                                                                                                                                                                                                                                    | dùng; `isDirty` của nó vẫn đúng khi người gõ trả lại chữ cũ                                            |
| Chặn hàm mà trình duyệt cũ chưa có | trường `lib` của TypeScript                                                                                                                                                                                                                                          | `packages/db/tsconfig.json`, vì mã ở đó chạy cả ở trình duyệt                                          |

## Approaches considered

- **Làm trọn câu hỏi thường gặp làm khuôn (chọn)** so với chỉ dựng hàm dùng chung: không có màn thật thì không biết khuôn có dùng được không, và ba nhóm sau cùng phát hiện lỗi một lúc.
- **Một bảng lịch sử (chọn)** so với mỗi loại một bảng: chung một cách đọc, một màn; đổi lại không có khóa ngoại tới từng loại. Chấp nhận, vì không loại nào bị xóa.
- **Trigger của Postgres ghi lịch sử**: không quên được, nhưng không biết ai đang lưu, và bản đầy đủ của món nằm ở năm bảng.
- **Ghi sẵn cài đặt mặc định** thay vì báo "chưa mở": trang sẽ hứa với khách những con số chưa ai quyết. Loại.
- **Nhận ảnh trước rồi mới xếp hàng**: mỗi ảnh thừa vẫn bị đọc trọn. Xếp hàng xử lý trước rồi mới nhận thì một đường truyền chậm giữ chỗ của người khác. Chọn đếm từ lúc bắt đầu nhận, có hạn 2 phút: nhiều nhất 150 MB cho phần nhận. Đo với sáu ảnh PNG 24 MB cùng lúc, cả app lên khoảng 620 MB, vì hai ảnh đang giải nén chiếm phần lớn; máy chạy thật phải chừa chỗ đó.
- **Tải ảnh qua server function**: gói cả tệp vào bộ nhớ trước khi kiểm quyền và cỡ. Loại.

## Safe because

- Nâng cấu trúc giữ nguyên dữ liệu, và tài khoản của app gọi được `unaccent` dù không có quyền tạo: đã chạy thử từng lệnh trên Postgres 18.7 ngày 29/12/2026; `unaccent('Ghế Đôn đỏ Sồi')` ra `Ghe Don do Soi`.
- Hai người lưu cùng lúc chỉ một người thắng: đã chạy với món ở chặng 1; hàm chung kiểm lại bằng mục 1.
- `sharp` chạy trong image Alpine của app: đã chạy ngày 29/12/2026, `bash tooling/check-image.sh photos web dashboard ops` gửi ảnh thật vào image `dashboard`, nhận 201, rồi `web` trả bản 400 px kiểu `image/webp`, còn tệp gốc 404.
- Máy chủ dừng đọc được giữa chừng khi tệp quá lớn: đã chạy ngày 29/12/2026. 60 MB có `Content-Length` thì không đọc byte nào; gửi từng khúc không báo cỡ thì dừng ở khoảng 25 MB, bộ nhớ cao nhất 147,9 MB so với 84 MB lúc nghỉ.
- Ai có thể lạm dụng:
  - Khách gửi tệp lớn để làm nghẽn máy: quyền được kiểm trước khi đọc thân yêu cầu.
  - Trang khác gửi ảnh bằng cookie của nhân viên: kiểm CSRF của chặng 2 áp dụng cho mọi yêu cầu ghi.
  - Tệp mang mã độc: ảnh được dựng lại thành WebP, tệp gốc không có địa chỉ, và `nosniff` có sẵn ở mọi phản hồi.
  - Nhân viên đọc lịch sử cài đặt, vốn chỉ của chủ shop: hàm đọc lịch sử nằm ở từng feature với lớp kiểm của nó, không có hàm chung nhận tên loại từ trình duyệt.

## Areas of concern

- Lịch sử không bao giờ bị xóa. Một món 60 ảnh khoảng 20 KB mỗi bản; 1.000 món lưu 100 lần là 2 GB. Chưa cần dọn; spec vận hành phải tính vào sao lưu.
- Trả lời sớm (401, 413) cho thân yêu cầu từ khoảng 2 MB trở lên: qua `web` bằng HTTP/1.1, Chromium báo `Failed to fetch` sau 6 đến 12 giây chứ không thấy mã; `fetch` của Node thì thấy. Vì vậy màn tải ảnh của chặng 4 phải tự kiểm 25 MB (`maxPhotoBytes`) trước khi gửi, và khi mất kết nối thì hỏi lại phiên đăng nhập trước khi báo lỗi mạng. Chưa thử qua HTTP/2.
- Ảnh tải lên mà không ai dùng thì nằm lại trên đĩa. Bản 1 đã chấp nhận không tự xóa.
- Trang dùng component hiện có của `packages/ui`; nhánh nền giao diện đang đổi vẻ ngoài của chính các component đó. Trang không tự đặt màu hay cỡ, nên nhận vẻ mới khi hai nhánh gặp nhau.
- Chữ trên trang có cả tiếng Anh và tiếng Việt cho tới khi chặng 3 bỏ tiếng Anh.

## Fresh read

Understood as: một hàm lưu có lịch sử cho mọi loại nội dung, một lần nâng database, đường tải và phục vụ ảnh; chứng minh bằng màn sửa câu hỏi thường gặp, để nhóm món và nhóm nội dung chép theo.

Points: 10, used: 10.

Different from what the owner asked: chủ dự án muốn làm song song ngay; chặng này chen vào trước, để ba nhóm không tự viết ba kiểu lưu. Added: ghi sẵn loại hàng vào cấu trúc, trang khách "chưa mở" khi thiếu cài đặt, dấu lấy số trong câu trả lời, bỏ `PHOTO_BASE_URL`.
