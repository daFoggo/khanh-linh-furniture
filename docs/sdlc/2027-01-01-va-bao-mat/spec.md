# Spec: Vá các lỗ hổng trước khi mở web

Status: approved (chủ dự án, 01/01/2027, trong chat: "duyệt"). Source: chủ dự án, 01/01/2027. Record: none.

## Intent

> [...] với cả hiện tại toàn dịch vụ đã có xử lý chống các cái tấn công phổ biến nhất chưa nhỉ.
>
> Nghiên cứu hết mấy vấn đề này trước đã, thiết kế rồi mới triển khai sau

Chủ dự án, trong chat ngày 01/01/2027. Ý còn lại của tin nhắn đó, bot Telegram, là [spec riêng](../2027-01-01-giam-sat-telegram/spec.md).

Một lượt rà chỉ đọc mã ở `5118670` không thấy đường nào để người ngoài vào dashboard, đọc dữ liệu kín hay chèn mã: đăng nhập, phiên, CSRF, XSS, SQL, phân quyền và đường dẫn đều đã chặn. Chỗ yếu là **giữ cho web sống** và **không ai biết khi bị dò mật khẩu**. Sau thay đổi này, một người lạ không làm sập được web bằng vài yêu cầu, và mỗi lần dò mật khẩu để lại dấu vết.

Ràng buộc: chỉ gói miễn phí; repo công khai; máy chủ 2 nhân, 2 GB RAM.

Ngoài phạm vi: bộ nhớ đệm cho trang chủ (10 người mở liên tục vẫn được trả lời trong 1,5 giây; làm khi có số đo cho thấy cần), DNSSEC (cần thao tác ở nơi bán tên miền), tách mạng giữa các container, Turnstile, và luật giới hạn của Cloudflare: gói miễn phí chỉ lọc theo đường dẫn, mà đăng nhập dùng chung `/_serverFn/` với giỏ hàng và tìm kiếm, nên luật đó chặn nhầm khách.

## Requirements

1. Web và dashboard trả 413 cho mọi yêu cầu không phải GET có thân quá 2 MB, kể cả khi không khai `Content-Length`, trước khi đọc JSON; thân gửi chậm quá 30 giây thì trả 408. Các đường tải ảnh và tách nền giữ giới hạn riêng. Lưu bài viết mà gặp 413 thì form báo "Bài quá dài" và giữ nguyên chữ đang viết. Proved by: gửi thân 12 MB vào image web thật chạy với giới hạn của `deploy/compose.yaml`: trước khi sửa container chết, sau khi sửa trả 413 và vẫn khỏe; lưu một bài 100.000 ký tự có 200 liên kết thì được.
2. Một địa chỉ đăng nhập sai 20 lần trong 15 phút thì bị từ chối dù đổi email, trước khi băm mật khẩu. Chỉ đếm lần thật sự sai mật khẩu: lần đúng không đếm và không xóa số đếm, lần đã bị từ chối không đếm thêm. Địa chỉ IPv6 tính theo khối /64. Không biết địa chỉ thì bỏ qua giới hạn này. Giới hạn cũ, 5 lần cho mỗi cặp email và địa chỉ, giữ nguyên. Proved by: test của `packages/auth` cho từng câu trên; e2e đăng nhập.
3. Ghi một dòng JSON ra stderr với `kind: "auth"`, `time`, `requestId`, `address` khi có, và `event` là một trong: `sign-in-failed`, `sign-in-blocked` (một dòng khi bắt đầu bị chặn, không phải mỗi lần thử), `signed-in`, `password-changed`, `password-reset`, `account-created`, `account-locked`, `account-unlocked`, `role-changed`. Dòng về tài khoản có `actor` và `account` là mã tài khoản. Không ghi email, mật khẩu hay token. Tên các `event` nằm ở một chỗ trong mã, spec bot đọc đúng các tên này. Proved by: test đọc dòng log thật.
4. Dòng log của một lỗi không có trạng thái riêng ghi `status: 500`. Proved by: test của `log.server.ts`.
5. Ảnh tải lên: tối đa 52 triệu điểm ảnh, đủ cho điện thoại 50 MP (8192 × 6144), xử lý lần lượt từng ảnh. Câu báo lỗi nói đúng con số mới. Ảnh đã lưu từ trước vẫn cắt và tách nền được như hôm nay. Proved by: tải ảnh 8192 × 6144 có nền trong suốt vào image dashboard thật với giới hạn 512 MB mà container không chết.
6. Web dùng một khóa R2 chỉ đọc, dashboard giữ khóa đọc và ghi. Thiếu khóa của web thì `compose.sh` dừng với lời báo rõ, không lặng lẽ dùng khóa của dashboard. Proved by: khóa của web đọc được ảnh và bị từ chối khi ghi; `compose.test.ts`.
7. Nhánh `main` trên GitHub chỉ nhận thay đổi qua pull request có job `check` xanh, không ai đẩy thẳng hay đẩy đè. Không đòi người duyệt thứ hai. Bật cập nhật bảo mật của Dependabot. Proved by: đọc lại luật qua API; thử đẩy thẳng bị từ chối.
8. Cloudflare: `http://` chuyển sang `https://`, TLS thấp nhất 1.2. Proved by: `curl` tới địa chỉ thật.
9. Tài khoản chạy web trên máy chủ chỉ vào SSH bằng khóa, và có mật khẩu mới. Chủ dự án chạy lệnh, vì cần `sudo`; chỉ làm sau khi thử một phiên mới bằng khóa, và giữ phiên cũ mở. Proved by: thử vào tài khoản đó bằng mật khẩu bị từ chối.

## Design

- 1: chặn trong `createEntry` (`packages/core/src/request/server-entry.server.ts`) bằng `readBody` đã có, nên cả hai app dùng chung một chỗ. Không đặt giới hạn chung của Nitro trên web, vì ảnh tải lên 25 MB đi qua nó tới dashboard.
- 2: thêm một `createAttempts` thứ hai, khóa chỉ là địa chỉ, cạnh cái đang có trong `packages/auth/src/auth.server.ts`. Vẫn giữ trong bộ nhớ: khởi động lại thì đếm lại từ đầu, chấp nhận được vì chỉ có một tiến trình.
- 3, 4: dùng `writeLine` và `logError` đang có, không thêm thư viện.
- 5: số ảnh chạy cùng lúc và số luồng của `sharp` đang là một hằng số (`packages/db/src/photos.server.ts`): tách ra, chỉ giảm số ảnh. Giới hạn mới áp lúc tải lên, không áp lúc đọc ảnh gốc đã lưu.
- 6: `deploy/compose.yaml` đưa `R2_WEB_ACCESS_KEY_ID` và `R2_WEB_SECRET_ACCESS_KEY` vào `web` dưới tên app đang đọc; app không đổi. **Điền hai biến vào `.env` của máy chủ trước khi merge**, vì merge là phát hành. `install.sh` có hai dòng mới trong mẫu.
- 7, 8, 9 là cài đặt, không phải mã. `docs/deploy.md` ghi lại từng cái và cách kiểm.
- Migration: không có.

## Approaches considered

- **Vá đúng chỗ hở, dùng thứ đã có (chọn).** Ít mã mới, mỗi yêu cầu có một kiểm chứng riêng.
- Đặt một proxy có WAF (Caddy, CrowdSec) trước web: thêm một dịch vụ phải nuôi và thêm RAM, mà không biết được email hay phiên.
- Dồn hết cho Cloudflare: gói miễn phí chỉ có một luật giới hạn, đếm trong 10 giây và chỉ theo đường dẫn với địa chỉ, nên không thay được giới hạn trong app.

## Safe because

- 12 MB JSON giết tiến trình có heap 200 MB: hai người đo riêng bằng script trên Windows, 40 thân 2 MB cùng lúc thì không; `unproven` trên image thật; bước đầu tiên của yêu cầu 1 là tái hiện nó.
- Người có thể lạm dụng yêu cầu 2: nhiều người sau cùng một địa chỉ có thể khóa nhau trong 15 phút. Người ngoài không khóa được chủ shop, trừ khi dùng chung mạng với chủ shop.
- `CF-Connecting-IP` tin được vì `cloudflared` là đường vào duy nhất.

## Areas of concern

- Yêu cầu 7 áp cho cả hai phiên đang làm việc và cho chủ dự án. Nếu CI của GitHub hỏng thì không merge gấp được, trừ khi chủ dự án tắt luật.
- Yêu cầu 6 cần tạo một khóa R2 mới; yêu cầu 7 và 8 đổi cài đặt của repo và của cả tên miền. Cả ba chờ chủ dự án đồng ý bằng việc duyệt spec này.
- Chủ dự án tự kiểm xác thực hai lớp của GitHub và Cloudflare: chiếm được tài khoản GitHub là đưa được mã lên máy chủ.
- Máy chủ nằm trên máy của người khác. Yêu cầu 9 chỉ đụng tới tài khoản của dự án; `root` vẫn vào được bằng mật khẩu, và chỉ đổi khi người đó đồng ý. SSH chỉ tới được từ mạng trong và Tailscale.
- Nhiều địa chỉ cùng dò một tài khoản vẫn lọt giới hạn; mật khẩu tối thiểu 12 ký tự và tin báo của bot là lớp chắn còn lại.

## Fresh read

Understood as: chín việc gia cố trước khi mở web, năm việc trong mã và bốn việc cài đặt. Points: 13, used: 13. Khác với yêu cầu: chủ dự án hỏi "đã chống chưa"; spec này trả lời và đề xuất vá. Thêm: dòng log cho bot, khóa R2 riêng cho web, bảo vệ nhánh `main`.

## Open questions carried forward
