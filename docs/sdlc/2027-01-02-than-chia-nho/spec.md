# Spec: Giới hạn thân yêu cầu tính cả số mảnh

Status: approved (ủy quyền của chủ dự án, 02/01/2027). Source: lỗi tìm thấy ở tanstart-kit khi soát phần giới hạn thân của kit, 02/01/2027. Record: none.

## Intent

> nghiên cứu xong thì cứ chủ động đề xuất xử lý loop đến hết triệt để các project luôn nhá. [...] ko cần hỏi xin gì cả t cấp all quyền

Chủ dự án, trong chat ngày 02/01/2027, về đợt sửa kit, plugin và shop.

> A fault of the kit that khanh-linh-furniture has too [...]. Our review of the new body limit found it: the limit counts bytes, but memory grows with the number of pieces.

Agent làm lại kit, cùng ngày.

`readBody` giới hạn số byte của thân. Mỗi mảnh nhận được lại nằm trong bộ nhớ thành một vùng riêng cho tới khi thân kết thúc, nên một thân dưới 2 MB mà chia thành từng byte tốn nhiều bộ nhớ hơn mức web được cấp, và tiến trình chết. Người gửi không cần đăng nhập. Sau thay đổi này, thân như vậy bị từ chối, và người dùng thật không thấy gì khác.

Ngoài phạm vi: giới hạn số yêu cầu cùng lúc; đổi các mức giới hạn đang có.

## Requirements

1. `readBody` từ chối thân có quá `maxBytes / 256 + 1` mảnh, có `Content-Length` hay không, bằng `too_large` như khi quá số byte, và vẫn đọc hết thân để kết nối dùng tiếp được. Proved by: `read-body.server.test.ts`; test mới đỏ trên mã cũ.
2. Số byte vẫn đếm đúng như hôm nay: thân vừa đúng giới hạn, mảnh cuối ngắn, vẫn đọc được. Proved by: test mới cùng tệp.
3. Web bản build chạy với heap 200 MB như `deploy/compose.yaml`, nhận một POST dưới 2 MB, không đăng nhập, mỗi byte là một lần ghi riêng ra socket: tiến trình không chết và `/api/health` sau đó vẫn 200. Trả 413 nếu thân tới trọn trong 30 giây, 408 nếu chưa. Proved by: gửi qua socket thật vào bản build; cùng cách gửi phải làm bản build cũ hết bộ nhớ, nếu không thì phép thử chưa chạm tới lỗi.
4. Thân bình thường vẫn được nhận: lưu một bài dài, tải ảnh lên tới 25 MB, lượt xem và báo lỗi từ trình duyệt. Proved by: test đang có của các đường đó, và một thân 1.900.000 byte ghi theo khối 1.400 byte vào bản build không bị 413.

## Design

Looked at first: `bodyLimit` của h3 (đã cài) cũng chỉ đếm byte. Node không gộp các mảnh tới riêng lẻ; các mảnh tới cùng lúc thì được gộp. Không có thứ sẵn có nào tính số mảnh.

Trong `transform` của `packages/core/src/request/read-body.server.ts`, đếm thêm số mảnh bên cạnh số byte. Năm nơi gọi `readBody` cùng được sửa: mọi lệnh ghi của hai app, tải ảnh, tách nền, lượt xem, báo lỗi trình duyệt. Lượt xem và báo lỗi đi qua lối vào chung trước, nên mức áp dụng cho chúng là của lối vào: 2 MB, tức 8.193 mảnh.

Thân mà mọi mảnh trừ mảnh cuối đều từ 256 byte trở lên thì không bao giờ bị từ chối vì số mảnh.

## Approaches considered

- **Đếm mảnh riêng với byte (chọn).** Vài dòng, mức byte giữ nguyên.
- Tính mỗi mảnh ít nhất 256 byte vào tổng byte: ngắn hơn, nhưng từ chối nhầm thân vừa đúng giới hạn khi mảnh cuối ngắn.
- Trả lời ngay khi quá giới hạn, không đọc nốt: nhanh hơn, nhưng làm hỏng kết nối dùng lại, là lỗi đã sửa trước đây.
- Chép từng mảnh vào một vùng nhớ lớn dần: không từ chối nhầm ai, nhưng nhiều mã hơn và máy vẫn phải xử lý hàng triệu mảnh để nhận một thân mà không trình duyệt nào gửi.

## Safe because

Chạy riêng `readBody` với heap 200 MB: trước khi sửa, 1.900.000 mảnh một byte làm Node dừng vì hết bộ nhớ (mã 134); sau khi sửa trả `too_large`. Số đo nằm trong `review.md`.

Kẻ lạm dụng: ai cũng gửi được. Giới hạn mới chặn từng yêu cầu; nhiều yêu cầu cùng lúc vẫn cộng bộ nhớ như trước.

## Areas of concern

- Một proxy cắt thân thành mảnh dưới 256 byte sẽ làm thân hợp lệ bị từ chối. `unproven` qua tunnel thật; kiểm sau khi phát hành bằng một lần gửi thân gần 2 MB.

## Fresh read

Người đọc hiểu: mỗi mảnh của thân phải tính vào giới hạn để thân nhỏ chia vụn không làm đầy bộ nhớ, web bản build phải sống sót, thân bình thường vẫn qua.

Points: 4, used: 4. Spec đổi sau khi đọc: đếm mảnh riêng với byte, phép thử phải ghi từng byte riêng và phải làm bản cũ chết, chấp nhận 408, bỏ câu sai về mức của lượt xem. Chưa kiểm trong lượt đọc này: bản build, image Linux, đường qua `cloudflared`.
