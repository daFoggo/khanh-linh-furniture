# Spec: Không làm mất chữ đang gõ

Status: approved (29/12/2026, chủ dự án giao quyền tự duyệt spec từng chặng). Source: buổi soát giao diện của [Giao diện sạch](../2026-12-29-giao-dien-sach/review.md), các mục deferred. Record: none

## Intent

Chủ shop và nhân viên gõ câu trả lời dài trong hộp thoại của dashboard. Hôm nay có ba cách để mất hết chữ đó mà không ai hỏi, và một lời báo sai:

1. Bấm Back của trình duyệt, thói quen đóng hộp trên điện thoại, thì sang trang khác, chữ mất. Tải lại trang cũng vậy.
2. Phiên hết trong lúc gõ (bảy ngày, đổi mật khẩu, bị đặt lại mật khẩu) thì bấm lưu là bị đưa sang trang đăng nhập, chữ mất.
3. Lưu mà máy chủ không trả lời: lời báo khuyên xem lại danh sách, mà danh sách không có câu trả lời để xem. Bấm Hủy thì hộp hỏi lại khẳng định "chưa được lưu", ngược với câu vừa rồi.

Chặng 4 và 6 sẽ có form dài hơn nhiều (món, phòng, bài viết) và chép đúng khuôn này, nên sửa ở khuôn trước.

Kèm một lỗi nhỏ cùng nguồn: tên có dấu xếp sai thứ tự ở trang tài khoản.

Ngoài phạm vi: tự lưu nháp, giữ chữ qua lần tải lại. Câu hỏi dài bị cắt trong ô một dòng: vẫn đọc và sửa được bằng cách di con trỏ; đổi sang ô nhiều dòng kéo theo cách xử lý Enter của bộ gõ tiếng Việt, chữ dán có xuống dòng và Safari cũ, nên để tới khi chặng 4 cần ô như vậy. Trang Mật khẩu không cần hỏi: ba ô ngắn, gõ lại được, và trình duyệt không nên giữ mật khẩu.

## Requirements

1. Hộp đang có chữ gõ dở, bấm Back hay Forward trong app: trang và địa chỉ đứng yên, hiện đúng hộp "Bỏ phần đang gõ?" đang có. "Gõ tiếp" giữ nguyên chữ; "Bỏ" đóng hộp và ở lại trang, như khi bấm Escape. Đang gửi thì Back không làm gì, như Escape hôm nay. Không có chữ gõ dở thì Back đi luôn. Proved by: e2e ở 390 và 1280 px, Chromium và WebKit.
2. Đang gõ dở mà tải lại, đóng tab, hay Back ra khỏi app thì trình duyệt hỏi bằng hộp của nó. Không gõ dở thì không hỏi. Proved by: e2e bắt hộp `beforeunload`.
3. Hết phiên trong lúc hộp có chữ gõ dở, dù do bấm lưu hay do trang tự đọc lại: hộp ở lại, chữ còn nguyên, và hiện "Phiên đã kết thúc. Đăng nhập lại ở cửa sổ mới, rồi quay lại đây lưu tiếp." với liên kết mở trang đăng nhập ở tab mới. Đăng nhập xong, bấm lưu thì lời báo mất và lưu được. Hộp không có chữ gõ dở, hay trang không có hộp, giữ hành vi hôm nay. Proved by: e2e hai tab, Chromium và WebKit.
4. Nếu ở tab kia **người khác** đăng nhập: trang tải lại cho người mới như hôm nay, không hỏi, và không ghi gì dưới tên người mới. Chữ của người trước mất, có chủ ý. Proved by: e2e có chữ gõ dở, cả khi bấm lưu lẫn khi quay lại tab.
5. Lưu mà không có trả lời thì lời báo chỉ đúng chỗ xem được sự thật. Proved by: test component cho từng dòng; e2e chặn trả lời khi sửa câu hỏi.

   | Việc                                                        | Lời khuyên                                                                      |
   | ----------------------------------------------------------- | ------------------------------------------------------------------------------- |
   | sửa câu hỏi                                                 | có thể đã lưu; chép lại phần vừa gõ, đóng cửa sổ, mở Lịch sử của câu này để xem |
   | thêm câu hỏi, thêm tài khoản, sửa tài khoản, ẩn, hiện, khóa | có thể đã lưu; đóng cửa sổ và xem danh sách (như hôm nay)                       |
   | khôi phục bản cũ                                            | có thể đã khôi phục; đóng rồi mở lại Lịch sử                                    |
   | đặt lại mật khẩu cho người khác                             | có thể đã đổi; bấm đặt lại lần nữa cũng không sao                               |

6. Từ lúc một lần lưu không có trả lời cho tới khi lưu được, hộp hỏi bỏ nói "có thể chưa được lưu" thay vì "chưa được lưu". Áp dụng cho mọi hộp, câu hỏi lẫn tài khoản. Trong khoảng đó, nếu lưu lại mà bị báo bản cũ, lời báo nói thêm rằng thay đổi kia có thể là lần lưu vừa rồi của chính người này. Proved by: e2e để máy chủ lưu thật rồi cắt trả lời, lưu lại, rồi bấm Hủy.
7. Trang tài khoản xếp tên theo thứ tự tiếng Việt: An, Ánh, Ấn, chu, Dung, Đức, Em. Proved by: test của `listUsers` trên Postgres thật.

## Design

`WorkDialog` là nơi duy nhất biết có chữ gõ dở, nên phần lớn nằm ở đó, và mọi hộp sau này được hưởng.

- `useBlocker` của TanStack Router, tắt khi không có chữ gõ dở, `shouldBlockFn` luôn trả `true` ngay. Không dùng `withResolver`: router chỉ trả địa chỉ về chỗ cũ sau khi có câu trả lời, nên trong lúc hỏi, địa chỉ và trang sẽ lệch nhau.
- Trang tới là `/login` thì hộp hiện lời báo hết phiên thay vì hỏi bỏ. Lời báo mất khi lần lưu kế tiếp bắt đầu, và hiện lại nếu lần đó cũng gặp phiên đã hết. `FormError` không vẽ gì khi lỗi là lời chuyển hướng, để không có hai lời báo.
- `mutationCache.config.onError` của thư viện chờ `router.navigate` xong rồi lần lưu mới thành lỗi; lần chuyển trang bị chặn thì không bao giờ xong. `apps/dashboard/src/router.tsx` bọc nó lại để không chờ.
- Người khác đăng nhập: hai chỗ đang gọi `location.reload()` (`server-fn-fetch.ts` và `features/auth/queries.ts`) dùng chung một hàm, hàm đó đánh dấu "đang tải lại cho người khác" để `enableBeforeUnload` không hỏi.
- `WorkDialog` nhận `error` của lần lưu và tự nhớ đã từng có lần không trả lời (`isUnanswered` đang có). Bốn lời của mục 5 đi qua tham số `unanswered` đang có của `FormError`.
- Mục 7: `order by name collate "vi-x-icu"`.
- `apps/web/playwright.config.ts` có thêm project WebKit chỉ chạy tệp e2e của thay đổi này; CI đã cài sẵn WebKit cho trang mẫu.

Không đổi gì ở máy chủ xác thực: phiên vẫn hết như cũ, cookie vẫn bị xóa như cũ.

**Ai có thể lợi dụng.** Người ngồi vào máy sau khi phiên hết vẫn thấy chữ đang gõ trong hộp, như họ thấy mọi thứ đang mở trên màn hình; họ không lưu được vì mỗi lần gọi vẫn bị kiểm phiên. Mục 4 giữ việc chữ của người này không được lưu dưới tên người kia, và không để lại trên màn cho người kia.

## Thứ có sẵn đã xem

| Việc           | Đã xem                                                                                                               | Dùng gì                                                    |
| -------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Chặn rời trang | `useBlocker` của `@tanstack/react-router` 1.172.1, đọc mã đã cài: chặn cả Back lẫn liên kết, có `enableBeforeUnload` | dùng thẳng                                                 |
| Hộp hỏi bỏ     | `WorkDialog` đã có `AlertDialog`                                                                                     | dùng lại                                                   |
| Xếp tên        | Postgres 18.7-alpine đang chạy có `vi-x-icu`; đã chạy thử, ra đúng thứ tự của mục 7                                  | `collate`                                                  |
| Tự lưu nháp    | `sessionStorage`                                                                                                     | không dùng: chữ của người này sẽ nằm lại máy cho người sau |

## Areas of concern

- Điều cả thay đổi dựa vào: lần lưu gặp phiên đã hết đi qua `router.navigate`, cái chặn dừng được nó, hộp không bị gỡ, và lưu lại được. Đã chứng minh ngày 29/12/2026 bằng mã thử trong app thật (Chromium): bấm Back; lưu sau khi xóa cookie, đăng nhập ở tab khác, lưu lại thành công; và phiên hết lúc trang tự đọc lại. Lần thử đầu lộ ra nút lưu kẹt mãi ở trạng thái đang gửi, nên có dòng về `mutationCache` ở Design. WebKit cũng vậy, đã chạy ngày 29/12/2026: `apps/web/e2e/unsaved.spec.ts`, mỗi test ba lần, đều qua.
- Trang câu hỏi là trang đầu tiên của lần mở (vào từ dấu trang, hay ngay sau khi đăng nhập) thì Back ra khỏi app, chỉ trình duyệt hỏi được. Safari trên iPhone có thể không hỏi. Chấp nhận: chủ dự án và nhân viên sửa nội dung trên máy tính.

## Fresh read

Understood as: `WorkDialog` chặn chuyển trang khi còn chữ chưa lưu: hỏi trước khi Back, báo trước khi tải lại, và ở lại khi phiên hết. Người khác đăng nhập thì không lưu. Lời báo sau một lần lưu không có trả lời trở thành đúng, tên xếp theo tiếng Việt.

Points: 10, used: 10. Sau khi đọc: bỏ ô câu hỏi nhiều dòng (điểm 2, 9, 10); người khác đăng nhập thì tải lại không hỏi, thay vì hỏi rồi báo lỗi, vì trang sẽ hỏi đi hỏi lại (3); "Bỏ" ở lại trang thay vì đi tiếp, và Back lúc đang gửi không làm gì (5); nêu rõ lời khuyên cho từng việc, kể cả tài khoản (7); nhớ lần không trả lời cho tới khi lưu được (6); lời báo hết phiên mất khi lưu lại (8); thêm project WebKit (1); nhận giới hạn khi Back ra khỏi app (4).

Different from what the owner asked: chủ dự án không nêu các lỗi này; chúng do buổi soát giao diện tìm ra. Chủ dự án đã giao tiếp tục theo quy trình, soát và lấp chỗ hổng của nghiệp vụ.
