# Spec: Chặng 2, đăng nhập, vai trò, tài khoản

Status: approved (28/12/2026, chủ dự án giao quyền tự duyệt spec từng chặng). Source: chặng 2 của [bản 1](../2026-12-28-ban-1/spec.md), mục 16 đến 19. Record: none

## Intent

Chủ shop và nhân viên đăng nhập bằng email và mật khẩu của chính web này, không cần dịch vụ ngoài. Chủ shop tự thêm người, khóa người nghỉ việc, đặt lại mật khẩu, và việc đó có hiệu lực ngay. Các chặng sau chỉ cần gắn `requireStaff` hoặc `requireOwner` vào hàm của mình.

Cùng lúc, bỏ mọi thứ của kit chỉ tồn tại vì đăng nhập ở nơi khác: Keycloak, FastAPI, backend giả, Redis, và các trang ví dụ.

Ngoài phạm vi: khách đăng ký, quên mật khẩu qua email, xác thực hai lớp, lịch sử thay đổi tài khoản, xóa tài khoản (chỉ khóa).

## Requirements

1. Đăng nhập ở `/login` bằng email và mật khẩu; đúng thì vào `/dashboard` hoặc trang đang xem dở. Sai email, sai mật khẩu và tài khoản bị khóa cùng nhận một câu trả lời, và cùng tốn một lượt băm. Proved by: e2e đăng nhập; test đếm lượt băm với email không tồn tại và tài khoản bị khóa.
2. Mật khẩu từ 12 đến 128 ký tự, băm bằng `scrypt` của Node, mỗi mật khẩu một muối riêng, tham số nằm trong chuỗi lưu để sau này tăng được. Proved by: test.
3. Mỗi tiến trình chạy tối đa 2 phép băm cùng lúc, tối đa 20 lượt chờ, thừa thì trả 503. Proved by: test.
4. Sai 5 lần trong 15 phút với cùng email và địa chỉ mạng thì bị chặn 15 phút, kể cả khi gõ đúng, với lời "Thử sai nhiều lần quá. Hãy đợi 15 phút rồi thử lại." Email không tồn tại cũng bị chặn như vậy. Nhiều yêu cầu gửi cùng lúc không lách được. Lượt chưa được kiểm mật khẩu, vì hàng chờ đầy hay database ngừng, không bị tính. Proved by: test với đồng hồ giả và 20 lượt cùng lúc; e2e sai 5 lần.
5. Phiên là 32 byte ngẫu nhiên trong cookie `httpOnly`, `SameSite=Lax`, `Secure` khi chạy https; database chỉ giữ bản băm SHA-256. Hạn 7 ngày từ lúc đăng nhập, không gia hạn. Đăng xuất xóa phiên khỏi database, cookie chép trước đó không dùng được. Proved by: test phiên hết hạn; e2e chép cookie rồi đăng xuất. Đang băm mật khẩu cũ mà chủ shop đặt lại hoặc khóa thì không mở được phiên. Proved by: test với hai kết nối.
6. Mỗi yêu cầu có cookie phiên đều tra phiên và tài khoản trong database. Khóa tài khoản, đổi vai trò, đặt lại mật khẩu có hiệu lực ở yêu cầu kế tiếp. Người bị khóa đang mở trang thì về trang đăng nhập với lời "Phiên đã kết thúc. Hãy đăng nhập lại.", và trang đăng nhập đứng yên. Người bị hạ quyền thì menu bỏ mục Tài khoản và trang đó trả 403. Khách không có cookie thì không tốn câu truy vấn nào. Proved by: e2e hai trình duyệt cho cả ba việc.
7. `requireStaff` nhận nhân viên và chủ shop, `requireOwner` chỉ nhận chủ shop. Mọi server function của dashboard phải có một trong hai, mọi server route phải có `staffRoute` hoặc `ownerRoute`, hoặc có tên trong danh sách được mở kèm lý do. Proved by: `tooling/__tests__/server-functions.test.ts`, thấy đỏ với một hàm và một route thiếu lớp kiểm; e2e gọi thẳng hàm của trang Tài khoản khi là khách, nhân viên, chủ shop.
8. Trang Tài khoản, chỉ chủ shop: danh sách tên, email, vai trò, trạng thái; thêm người (tên, email, vai trò, mật khẩu), sửa tên và vai trò, khóa, mở khóa, đặt lại mật khẩu. Email không trùng, không phân biệt hoa thường. Ở dòng của chính mình chỉ sửa được tên: không tự khóa, tự đổi vai trò, hay đặt lại mật khẩu ở đây, máy chủ cũng từ chối. Proved by: e2e từng việc.
9. Không khóa hay hạ quyền được chủ shop cuối cùng còn hoạt động, kể cả khi hai chủ shop hạ quyền nhau cùng lúc. Proved by: test hai kết nối, lặp 20 lần.
10. Đặt lại mật khẩu hoặc khóa thì mọi phiên của người đó bị xóa. Ai cũng tự đổi được mật khẩu của mình ở trang Mật khẩu sau khi gõ mật khẩu hiện tại; đổi xong thì các phiên khác bị xóa, phiên đang dùng còn. Mật khẩu hiện tại gõ sai 5 lần trong 15 phút thì bị chặn 15 phút, đếm riêng theo tài khoản, nên người lạ dò ở trang đăng nhập không chặn được người đang làm việc. Proved by: test; e2e.
11. Lệnh `create-owner <email>` tạo chủ shop, in một mật khẩu ngẫu nhiên ra màn hình một lần. Email đã có thì đặt lại mật khẩu, mở khóa và cho lại quyền chủ shop. Lệnh có trong image `ops`. Proved by: test chạy hai lần rồi đăng nhập; `tooling/check-ops-image.sh`.
12. Postgres ngừng thì trang khách vẫn mở được, trang quản trị báo 503, không ai bị đăng xuất. Kể cả khi Postgres treo chứ không ngắt: một câu truy vấn bị bỏ sau 11 giây. Proved by: test với một cổng nhận kết nối rồi im lặng; test `load` khi database lỗi; e2e với app trỏ vào database không có.
13. Không còn tệp, biến môi trường, dịch vụ, tài liệu nào của Keycloak, FastAPI, backend giả, Redis, và các trang `projects`, `preferences`, `users`, `account` cũ. Ba skill về Redis cũng bỏ. Proved by: `git grep -il "keycloak\|fastapi\|redis\|fake-backend\|API_BASE_URL"` chỉ còn `docs/sdlc`, `prototype`, tệp khóa của pnpm và các skill chép từ ngoài (Docker, Vercel, giấy phép) vốn lấy Redis làm ví dụ; `pnpm knip`.

## Design

**Phiên nằm trong database, không trong cookie.** Bản 1 dự tính viết một `PasswordProvider` cho hệ phiên có sẵn của kit. Đọc kỹ thì hệ đó sinh ra để giữ token của dịch vụ khác: gia hạn token, khóa giữa nhiều máy, phiên trong Redis, `web` gia hạn hộ `dashboard`. Ở đây không có token nào. Giữ nó thì có hai nguồn trả lời "ai đang đăng nhập": cookie và database, và mỗi hàm mới phải nhớ chọn đúng nguồn. Vì vậy thay cả hệ bằng một nguồn: cookie chỉ có mã phiên, database trả lời. Lớp kiểm nào cũng đọc từ đó, nên không còn lớp kiểm tin cookie để dùng nhầm. Bỏ được `iron-session`, `openid-client`, `SESSION_SECRET`, `REDIS_URL`, `WEB_ORIGIN`, `/api/session`, `/auth/start`, `/auth/callback`.

| Nơi                                    | Việc                                                                                                            |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `packages/db/src/password.server.ts`   | `hashPassword`, `checkPassword`, hàng chờ băm                                                                   |
| `packages/db/src/sessions.server.ts`   | `startSession(db, { id, passwordHash })`, `findSession(db, token)`, `endSession(db, token)`                     |
| `packages/db/src/users.server.ts`      | `listUsers`, `createUser`, `changeUser`, `resetPassword`, `changePassword`, `checkSignIn`                       |
| `packages/db/src/instance.server.ts`   | một `db` cho cả tiến trình, từ `DATABASE_URL`                                                                   |
| `packages/db/scripts/create-owner.ts`  | mục 11                                                                                                          |
| `packages/auth/src/auth.server.ts`     | cookie, `load`, `signIn`, `signOut`                                                                             |
| `packages/auth/src/attempts.server.ts` | mục 4                                                                                                           |
| `packages/auth/src/session.ts`         | `sessionMiddleware`, `optionalUser`, `requireStaff`, `requireOwner`                                             |
| `apps/web`                             | `/login`, đăng xuất                                                                                             |
| `apps/dashboard`                       | trang đầu, `features/accounts` (trang `/dashboard/accounts`), `features/password` (trang `/dashboard/password`) |

**Bảng `session`:** `token_hash` (khóa chính), `user_id`, `expires_at`. Tài khoản của app được thêm, đọc, xóa; không sửa. Đăng nhập thì xóa luôn các phiên đã hết hạn của người đó. Bảng `user` có sẵn từ chặng 1; app được thêm, đọc, sửa, không xóa.

**Mở phiên.** `startSession` khóa dòng tài khoản bằng `FOR SHARE` với điều kiện mật khẩu băm vẫn là bản vừa kiểm và tài khoản chưa bị khóa, rồi mới thêm phiên. Đặt lại mật khẩu sửa đúng dòng đó trong cùng transaction với việc xóa phiên, nên hai việc phải lần lượt: hoặc phiên bị xóa, hoặc không mở được.

**Lớp kiểm cho server route.** Lớp kiểm của server function chuyển khách về trang đăng nhập. Một lệnh `fetch` tải tệp lên đi theo chuyển hướng đó sẽ nhận trang đăng nhập với mã 200 và tưởng là xong, nên server route cần lớp riêng, trả 401 hoặc 403. Chặng này chưa có route nào cần; route đầu tiên (tải ảnh, chặng 4) viết lớp đó. Bài kiểm đã chặn route không có nó từ bây giờ.

**CSRF.** Kiểm của kit chỉ xét server function. Mở rộng cho mọi yêu cầu ghi, để server route không chỉ dựa vào `SameSite=Lax`.

**Chủ shop cuối cùng.** `changeUser` mở transaction, khóa các dòng chủ shop đang hoạt động theo thứ tự id bằng `FOR UPDATE`, rồi mới đếm. Hai lượt cùng lúc phải lần lượt.

**Giới hạn số lần sai** nằm trong bộ nhớ của tiến trình. Ở `web`, khóa là email viết thường và địa chỉ mạng; ở `dashboard`, khóa là tài khoản đang đổi mật khẩu. Lượt thử được đếm trước khi băm và xóa khi đúng. Dòng hết hạn được dọn mỗi khi có lượt mới. Khởi động lại thì đếm lại từ đầu; chấp nhận được với một máy, ghi bằng `shortcut:`. Địa chỉ mạng đọc từ header có tên trong `CLIENT_IP_HEADER`; không khai thì chỉ theo email.

**Hai người trên một trình duyệt.** Giữ cách của kit: `data-user` và `X-Shown-User`, sai người thì trả 409 và trang tải lại.

**Trang.** Dùng khung, bảng, hộp thoại, form của kit; giao diện mới đến từ chặng nền giao diện, trang này không tự đặt màu hay cỡ. Trang Tài khoản là bảng kiểu trang `users` của kit, email nằm dưới tên để bảng vừa màn hình điện thoại, cộng menu ba việc ở mỗi dòng; mỗi việc một hộp thoại. Trang đầu chào tên và có lối tới các mục người đó dùng được; chặng 4 thay bằng bảng món.

**Test.** e2e chạy trên một database `e2e` tạo lại mỗi lượt, có sẵn một chủ shop và một nhân viên; test nào sửa tài khoản thì tự tạo người của mình thẳng trong database.

## Approaches considered

- **Phiên trong database, bỏ hệ provider (chọn).** Ít mã hơn khoảng 900 dòng, một nguồn sự thật. Đổi lại, sửa của kit ở `packages/auth` không tự ghép vào được nữa.
- **`PasswordProvider` trên hệ của kit** (bản 1 dự tính). Ghép được sửa của kit, nhưng kéo theo gia hạn token, Redis, hai loại lớp kiểm, và câu truy vấn database vẫn phải có.
- **Better Auth hoặc thư viện khác.** Có sẵn đặt lại mật khẩu qua email, đăng nhập bằng Google, đều là thứ chưa ai cần; thêm bảng và khái niệm riêng của nó.
- **Đếm lượt sai trong Postgres.** Sống qua khởi động lại, nhưng thêm một lần ghi cho mỗi lượt thử của kẻ dò mật khẩu.

## Safe because

- Kẻ có bản sao database không đăng nhập được: phiên và mật khẩu đều là bản băm.
- Trang khác không gửi được yêu cầu bằng cookie của người dùng: kiểm CSRF của kit, mở rộng cho mọi yêu cầu ghi, cộng `SameSite=Lax`. Proved by: test yêu cầu `POST` tới một server route với `Origin` lạ.
- Middleware phiên chạy đúng một lần cho mỗi yêu cầu dù vừa ở lớp chung vừa ở từng hàm: không cần giả định này nữa. `load` nhớ câu trả lời theo yêu cầu, nên gọi mấy lần cũng một câu truy vấn. Proved by: `packages/auth/src/__tests__/auth.server.test.ts`.
- Server function của dashboard đi dưới `/dashboard`. Proved by: `apps/web/e2e/accounts.spec.ts`, bài "the functions of the page answer owners only" đọc địa chỉ của yêu cầu thật.
- Ai có thể lạm dụng: người lạ dò mật khẩu (mục 1, 3, 4); nhân viên cũ (6, 10); nhân viên gọi thẳng hàm của chủ shop (7); người ngồi vào máy đang mở (8 và 10: không tự đặt lại mật khẩu ở trang Tài khoản, đổi thì phải gõ mật khẩu hiện tại). Người đó vẫn thêm được một chủ shop mới; chấp nhận, vì hỏi lại mật khẩu ở mỗi việc làm phiền người dùng thật mỗi ngày.

## Areas of concern

- Không khai `CLIENT_IP_HEADER` thì ai biết email của chủ shop cũng khóa được đăng nhập của người đó 15 phút mỗi lần. Spec vận hành phải khai `CF-Connecting-IP`. Người đang đăng nhập không bị ảnh hưởng, và `create-owner` không qua giới hạn này nhưng cũng không gỡ được nó; khởi động lại `web` thì gỡ.
- `scrypt` với N = 2^16, r = 8, p = 2 (một trong các mức OWASP khuyên) dùng 64 MB mỗi phép. Hai app, mỗi app hai phép: nhiều nhất 256 MB.
- Khi database ngừng lúc đăng xuất, người dùng thấy lỗi và vẫn còn đăng nhập. Khác bản 1, vốn chấp nhận báo đã thoát; báo lỗi thật thà hơn.
- Bản 1 viết "phần Redis của kit để nguyên, không bật". Sau chặng này không còn gì dùng nó, nên bỏ luôn. Cần lại thì lấy từ kit.

## Fresh read

Understood as: đăng nhập chuyển hẳn vào web này; cookie chỉ giữ một mã ngẫu nhiên, Postgres trả lời người đó là ai ở mỗi yêu cầu; hai vai trò, trang Tài khoản cho chủ shop, trang Mật khẩu cho mọi người, lệnh `create-owner`; Keycloak, FastAPI, backend giả, Redis và các trang ví dụ bị gỡ.

Points: 9, used: 9. RAM tính cho cả hai app; CSRF cho server route; giới hạn đổi mật khẩu đếm riêng; mật khẩu cũ thắng cuộc đua với lần đặt lại; việc trên dòng của chính mình; Postgres treo; lượt chưa kiểm không tính; lớp kiểm của server route; cách chứng minh mục 13.

Different from what the owner asked: nothing. Khác spec bản 1: bỏ hệ provider và phần Redis của kit thay vì giữ; đăng xuất lúc database ngừng thì báo lỗi. Tự thêm: giới hạn khi đổi mật khẩu, không tự hạ quyền mình, nhiều nhất 20 lượt chờ băm.
