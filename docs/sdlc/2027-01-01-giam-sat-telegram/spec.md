# Spec: Bot Telegram báo sự cố

Status: approved (chủ dự án, 01/01/2027, trong chat: "duyệt"). Source: chủ dự án, 01/01/2027. Record: none.

## Intent

> token: [removed]
>
> Nghiên cứu docs telegram bot latest để thiết lập chuẩn nhất ( hoặc xem có skills official chính chủ ko), thiết lập giúp t bot telegram monitoring trên vps.
>
> thiết kế làm sao hữu ích nhất và luôn cập nhật tức thời khi có vấn đề, [...]
>
> Nghiên cứu hết mấy vấn đề này trước đã, thiết kế rồi mới triển khai sau

> thế m đã plan thiết kế các thứ theo quy trình sdlc, ponytail, superpower chưa

Chủ dự án, trong chat ngày 01/01/2027. Câu hỏi về chống tấn công trong tin nhắn đầu là [spec riêng](../2027-01-01-va-bao-mat/spec.md).

Hôm nay web sập, sao lưu hỏng hay bản mới bị lùi thì không ai biết cho tới khi có người vào xem. Sau thay đổi này, chủ dự án nhận tin trên điện thoại trong khoảng nửa phút khi có sự cố trong máy chủ, trong khoảng hai phút khi cả máy chủ mất, và một tin khi đã ổn lại.

Ràng buộc: chỉ gói miễn phí; repo công khai, token không bao giờ nằm trong git hay log; không mở cổng vào máy chủ; RAM còn khoảng 1,3 GB; máy chủ có Python 3.11, không có `jq` và Node.

Không có skill nào do Telegram phát hành. Các skill tìm được đều của cộng đồng, không dùng. Theo thẳng tài liệu Bot API 10.5.

Ngoài phạm vi: lệnh làm thay đổi máy chủ từ Telegram, biểu đồ, giám sát nhiều máy, thống kê khách, nhận tin khách nhắn.

## Requirements

1. Một trong bốn dịch vụ không chạy hoặc không khỏe quá 20 giây thì báo có tiếng; khỏe lại đủ 30 giây thì có tin "đã ổn lại" kèm thời gian hỏng. Dịch vụ tự chết rồi tự chạy lại nhanh hơn thế thì báo một tin "vừa tự khởi động lại", tối đa một tin mỗi 10 phút cho mỗi dịch vụ, có số lần. Nói "hết bộ nhớ" chỉ khi Docker ghi vậy, còn lại ghi mã thoát. Proved by: `tooling/check-deploy.sh` với Telegram giả: dừng, giết, và một container chết liên tục; một lần thật trên máy chủ.
2. Khi đang giữ `state/deploy.lock`, tin của yêu cầu 1 được hoãn, tối đa 5 phút; nhả khóa mà dịch vụ vẫn hỏng thì báo ngay. Mỗi bản phát hành có một tin: thành công gửi im lặng; hỏng hoặc đã lùi gửi có tiếng kèm lý do. Cùng một bản hỏng vì cùng một lý do chỉ báo một lần, dù lượt tự động thử lại mỗi 5 phút. Proved by: `tooling/check-deploy.sh`: bản tốt, bản hỏng, kho gói hỏng hai lượt liền, khôi phục để web nằm im.
3. Sao lưu hỏng hoặc không lên được R2 thì báo có tiếng, một lần cho tới khi có bản tốt. Bản `daily` tốt gần nhất, gồm cả phần đẩy lên R2 khi có khai, cũ hơn 26 giờ thì báo; bản `deploy` không được tính thay. Proved by: `tooling/check-deploy.sh` với R2 giả trả 500.
4. Lỗi máy chủ trong log của web và dashboard: lỗi đầu tiên của một loại báo ngay, với tên lỗi, đường dẫn và mã tham chiếu. Một loại là dịch vụ cộng tên lỗi cộng trạng thái, **không** gồm đường dẫn. Lặp lại thì gộp thành một tin mỗi 10 phút có số lần. Dòng `kind: "browser"` không bao giờ gây báo động, vì ai cũng gửi được. Proved by: test với dòng log thật, trong đó 200 đường dẫn khác nhau cùng lỗi chỉ ra một tin.
5. Một địa chỉ bị chặn vì đăng nhập sai quá nhiều: báo có tiếng một lần mỗi giờ cho mỗi địa chỉ, và nhiều địa chỉ trong 10 phút thì gộp một tin. Đăng nhập thành công gửi im lặng. Cần yêu cầu 3 của spec bảo mật. Proved by: test với dòng log thật.
6. Mỗi phút kiểm: ổ đĩa trên 85 %, RAM còn dưới 150 MB, swap dùng trên 1 GB. Báo khi vượt ba lần liền, và báo khi đã xuống lại. Proved by: test với số giả.
7. Một bộ canh ở ngoài máy chủ mở trang chủ thật mỗi phút. Mỗi lượt thử ba lần trong 40 giây; cả ba không nhận được trang thì báo, và báo khi lên lại. Trang "Shop chưa mở web" không phải sự cố. Trang chủ đọc database, nên nó cũng bắt được lúc database hỏng. Chỉ ghi nhận "đã báo" sau khi Telegram nhận tin, nên tin gửi hỏng được gửi lại ở lượt sau. Bộ canh không biết lúc nào đang phát hành: web nằm im hơn 40 giây thì báo là đúng. Proved by: test của Worker; dừng `cloudflared` trên máy chủ thật, nhận tin, chạy lại, nhận tin thứ hai.
8. Lúc 8:00 giờ Việt Nam có một tin im lặng: bản đang chạy, số lỗi 24 giờ qua, lần sao lưu cuối, ổ đĩa, RAM. Không thấy tin này nghĩa là chính bot đã hỏng. Proved by: test nội dung; một lần thật.
9. Lệnh chỉ để xem: `/trangthai`, `/loi` (5 lỗi gần nhất), `/tatthongbao` (im lặng 1 giờ, trừ tin của yêu cầu 1 và 7), `/trogiup`. Bot chỉ trả lời đúng một cuộc trò chuyện đã khai trong `.env`; người khác nhắn thì không được trả lời gì. Proved by: test với tin giả của người lạ.
10. Telegram không trả lời hoặc trả 429 thì tin được giữ và gửi lại theo `retry_after`. Hàng chờ tối đa 100 tin; đầy thì bỏ tin im lặng và tin lỗi trước, không bao giờ bỏ tin của yêu cầu 1, 2 và 3. Token không hiện trong log, danh sách tiến trình hay thông báo lỗi. Proved by: `tooling/check-deploy.sh` với Telegram giả trả 429 rồi 200, và tìm token trong mọi đầu ra.
11. Bộ giám sát được khởi động lại thì nhớ: sự cố đang mở, tin chưa gửi, giờ im lặng, số đếm 24 giờ, lệnh đã trả lời, và đã đọc log tới đâu. Không đọc lại log cũ, không bỏ sót lỗi trong lúc khởi động lại. Proved by: test dừng giữa một sự cố rồi chạy lại.
12. Không khai `TELEGRAM_*` thì bộ giám sát thoát êm và nằm yên. Bộ giám sát hỏng, hoặc máy chủ chưa cài dịch vụ của nó, không bao giờ làm hỏng một lượt phát hành. Proved by: `tooling/check-deploy.sh` chạy cả khi không có dịch vụ này.

## Design

Hai phần, vì một bộ canh nằm trong máy chủ chết cùng máy chủ:

|                      | Trong máy chủ                                                                                                           | Ở ngoài                                                   |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Là gì                | `deploy/monitor.py`, chỉ dùng thư viện có sẵn của Python, chạy bằng dịch vụ systemd của tài khoản, `Restart=on-failure` | một Cloudflare Worker nhỏ, lịch mỗi phút, `deploy/watch/` |
| Thấy                 | container, lỗi, phát hành, sao lưu, đĩa, RAM                                                                            | web có mở được từ Internet không                          |
| Trễ                  | dưới 30 giây                                                                                                            | dưới 2 phút                                               |
| Khi máy chủ mất điện | im lặng                                                                                                                 | vẫn báo                                                   |

- Container: hỏi **trạng thái** bằng `docker inspect` mỗi 5 giây (`State.Status`, `State.Health`, `State.OOMKilled`, `State.ExitCode`, `RestartCount`), không theo dòng sự kiện. Nhờ vậy khởi động lại bộ giám sát, nhả khóa, đổi cài đặt bằng tay hay container chết liên tục đều không cần xử lý riêng. `cloudflared` không có kiểm tra sức khỏe, nên đang chạy là khỏe.
- Lỗi của app: `docker logs --follow --since <mốc đã nhớ>`.
- Phát hành và sao lưu: `deploy.sh` và `backup.sh` ghi kết quả vào `state/`, bộ giám sát đọc.
- Bộ nhớ của bộ giám sát: một tệp `state/monitor.json`, ghi bằng cách đổi tên.
- Nhận lệnh bằng `getUpdates` chờ lâu, chỉ xin loại `message`. Không dùng webhook, vì webhook cần một cổng vào.
- Gửi bằng `sendMessage` với `parse_mode: HTML`, mọi chữ từ log đều được thoát `& < >` và cắt dưới 4096 ký tự. Im lặng là `disable_notification`. Gửi cách nhau ít nhất một giây.
- Danh sách lệnh đặt bằng `setMyCommands` chỉ cho cuộc trò chuyện của chủ. Tắt việc thêm bot vào nhóm.
- `.env` thêm `TELEGRAM_BOT_TOKEN` và `TELEGRAM_CHAT_ID`. Worker giữ token bằng secret của Cloudflare và trạng thái trong một dòng D1, vì KV có thể trả giá trị cũ cả phút.
- Bộ giám sát đi cùng bản phát hành như mọi script khác: `deploy.sh` khởi động lại nó ở bước cuối cùng, và bỏ qua nếu hỏng. `install.sh` cài dịch vụ.
- Worker không tự phát hành: GitHub không giữ khóa Cloudflare. `docs/deploy.md` ghi lệnh.

Tin trông như sau:

```
🔴 Web không chạy
Từ 14:32, mã thoát 137, hết bộ nhớ.

🟢 Web đã ổn lại
Hỏng trong 2 phút 10 giây.

🟠 Lỗi mới trên web
ApiError 503 ở /danh-muc
Mã tham chiếu: 7f3a…
```

## Approaches considered

- **Script nhỏ trong máy chủ cộng Worker ở ngoài (chọn).** Khoảng 20 MB RAM, không thêm dịch vụ hay tài khoản mới, bắt được đúng việc của dự án này (lùi bản, sao lưu, lỗi của app).
- Beszel hoặc Uptime Kuma trên máy chủ: có giao diện và biểu đồ, nhưng thêm một trang phải bảo vệ và vài chục MB RAM, không biết gì về phát hành và sao lưu, và chết cùng máy chủ.
- Chỉ dùng dịch vụ ngoài như UptimeRobot: cần tài khoản mới, gói miễn phí kiểm mỗi 5 phút, và không thấy bên trong máy chủ.

## Safe because

- Chiếm được bot cũng không đổi được gì trên máy chủ: không lệnh nào ghi, xóa hay chạy lệnh. Kẻ đó đọc được tin báo và gửi tin giả.
- `docker inspect` có đủ các trường trên với Docker của máy chủ: kiểm ở bước đầu tiên. `RestartCount` tăng khi Docker tự chạy lại và về 0 khi container được tạo mới: `unproven`, `tooling/check-deploy.sh` sẽ cho thấy.
- Worker gọi được tới tên miền của chính tài khoản qua đường công khai: `unproven`, kiểm ở bước đầu tiên của yêu cầu 7.
- Hình dạng trả lời của Telegram, gồm 429: theo tài liệu, `unproven` với bot thật cho tới lần gửi đầu tiên.

## Areas of concern

- Telegram có lúc khó vào ở một số nhà mạng Việt Nam. Máy chủ gọi tới được (đã thử), còn điện thoại của chủ dự án thì tự kiểm.
- Cả Cloudflare hỏng thì bộ canh ở ngoài hỏng theo.
- Token đã nằm trong chat: đổi trong BotFather trước khi dùng, và nhập qua ô bí mật.
- Bộ giám sát hỏng mà web vẫn chạy thì chỉ biết khi thiếu tin 8:00 sáng.

## Fresh read

Understood as: một tiến trình Python trên máy chủ theo dõi Docker, log và kết quả của hai script rồi nhắn Telegram và trả lời bốn lệnh chỉ đọc; một Cloudflare Worker kiểm trang chủ mỗi phút từ bên ngoài. Points: 12, used: 12. Khác với yêu cầu: "tức thời" là dưới 30 giây ở trong và dưới 2 phút ở ngoài, để một lần khựng ngắn không gây báo động. Thêm: tin 8:00 sáng, bộ canh ở ngoài.

## Open questions carried forward
