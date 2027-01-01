# Spec: Chạy production trên VPS, tự cập nhật từ main

Status: approved (owner delegated stage specs on 2026-12-28). Source: chủ dự án, 01/01/2027. Record: none.

## Intent

> now what, giờ t muốn install dự án này trên máy chủ đó để dùng chạy production server

> • Cấu hình : 2 vCPU | 2GB RAM | 30GB SSD
>
> cấu hình này đủ hoạt động ko, còn cả plan move lưu trữ file cloudflare các thứ nữa

> setup xong phần liên quan ssh rồi đấy, lưu lại hướng dẫn các thứ vào dự án về sau còn tự động làm việc ci cd,...

> t changes visibility private luôn rồi nhưng cứ giữ theo chuẩn thôi, hiện tại còn cả 1 session khác cũng đang làm việc dở, nên m xem chia công việc cả 2 để setup ci cd tự động để phía server tự động update khi main ci cd xanh

> hoặc là theo hướng nào best practice nhất, m nghiên cứu xem do t cũng chưa làm bao g iowf

> ê khoan, t chỉ dùng bản miễn phí thôi, thế để t mở public

Câu cuối thay cho phần "private" ở câu trước: repo công khai, và không dịch vụ nào được phát sinh phí.

Chủ dự án, trong chat ngày 01/01/2027, theo thứ tự đó. Phiên kia giữ `apps/`, `packages/`, PR 28 và chặng 7; bản nháp spec vận hành của phiên đó đã gộp vào đây.

Hôm nay web chỉ chạy tạm từ PC của chủ dự án, tắt PC là mất. Sau thay đổi này, merge vào `main` là bản mới tự lên VPS, bản hỏng tự quay về bản trước, database có bản sao lưu, và cách vận hành nằm trong `docs/deploy.md`.

Ràng buộc: repo **công khai**, không bí mật nào nằm trong git; chỉ dùng gói miễn phí; VPS 2 nhân, 1,9 GB RAM, không có `cron`, `jq`; 2 GB swap và `linger` đã bật; tài khoản deploy thuộc nhóm `docker` nhưng không có `sudo` không mật khẩu; VPS nằm trên máy của người khác và chỉ vào được qua Tailscale.

Ngoài phạm vi: code đọc ghi ảnh trên R2 (nhánh `r2-photos`, PR 28), dịch vụ tách nền, mở địa chỉ chính `noi-that-khanh-linh.com` (chờ chủ dự án), cảnh báo khi web sập, nhiều máy chủ, bản sao ảnh ngoài Cloudflare, khóa xóa của bucket R2.

## Requirements

1. `deploy/compose.yaml` chạy `postgres`, `web`, `dashboard`, `cloudflared`, và `ops` chỉ khi được gọi. Không dịch vụ nào có `ports`. Cả bốn có `restart: unless-stopped`, giới hạn bộ nhớ, và log tối đa 3 tệp 10 MB. `web`, `dashboard`, `ops` chạy `read_only`, `cap_drop: ALL`. Tổng giới hạn bộ nhớ của bốn dịch vụ không quá 1,5 GB. Proved by: `tooling/__tests__/compose.test.ts`; `docker stats` trên VPS.
2. Chỉ `cloudflared` là đường vào `web`, nên `CLIENT_IP_HEADER=CF-Connecting-IP` tin được. `dashboard` và `postgres` không tới được từ ngoài mạng của compose. Proved by: `ss -tln` trên VPS không có cổng mới; `/dashboard` mở qua địa chỉ công khai chuyển về trang đăng nhập.
3. Job `release` trong `.github/workflows/ci.yml` chỉ chạy khi đẩy vào `main` và job `check` xanh. Nó build ba image từ đúng commit đó, đẩy lên một gói GHCR duy nhất `ghcr.io/dafoggo/khanh-linh-furniture` với thẻ `web-<sha>`, `dashboard-<sha>`, `ops-<sha>`, rồi mới chuyển thẻ `production` sang image `ops` của commit đó. Nhãn `org.opencontainers.image.revision` của mỗi image là commit. Nếu `main` đã có commit mới hơn thì không chuyển thẻ `production`. Job cũng xóa các bản image cũ, giữ 10 lần phát hành gần nhất, và không bao giờ xóa bản mà `production` trỏ tới. Chỉ job này có `packages: write`; GitHub không giữ bí mật nào của VPS. Proved by: lần chạy thật sau khi merge.
4. `deploy/deploy.sh` trên VPS đọc commit từ nhãn của `production`. Khác bản đang chạy thì: kéo ba image, lấy thư mục `deploy/` của commit đó từ image `ops` ra `releases/<sha>`, sao lưu database, chạy `migrate`, rồi `docker compose up -d --wait`. Trùng thì thoát 0 và không đụng gì. Hai lượt không chạy cùng lúc (`flock`). Proved by: `tooling/check-deploy.sh`.
5. Bản mới không khỏe thì script chạy lại bản trước, thoát khác 0, và không thử lại commit đó nữa; commit sau vẫn được triển khai. Kéo image, sao lưu hoặc `migrate` hỏng thì bản đang chạy giữ nguyên. Proved by: `tooling/check-deploy.sh` với một bản cố ý hỏng.
6. `deploy/deploy.sh <sha>` chuyển sang đúng commit đó, kể cả lùi, không chạy `migrate` khi lùi, và lượt tự động sau không ghi đè cho tới khi có commit mới hơn trên `production`. Proved by: `tooling/check-deploy.sh`.
7. `deploy/backup.sh` ghi `pg_dump -Fc` vào thư mục sao lưu, giữ 14 bản hằng ngày và 5 bản trước khi triển khai. Tệp dở dang không bao giờ mang tên của bản xong. Khi đủ bốn biến `BACKUP_R2_*` thì đẩy thêm lên bucket đó bằng `curl --aws-sigv4`, khóa không hiện trong danh sách tiến trình hay log; đẩy hỏng thì thoát khác 0 nhưng bản trên máy vẫn còn. `deploy/restore.sh <tệp>` đọc bản sao vào một database mới rồi mới tráo tên; hỏng ở bước nào cũng về lại database cũ, và database cũ luôn được giữ. Proved by: `tooling/check-deploy.sh` khôi phục bằng tệp hỏng, với `migrate` hỏng, rồi với bản tốt và đếm lại dòng; lượt đẩy thật khi có khóa.
8. `deploy/install.sh` chạy lại được nhiều lần: tạo `.env` quyền 600 (thư mục gốc 700) với mật khẩu Postgres ngẫu nhiên nếu chưa có, không bao giờ ghi đè `.env` có sẵn, cài timer của systemd cho tài khoản: kiểm tra bản mới mỗi 5 phút, sao lưu lúc 2 giờ sáng giờ Việt Nam. Proved by: chạy hai lần trên VPS, `systemctl --user list-timers`.
9. Web tự chạy lại sau khi VPS khởi động lại. Proved by: khởi động lại VPS thật (chủ dự án chạy, vì cần `sudo`).
10. `docs/deploy.md` nói cách cài, phát hành, lùi bản, sao lưu, khôi phục, xem log, tạo tài khoản chủ shop, thêm khóa R2, nâng bản vá và bản lớn của Postgres; có dòng trong `docs/README.md` và `CLAUDE.md`. Repo không chứa tên tailnet, địa chỉ IP, mật khẩu hay token. Proved by: `docs-links.test.ts`; đọc diff.

## Design

- Thư mục trên VPS: `~/khanh-linh/releases/<sha>` (compose và script của từng bản), `~/khanh-linh/current` (liên kết tới bản đang chạy), `~/khanh-linh/.env`, `~/khanh-linh/backups`, `~/khanh-linh/state`. Mọi đường dẫn suy ra từ một biến gốc, để `check-deploy.sh` chạy trên thư mục tạm.
- Compose và script đi trong image `ops`, nên chúng luôn khớp với app, và VPS không cần quyền đọc mã nguồn.
- Gói GHCR để công khai như repo, nên VPS kéo image mà không cần khóa GitHub. Image không chứa bí mật: `tooling/check-image.sh` tìm tệp `.env`.
- `compose.yaml` ở gốc repo giữ nguyên, chỉ để phát triển.
- `web` build với `DASHBOARD_ORIGIN=http://dashboard:3000`. Ảnh nằm trong volume chung, `dashboard` ghi, `web` chỉ đọc; khi `.env` có đủ `R2_*` và mã hỗ trợ, app tự dùng R2.
- `.env` chung cho compose, nhưng mỗi dịch vụ chỉ nhận biến nó cần: `web` và `dashboard` không thấy `DATABASE_ADMIN_URL`, `BACKUP_R2_*` hay token của tunnel.
- `cloudflared` dùng token của tunnel có sẵn; cấu hình của tunnel trên Cloudflare đổi đích thành `http://web:3000` lúc chuyển.
- Postgres chỉnh cho máy nhỏ: `shared_buffers=128MB`, `max_connections=40` (hai app, mỗi app tối đa 10 kết nối).
- Migration phải chạy được với bản app trước, vì lùi bản không lùi database. Ghi trong `docs/deploy.md`.
- Các image cũ được dọn sau khi triển khai xong, giữ bản đang chạy và bản trước. Không dùng `docker system prune` hay `--volumes`.

## Approaches considered

- **VPS tự kéo (chọn)**: GitHub không giữ đường vào VPS; chậm tối đa 5 phút.
- GitHub Actions đẩy qua SSH và Tailscale: nhanh hơn, nhưng GitHub phải giữ khóa SSH và khóa Tailscale; lộ là mất máy. VPS lại là máy được chia sẻ từ tailnet khác.
- Runner tự chạy trên VPS: ai đẩy được một nhánh là chạy được lệnh trên máy production, GitHub khuyên không dùng với repo công khai vì pull request lạ chạy được mã trên máy, và runner chiếm thêm RAM.
- Build trên VPS: 1,9 GB RAM không chắc đủ, và làm chậm web đang chạy.

## Safe because

- Database đang chạy chỉ bị đổi bởi `migrate`, luôn sau một bản sao lưu thành công: kiểm bằng `tooling/check-deploy.sh`.
- Ai có thể lạm dụng: ai merge được vào `main` thì đưa được mã lên VPS, như ý định; pull request từ ngoài không chạy job `release` và không có quyền ghi gói. Người giữ máy chủ vật lý đọc được đĩa: không chặn được, đã báo chủ dự án.
- `cloudflared` tới được `web` qua tên dịch vụ: `unproven`, kiểm lúc chuyển tunnel.

## Areas of concern

- Gói GHCR lần đầu có thể ở chế độ riêng tư; chủ dự án mở công khai một lần trên GitHub. Chưa mở thì VPS không kéo được và bản đang chạy giữ nguyên.
- Repo về riêng tư lần nữa thì CI bị tính phút, và VPS cần khóa `read:packages`.
- Bản sao lưu không mã hóa riêng: bucket kín, còn đĩa VPS thì người giữ máy đọc được dù có mã hóa bản sao lưu hay không.
- Chưa có khóa `BACKUP_R2_*` thì bản sao lưu chỉ nằm trên chính VPS.

## Fresh read

not run: the reader was stopped by the owner before it answered, and the spec changed since.
