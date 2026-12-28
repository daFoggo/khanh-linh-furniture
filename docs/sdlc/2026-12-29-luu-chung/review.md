# Nền chung để làm song song ba nhóm tính năng: review

Status: closed sau ba vòng. Base: `40f7e0e00392212bbb67cded0046b21accc8d6bd`. Nhiều nhất ba vòng.

## Vòng 1, trọn thay đổi

Snapshot: `d791e36`. Một Must, một Should, ba Minor. Cùng lúc có người chạy thử từng yêu cầu (mục Proof) và một buổi soát giao diện trên màn thật: 5 Must, 8 Should, 2 Minor. Tất cả đã sửa trong một lượt.

| Mức       | Phát hiện                                                                     | Đã sửa                                                                                          |
| --------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Must      | `marks.ts` gọi hàm mà Safari trước 18.4 không có: form câu hỏi hỏng ở đó      | viết lại bằng `replaceAll`; `lib` của `packages/db` dừng ở ES2023 nên `pnpm check` chặn lần sau |
| Should    | đọc hỏng bản cũ mà báo như lưu hỏng                                           | lời riêng và nút thử lại, ngay ở bản đó                                                         |
| Minor     | ẩn một câu đã ẩn vẫn thêm một dòng lịch sử                                    | trả `unchanged`, không ghi                                                                      |
| Minor     | `docs/operations.md` thiếu `DATA_DIR` ở phần hai project                      | đã thêm, và nói ảnh không chạy ở đó                                                             |
| Minor     | `PlainText`, `AlertRegion`, `SkeletonText` không có trong gallery             | đã thêm vào mục Dashboard của gallery, sau khi `giao-dien-3b` vào `main`                        |
| Giao diện | Escape hay bấm ra ngoài làm mất chữ đang gõ                                   | hỏi trước khi bỏ                                                                                |
| Giao diện | lỗi hiện ngoài tầm nhìn của hộp dài                                           | tự cuộn tới                                                                                     |
| Giao diện | nút của hộp dài trôi khỏi màn; chữ dài tràn hộp                               | chân hộp dính đáy; chữ xuống dòng                                                               |
| Giao diện | bản mới bị ẩn hoặc không đọc được mà không nói; tiêu điểm mất sau khi bấm xem | nói rõ cả hai; tiêu điểm vào bản mới                                                            |
| Giao diện | khôi phục một câu đang ẩn mà tưởng là khách thấy                              | lời báo nói câu vẫn đang ẩn                                                                     |
| Giao diện | nút Khôi phục hiện khi nội dung chưa tải xong, lỗi của nó ở xa nút            | chỉ hiện khi đã thấy nội dung, lỗi ở cạnh nút                                                   |
| Giao diện | đổi thứ tự nhiều lần thì thông báo chồng nhau                                 | trình đọc màn hình nghe vị trí mới, không có toast                                              |
| Giao diện | lời của dấu lạ chung chung; gợi ý ở ô mất khi có lỗi                          | chữ riêng; gợi ý vẫn còn                                                                        |
| Giao diện | nhãn bị cắt khi chữ to; tên dài bị cắt còn một dòng                           | nhãn cao theo chữ; tên xuống dòng; `tooling/large-text.ts` đo thêm nhãn                         |

## Vòng 2, hẹp

Snapshot: `99af716`, tính từ `d791e36`. 12 trong 13 điểm đã đóng; còn một Must, thêm hai Minor. Counts: must=1 should=0 minor=2.

| Mức   | Phát hiện                                                                                           | Đã sửa                                                                                             |
| ----- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Must  | lời "Người khác vừa sửa" không tự cuộn tới; trên điện thoại hai nút của hộp dài che mất lời báo lỗi | việc cuộn nằm ở `Alert`, nên lời báo nào cũng có; hộp chừa 160 px ở đáy, cao hơn hai nút xếp chồng |
| Minor | khôi phục bản 1 hỏng, mở bản 2 thì lời báo lỗi nằm ở bản 2                                          | chỉ hiện ở bản đã thử                                                                              |
| Minor | xem bản mới dài thì nút Lưu trôi khỏi màn                                                           | bản mới nằm trong form, nên chân hộp dính theo                                                     |

## Vòng 3, hẹp

Snapshot: `e9301b9`, tính từ `99af716`. Cả bốn điểm đã đóng, không có lỗi mới. Counts: must=0 should=0 minor=0. Kết luận: ship.

Sau đó rebase lên `main` đã có phần 3b của nền giao diện; xung đột chỉ ở `lessons.md`. Trên bản đã ghép: `pnpm check`, `pnpm knip`, `pnpm test` đều 0, e2e của `web` 230 bài qua, trang mẫu 91 bài qua.

## Proof

Người kiểm tự dùng thử trên `d791e36`: bản dựng thật, Postgres thật có dữ liệu mẫu, Chromium. Phần sửa sau vòng 1 có dòng riêng ở cuối.

| Yêu cầu             | Kết quả | Bằng chứng                                                                                                                                                                      |
| ------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1                   | PASS    | hai kết nối lưu cùng lúc, 20 vòng cho món và 20 vòng cho câu hỏi: vòng nào cũng một `ok`, một `stale`                                                                           |
| 2                   | PASS    | đọc bảng lịch sử: đủ các việc; sau lệnh nhập mẫu mỗi mục có đúng một dòng `created`                                                                                             |
| 3                   | PASS    | khôi phục rồi khôi phục lại; câu đang ẩn vẫn ẩn; bản hỏng trả `unreadable`, số bản không đổi                                                                                    |
| 4                   | PASS    | nâng database có sẵn dữ liệu của hai tệp SQL cũ, không mất dòng nào; tài khoản của app bị từ chối khi xóa hay sửa lịch sử; `packages/db/src/__tests__/migrate.test.ts` cũng qua |
| 5                   | PASS    | database chỉ mới migrate có 7 loại, tạo được món; chạy hai lần, loại đã đổi tên còn nguyên; `packages/db/src/__tests__/migrate.test.ts` cũng qua                                |
| 6                   | PASS    | thêm, sửa, ẩn, hiện, lên, xuống, tải lại trang vẫn còn; ảnh màn `faqs-1280.png`                                                                                                 |
| 7                   | PASS    | hai trình duyệt; ảnh màn `stale.png`, `new-version.png`                                                                                                                         |
| 8                   | PASS    | tên người đã khóa vẫn hiện, dữ liệu nhập ghi "Hệ thống"; ảnh màn `history-1280.png`                                                                                             |
| 9                   | PASS    | hàm trả `30%`, `2 đến 4`, `300.000 ₫`; `{cọc}`, `{COC}`, `{}` bị từ chối ở ô                                                                                                    |
| 10                  | PASS    | thiếu `legal` thì trả `undefined`; 0 và 20.001 ký tự bị từ chối, 1 và 20.000 được nhận                                                                                          |
| 11                  | PASS    | 201, 401, 422, 413, 408, 503 đúng như bảng. Từ ngoài không thấy được "hai ảnh xử lý cùng lúc": phần đó dựa vào `packages/db/src/__tests__/photos-queue.test.ts`                 |
| 12                  | PASS    | ảnh trả `image/webp`, cache vĩnh viễn; tệp gốc, tên lạ và `..%2f` trả 404                                                                                                       |
| 13                  | PASS    | `tooling/check-image.sh` in `OK` cho web, dashboard và ảnh                                                                                                                      |
| phần sửa sau vòng 1 | PASS    | `pnpm --filter web run test:e2e faqs.spec.ts accounts.spec.ts forms.spec.ts layout.spec.ts`: 50 bài qua                                                                         |

## Broken once

Mỗi dòng: bỏ đi một mảnh của mã, chạy test, thấy đỏ, rồi trả lại từ bản chép.

| Test                                                           | Đã bỏ đi                                                                                                                                                                     | Đỏ                                                                                            |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `packages/db/src/__tests__/history.test.ts`                    | `for("update")` khi khóa dòng; điều kiện số bản                                                                                                                              | hai người lưu cùng lúc, cả hai cùng thắng                                                     |
| `packages/db/src/__tests__/history.test.ts`                    | hủy transaction khi bị từ chối                                                                                                                                               | nội dung bị từ chối vẫn được ghi                                                              |
| `packages/db/src/__tests__/faqs.test.ts`                       | khóa của các lượt Lên, Xuống                                                                                                                                                 | hai câu trùng chỗ                                                                             |
| `packages/db/src/__tests__/products.test.ts`                   | lời `unreadable`                                                                                                                                                             | khôi phục bản sai khuôn ném lỗi                                                               |
| `packages/db/src/__tests__/migrate.test.ts`                    | gán việc cho dòng cũ; `on conflict`; `unaccent`                                                                                                                              | bản 1 không là `created`; chạy trên database đã có loại thì hỏng; không tìm được không dấu    |
| `packages/db/src/__tests__/settings.test.ts`                   | kiểm đủ cả ba khóa                                                                                                                                                           | thiếu một khóa vẫn trả cài đặt                                                                |
| `packages/db/src/__tests__/marks.test.ts`                      | lời từ chối dấu lạ                                                                                                                                                           | `{xyz}` được nhận                                                                             |
| `packages/db/scripts/__tests__/import-sample.test.ts`          | ghi việc `created`; tên một loại hàng                                                                                                                                        | thiếu dòng lịch sử đầu; loại hàng khác prototype                                              |
| `packages/db/src/__tests__/faqs.test.ts`                       | mã của luật dấu lạ                                                                                                                                                           | `{cọc}` bị từ chối mà không nói vì sao                                                        |
| `packages/core/src/form/__tests__/create-app-form.test.ts`     | chữ theo mã                                                                                                                                                                  | "no dashes" thành "invalid"                                                                   |
| `apps/dashboard/src/features/faqs/__tests__/server.test.ts`    | người làm; lỗi `stale`; lỗi `unreadable`                                                                                                                                     | cả ba bài                                                                                     |
| `apps/web/e2e/faqs.spec.ts`                                    | chữ của dấu lạ; đổi trạng thái ẩn; chiều Lên, Xuống; hiện bản mới; giấu Khôi phục ở bản hiện tại; nút thử lại                                                                | cả sáu bài, mỗi bài một mảnh                                                                  |
| `apps/dashboard/src/lib/__tests__/photo-upload.server.test.ts` | hai chỗ so cỡ; hạn thời gian; đếm ảnh đang nhận                                                                                                                              | bài 413; bài 408; bài 503 `busy`                                                              |
| `packages/auth/src/__tests__/session.test.ts`                  | lời 401 của `staffRoute`                                                                                                                                                     | khách đi tiếp được                                                                            |
| `tooling/__tests__/server-functions.test.ts`                   | lớp kiểm của `/api/photos`                                                                                                                                                   | đường dẫn không có lớp kiểm bị nêu tên                                                        |
| `apps/web/src/lib/__tests__/serve-photo.server.test.ts`        | `isPhotoFile`                                                                                                                                                                | 12 tên lạ, gồm `..%2f`                                                                        |
| `packages/db/src/__tests__/photos-queue.test.ts`               | nhiều nhất hai ảnh cùng lúc                                                                                                                                                  | hơn hai ảnh chạy một lúc                                                                      |
| `packages/db/src/__tests__/photos.test.ts`                     | mức rộng nhất 2400 trong `isPhotoFile`                                                                                                                                       | tên có `-2401` được nhận                                                                      |
| `packages/auth/src/__tests__/start.test.ts`                    | kiểm CSRF cho đường dẫn không phải server function                                                                                                                           | trang khác gửi được ảnh                                                                       |
| `apps/web/src/__tests__/env.server.test.ts`                    | `DATA_DIR` bắt buộc                                                                                                                                                          | server chạy khi thiếu nó                                                                      |
| `apps/web/e2e/photos.spec.ts`                                  | cache của ảnh; mã `signed_out`; kiểm CSRF; mã `heic`; mã 413                                                                                                                 | cả năm bài, mỗi bài một mảnh                                                                  |
| `packages/db/src/__tests__/faqs.test.ts`                       | lời `unchanged`; từ chối ngoặc lẻ                                                                                                                                            | ẩn hai lần ghi hai dòng; `{coc` được nhận                                                     |
| `apps/web/e2e/faqs.spec.ts`                                    | hỏi khi có chữ gõ dở; tự cuộn tới lỗi; chân hộp dính đáy; lời "đang ẩn" của bản mới; lời báo sau khi khôi phục câu ẩn; nhánh đọc hỏng bản cũ; chữ của dấu lạ; lời báo vị trí | bảy bài, mỗi bài một mảnh                                                                     |
| `apps/web/e2e/faqs.spec.ts`                                    | sau vòng 2: cuộn ở `Alert`; chừa 160 px; bản mới trong form; lỗi khôi phục theo bản                                                                                          | bài "on a phone…" đỏ với từng mảnh trong ba mảnh đầu; bài "a failure shows…" đỏ với mảnh cuối |
| `apps/web/e2e/accounts.spec.ts`                                | hỏi khi có chữ gõ dở                                                                                                                                                         | không có nút "Discard"                                                                        |
| `apps/web/e2e/layout.spec.ts`                                  | chiều cao theo chữ của nhãn                                                                                                                                                  | bốn bài chữ to: nhãn bị cắt                                                                   |

## Screens

| Page                                         | Who opens it, and why                               | States seen                                                                                                                                                                  | Sizes and themes                | Measured                                                                          |
| -------------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | --------------------------------------------------------------------------------- |
| `apps/dashboard/src/routes/_authed/faqs.tsx` | nhân viên và chủ shop, để sửa câu trả lời cho khách | trống, có câu, thêm bị từ chối, menu dòng, người khác vừa sửa, bản mới, bản mới đang ẩn, bản mới không đọc được, bỏ chữ đang gõ, Lịch sử, bản cũ không đọc được, xác nhận ẩn | 1280 và 390 px, chỉ có nền sáng | không tràn ngang từ 320 px, cả khi chữ to gấp đôi (`apps/web/e2e/layout.spec.ts`) |

Look chosen: existing pattern, `/dashboard/accounts`
