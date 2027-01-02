# Spec: Bắt lỗi của CI trước khi đẩy, và CI chạy nhanh hơn

Status: lane M

## Intent

> ko bỏ CI nhưng có cách nào speed up quy trình dev local ko nhỉ theo các talk, blog,... hoặc m nghiên cứu thêm xem, chứ dev local xong cứ làm 1 tí lại tạo PR -> merge lại CI các kiểu siêu lâu

> mà tại sao hay lỗi mấy cái CI xàm xàm nhỉ có nghiên cứu, thư viện hay c ác best practices nào hay cascah nào bản thân các model, agent chủ động viết chuẩn, né sớm các lỗi CI ko

> nói chung xong cứ tự nghiên cứu đề xuất ra giiar pháp tốt nhất đóng gói dưới dạng nào tiện lợi nhất vầ tốt nhất cho agent, skills, docs,.... hay cái gì tùy ý m, và loop làm đến triệt để cho xong nhá

> m nghiên cứu xem cái nào là tốt nhất, rồi tự đề xuất và xử lý, để máy bypass permission mode cho t

Chủ dự án, trong chat ngày 02/01/2027. Câu cuối nói về hai việc còn chờ quyết của bản soát trước: luật buộc chia việc cho agent, và các lệnh git nguy hiểm.

88 lượt CI gần nhất của pull request: 26 lượt đỏ. Đọc log của 30 job đỏ: khoảng 14 vì máy này khác máy CI (Linux, font, WebKit, không có `.env.local`), 6 vì test chỉ đo một lần khi trang còn chuyển động, 4 đến 5 vì không chạy lại kiểm tra trên đúng bản sẽ đẩy, 1 do bên ngoài. Một lượt xanh mất 9 phút ở mức giữa, khoảng 11 phút khi có job `images`, và 39 pull request mất 23 phút ở mức giữa từ lúc mở tới lúc merge.

Sau thay đổi này, agent chạy một lệnh để thử bản đã commit trong đúng image của CI, và lệnh push từ chối mã chưa qua lệnh đó. CI chạy song song nhiều hơn.

Ngoài phạm vi: bỏ bớt test hay job của CI; dịch vụ trả phí; bấm merge tự động (là cài đặt của GitHub, không nằm trong repo).

## Requirements

1. `pnpm rehearse` lấy đúng commit hiện tại, không lấy tệp chưa commit, chạy trong image Playwright mà `ci.yml` nêu, trên một Postgres riêng, và chạy đúng các lệnh `pnpm` của job `checks`. Đạt thì ghi lại cây tệp đã đạt; hỏng thì mã thoát khác 0 và không ghi. Proved by: chạy thật trên commit này, và trên một commit cố ý hỏng.
2. Nó chạy thêm trong trình duyệt: các tệp `*.spec.ts` đã đổi so với `main` hoặc dùng một tệp đã đổi, mỗi test ba lần; toàn bộ gallery khi `packages/ui` đổi; và các tệp được nêu tên. Proved by: chạy thật; test của phần chọn.
3. Push bị từ chối khi cây tệp được đẩy khác bản đã diễn tập ở chỗ không phải tài liệu, kèm lệnh cần chạy. Chỉ đổi tài liệu thì không cần. Proved by: `check-push.test.ts` trên repo git thật, và một lần push thật bị từ chối.
4. Mọi test vẫn chạy trong CI: `browsers` và `gallery` chia nhiều phần hơn, `check-deploy.sh` chạy ở job riêng, chia hai phần song song, chỉ khi thay đổi chạm tới thứ nó kiểm. Proved by: `ci-scope.test.ts`; số dòng `ok` của hai phần cộng lại bằng của bản một phần; thời gian CI của pull request này.
5. Việc chỉ chia cho nhiều agent khi có từ hai phần độc lập trở lên; review vẫn do một agent không viết mã. Proved by: đọc `CLAUDE.md` và `docs/sdlc/README.md`.
6. Hook chặn các lệnh git xóa việc chưa lưu ở đâu khác và `push --force`, không chặn `--force-with-lease`. Proved by: 36 lệnh qua hook thật, ở Bash và PowerShell.
7. `pnpm test` nhanh hơn mà không bớt test: test về giới hạn đăng nhập và tài khoản băm mật khẩu ở mức rẻ nhất, còn `password.test.ts` vẫn thử mức thật. Test của `web` và `core` có hạn 30 giây như các gói khác, và `shop-speed.test.ts` chỉ giữ mức 100 ms trên máy của CI. Proved by: đủ số test như trước; làm hỏng bộ giới hạn thì test đỏ; thời gian đo trong cùng container.

## Design

- `tooling/rehearse.ts`: một lệnh, đọc image và các lệnh từ `ci.yml` nên không có bản sao để lệch. Cây tệp đã đạt ghi vào thư mục git chung, nên mọi worktree dùng được.
- `tooling/check-push.ts` có sẵn ở hook pre-push và nhận thêm điều kiện ở mục 3.
- `eslint-plugin-playwright` đã chạy thử trên mọi tệp e2e: 96 cảnh báo, 4 chỗ đáng xem, và không thấy lỗi đo một lần khi trang còn chuyển động. Không thêm.
- Đã xem `act` và Local CI của RedwoodJS: cả hai chạy nguyên workflow, nặng hơn và vẫn thiếu phần chọn test, phần lặp để tìm test chập chờn và chốt chặn lúc push.

## Areas of concern

- Docker ở máy này có 4 GB bộ nhớ, runner của CI có 16 GB. Chạy cả bộ e2e ở đây là việc của CI, không phải của lệnh này.
