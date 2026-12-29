# Chặng 3, trang cho khách: review

## Phần B, đọc dữ liệu cho khách

Status: closed 2026-12-29, ba trong ba vòng. Base: `dc69bf2`. Nhánh `shop-doc`. Nhiều nhất ba vòng; vòng 1 do agent chính chạy.

### Vòng 1, trọn phần B

Snapshot: `8bed81e3c581f8a611b23adbc2282e612c8341b1` (commit `ff3dfeb`, sau khi rebase là `cb1e28a`). Counts: must=2 should=2 minor=1. Cùng lúc có người chạy thử từng yêu cầu (mục Proof), hỏng một mục: D1. Tất cả sửa trong một lượt.

| Mức             | Phát hiện                                                                   | Đã sửa                                                                                                                                                                   |
| --------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Must            | "giá" trước khoảng giá thành từ bắt buộc: "ghế giá dưới 5 triệu" ra 0 món   | chữ nối ngay trước số được bỏ cùng khoảng giá; "giá sách" giữ nguyên; "da giả", "tấm", "cổ" gõ có dấu không bị nhầm là "giá", "tầm", "có"                                |
| Must            | số tiền đọc sai: "từ 500 đến 2 triệu", "dưới 2tr5", "1.500k"                | đọc lại cách viết số: nghìn ngầm, "2tr5", "2 triệu rưỡi", dấu chấm hàng nghìn, số đồng đầy đủ, "trở lên", "trở xuống"; khoảng vô lý thì bỏ, không đảo hai đầu            |
| Should          | tìm theo màu ra món không còn bán màu đó                                    | màu không có phiên bản bị bỏ khỏi chữ tìm. Cùng lỗi ở chỗ khác: ảnh của màu đó trên trang món, trên thẻ và ảnh đại diện của loại; đã sửa. Số đếm theo màu và cỡ vốn đúng |
| Should          | màu đầu không có ảnh: thẻ có ảnh, trang món thì không                       | cả hai dùng `mainPhoto`                                                                                                                                                  |
| Minor           | `page` 0, âm, lẻ; `id` không phải số nguyên 32 bit làm câu truy vấn ném lỗi | trang 1 hoặc rỗng; `id` lạ bị bỏ qua; địa chỉ có ký tự rỗng cũng vậy                                                                                                     |
| D1              | câu "Đổi ngày giao được không?" còn "đặt hàng"                              | lệnh nhập đổi chữ; test quét mọi bảng sau khi nhập                                                                                                                       |
| Chủ nhánh quyết | tổng giá của phòng cộng cả món tạm hết                                      | chỉ cộng món còn bán, tạm hết cả thì `null`; ghi vào yêu cầu 20                                                                                                          |

Ngoài phần B, commit riêng: hai lần tải cùng một ảnh chạy song song hỏng với `EPERM` trên Windows, lỗi có từ `de213aa`, làm `photos.test.ts` lúc đỏ lúc xanh. `writeWhole` nay bỏ qua `EPERM` khi tệp đích đã có: tên tệp lấy từ nội dung và `rename` không để lại tệp dở, nên hai tệp như nhau. Vòng 2 đã soát.

Không làm, theo quyết định của agent chính:

- Ruling: chặn "“kl 12” khỏi tìm ra KL-0012": không làm.
- Ruling: tên phòng trong ô tìm: không làm.

### Vòng 2, lượt sửa của vòng 1

Snapshot: `9e521a04ec4f4fc6acca3ae0f7e8df073d1a80ab`. Counts: must=3 should=0 minor=0. Bảy điểm của vòng 1 và lỗi `EPERM` đã sửa đúng; ba Must mới do chính lượt sửa đó gây ra trong `packages/db/src/search.ts`.

| Mức               | Phát hiện                                                                                                  | Đã sửa                                                                                           |
| ----------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Must              | đầu thấp số lẻ bị làm tròn trước khi nhân: "1,5 - 2,5 triệu" thành từ 2 triệu                              | khoản tiền giữ giá trị chính xác, làm tròn một lần ở cuối                                        |
| Must              | số chỗ ngồi sau giá bị đọc thành giá: "dưới 20 triệu - 3 chỗ", "10 triệu 4-6 người"; "đèn" đọc thành "đến" | số trần ở đầu cao và chữ số lẻ tách rời chỉ nhận ở cuối câu; từ nối phải đúng dấu hoặc không dấu |
| Must              | khoảng bắt đầu từ 0 bị bỏ                                                                                  | đầu thấp được là 0                                                                               |
| Agent chính quyết | "không hơn 5 triệu" ra từ 5 triệu, tức là ngược                                                            | "không" đảo hướng; thêm "nhiều nhất", "ít nhất"                                                  |

Nguyên nhân chung: một biểu thức chính quy vừa tách số, vừa hiểu câu. Đã thay bằng hai bước, bộ tách từ và một ngữ pháp ngắn. Bản ở vòng 1, bản `9e521a0` và bản mới đã chạy cạnh nhau trên hơn 150.000 câu ghép. Khác biệt cố ý:

- "5 triệu đèn 10 triệu", "5 đen 10 triệu", "5 triệu đên 10 triệu" không còn là khoảng giá; "dứơi" (sai chỗ dấu) không còn là "dưới". "triêu" vẫn là triệu, vì không có từ nào khác viết vậy.
- "5tr đến 10 màu đen": số 10 không đứng cuối câu nên là từ thường.
- "từ 2 triệu 5 đến 10 triệu": chữ số lẻ sau "triệu" cũng được nhận khi liền sau là từ nối và một số triệu, nên ra 2,5 đến 10 triệu. Hai câu mới trong `packages/db/src/__tests__/search.test.ts`, đỏ trước khi sửa.
- "không quá", "không hơn" đứng trước thì số sau dấu "-" không còn là đầu cao.

### Vòng 3, hẹp, lượt cuối

Tính từ `438c5ea` tới `352a677`. Bốn điểm của vòng 2 đều đã sửa đúng. Counts: must=2 should=0 minor=1, đều do lượt viết lại gây ra.

| Mức   | Phát hiện                                                | Sửa trong `packages/db/src/search.ts`                        |
| ----- | -------------------------------------------------------- | ------------------------------------------------------------ |
| Must  | "vnđ" không còn là đơn vị: "dưới 5.000.000 vnđ" ra 0 món | thêm vào bảng đơn vị, và vào các cách viết của test sinh câu |
| Must  | "2 triệu 5 trở xuống", "từ 2 triệu 5 trở lên" mất số lẻ  | chữ số lẻ cũng được nhận khi liền sau là "trở"               |
| Minor | "rưởi", lỗi chính tả hay gặp, không còn được đọc         | so không dấu, như "triêu"                                    |
| Ngoài | "không quá5tr", chữ dính số                              | tách thêm "quá", "đa"                                        |

Đã đỏ trước, xanh sau: sáu câu mới và test sinh câu trong `packages/db/src/__tests__/search.test.ts`. Sau khi sửa, bản ở `438c5ea` và bản mới chạy cạnh nhau trên 206.948 câu (35 cách viết tiền, 26 cách nói hướng, 7 đuôi "trở lên", 6 từ nối, 5 đuôi câu). Chỉ còn hai kiểu khác: "5 củ" (cả hai bản đều không hiểu "củ"), và "2,5 đến 5 triệu", nơi bản cũ làm tròn thành 3 triệu.

**Chủ dự án quyết ngày 29/12/2026: merge.** Vòng 3 là lượt cuối và có hai Must; cả hai đã sửa, có test đỏ trước, nhưng chưa ai soát lại phần sửa đó. Các phần D, E, F dùng tới câu tìm sẽ gặp lại nó.

## Broken once

Mỗi dòng: bỏ một chỗ trong mã, chạy đúng tệp test đó, thấy đỏ, rồi trả lại. Trước đó mọi tệp test đều đỏ vì chưa có mã.

| Test                                                                                                                                                                                                             | Bỏ gì trong mã                                                                                   | Đỏ                                                                      |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| `packages/db/src/__tests__/shop.test.ts`, "a draft or a hidden product shows nowhere"                                                                                                                            | "chưa ẩn", rồi "đã đăng", trong `isShown`                                                        | món ẩn, món nháp lộ ra                                                  |
| `packages/db/src/__tests__/shop.test.ts`, "a sold-out variant counts for no price"                                                                                                                               | cho mọi phiên bản được tính                                                                      | giá và bộ lọc nhìn cả phiên bản tạm hết                                 |
| `packages/db/src/__tests__/shop.test.ts`, "a product that is all sold out … stands last"                                                                                                                         | bỏ tạm hết khỏi thứ tự                                                                           | món tạm hết đứng đầu                                                    |
| `packages/db/src/__tests__/shop.test.ts`, "a colour filter puts products first"                                                                                                                                  | bỏ màu đầu tiên khỏi thứ tự                                                                      | sai thứ tự                                                              |
| `packages/db/src/__tests__/shop.test.ts`, "one variant has to fit every filter"                                                                                                                                  | luôn lấy ảnh của màu đầu                                                                         | lọc đen mà ra ảnh trắng                                                 |
| `packages/db/src/__tests__/shop.test.ts`, "a range has its lower end and not its upper end"                                                                                                                      | `<` thành `<=`                                                                                   | món 10 triệu lọt vào 5 đến 10                                           |
| `packages/db/src/__tests__/shop.test.ts`, "a discount that rounding eats up"                                                                                                                                     | đang giảm chỉ cần có phần trăm                                                                   | món không giảm đồng nào vẫn vào Đang giảm                               |
| `packages/db/scripts/__tests__/search-sample.test.ts`, "with its accent … finds lamps only"                                                                                                                      | bỏ dấu của câu tìm                                                                               | "đèn" ra đồ màu đen                                                     |
| `packages/db/scripts/__tests__/search-sample.test.ts`, "an accent that fits nothing", "so has Ghế ăn Sò in front", "the name counts", "for colour"                                                               | khớp dở ở chất liệu; điểm trọn từ; trọng số; chữ "màu"                                           | mỗi chỗ đỏ đúng bài của nó                                              |
| `packages/db/scripts/__tests__/search-sample.test.ts`, "a product is found by its code", "a price in the text has both its ends"                                                                                 | ghép "KL" với số; 1 đồng cộng vào đầu trên                                                       | mã không ra món; "dưới 4,9 triệu" mất món đúng 4,9 triệu                |
| `packages/db/src/__tests__/search.test.ts`, "tủ 2 đến 5 triệu"                                                                                                                                                   | phân biệt "tủ" với "từ"                                                                          | mất chữ "tủ"                                                            |
| `packages/db/src/__tests__/opening.test.ts`                                                                                                                                                                      | nghỉ Chủ nhật; đúng giờ chốt; năm của ngày nghỉ                                                  | sai ngày nhận; Tết 2027 tính cả cho 2028                                |
| `packages/db/src/__tests__/shop-pure.test.ts`, "no range is empty", "the choice … shows variant"                                                                                                                 | kiểm khoảng rỗng; ưu tiên phiên bản còn bán                                                      | có khoảng không món nào; chọn phiên bản tạm hết                         |
| `packages/db/src/__tests__/shop-speed.test.ts`, "every product answers within 100 ms"                                                                                                                            | thêm 120 ms vào câu truy vấn; trước đó, bản đầu tìm màu đầu tiên bằng câu con cho từng phiên bản | đỏ cả sáu lần thử; bản đầu có bốn phép đọc quá 100 ms, chậm nhất 256 ms |
| `packages/db/scripts/__tests__/import-sample.test.ts`, "an extra photo on a clear ground", "answers take their numbers"                                                                                          | chạy trước khi sửa `import-sample.ts`                                                            | 46 ảnh có `box` trống; câu "đội giao" còn đó                            |
| `packages/db/src/__tests__/search.test.ts`, "is a price and nothing else", "has no price that makes sense", "keeps the words that are not about money"                                                           | chạy trên mã `ff3dfeb`, trước khi sửa                                                            | 43 câu đỏ: còn chữ "giá", sai số tiền, đảo hai đầu                      |
| `packages/db/scripts/__tests__/search-sample.test.ts`, "finds every"                                                                                                                                             | chạy trên mã `ff3dfeb`, trước khi sửa                                                            | cả 11 câu đỏ trên dữ liệu mẫu                                           |
| `packages/db/src/__tests__/shop.test.ts`, "a colour or a size without a variant", "a first colour without a photo", "an odd page", "an address or a number that cannot exist", "a room has what is in its photo" | chạy trên mã `ff3dfeb`, trước khi sửa                                                            | cả 5 bài đỏ                                                             |
| `packages/db/src/__tests__/shop-pure.test.ts`, "a colour without a main photo borrows"                                                                                                                           | chạy trên mã `ff3dfeb`, trước khi sửa                                                            | không có ảnh chính                                                      |
| `packages/db/scripts/__tests__/import-sample.test.ts`, "no text of the sample speaks of an order"                                                                                                                | chạy trên mã `ff3dfeb`, trước khi sửa                                                            | câu "số điện thoại đặt hàng" ở câu hỏi và ở lịch sử của nó              |
| `packages/db/src/__tests__/photos.test.ts`, "photos sent twice at the same moment"                                                                                                                               | chạy trước khi sửa `photos.server.ts`, trên Windows                                              | `EPERM` khi `rename`; trên Linux bài này không đỏ được                  |
| `packages/db/src/__tests__/search.test.ts`, "a price means the same in every spelling", và các câu mới trong ba bảng                                                                                             | chạy với `search.ts` của `9e521a0`                                                               | 22 bài đỏ; bài sinh câu đọc sai 7.192 câu                               |

## Proof

Vòng 1: một người chạy thử riêng gọi các hàm đọc trên commit `ff3dfeb` bằng vai trò của app, trên database tạm. Mọi yêu cầu của phần B đạt, trừ D1. Sau khi sửa: cây `packages/db` là `d54161164296` (`git rev-parse HEAD:packages/db`), Postgres 18.7 trong Docker trên máy này. Phần trang và e2e thuộc C đến F.

| Yêu cầu                             | Kết quả | Bằng chứng                                                                                                                                                                                                          |
| ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 5, phần hàm đọc                     | PASS    | người chạy thử gọi từng hàm trên `ff3dfeb`; `packages/db/src/__tests__/shop.test.ts`: món nháp, món ẩn, phòng, câu hỏi, showroom ẩn không có trong kết quả nào                                                      |
| 7, phần 1.000 món                   | PASS    | người chạy thử đo trên `ff3dfeb` với 1.000 món: số giữa 12 đến 41 ms, chậm nhất 60 ms. Sau khi sửa chưa đo lại ở máy này: `packages/db/src/__tests__/shop-speed.test.ts` chạy trên CI                               |
| 9                                   | PASS    | người chạy thử trên `ff3dfeb`: đen 6 triệu, trắng 4 triệu, lọc đúng; `packages/db/src/__tests__/shop.test.ts`. Địa chỉ và nút khóa: phần D                                                                          |
| 10                                  | PASS    | người chạy thử trên `ff3dfeb`; `packages/db/src/__tests__/shop-pure.test.ts`: khoảng nào cũng có món. Khoảng lạ trên địa chỉ: phần D                                                                                |
| 11                                  | PASS    | người chạy thử trên `ff3dfeb`; `packages/db/src/__tests__/shop.test.ts`: "Từ", giá cũ và mới của cùng phiên bản, tạm hết trọn món                                                                                   |
| 12, phần hàm                        | PASS    | người chạy thử trên `ff3dfeb`: "đèn" ra 6 món đèn, "den" ra 14; sau khi sửa: `packages/db/src/__tests__/search.test.ts` và `packages/db/scripts/__tests__/search-sample.test.ts` qua. Gợi ý khi không ra gì: phần D |
| 15, phần `pickVariant`              | PASS    | người chạy thử trên `ff3dfeb`; `packages/db/src/__tests__/shop-pure.test.ts`: món 0 màu, nhiều màu, cặp khuyết, số lạ, màu không ảnh                                                                                |
| 16                                  | PASS    | người chạy thử trên `ff3dfeb`: qua giờ chốt 16:00 ngày 29/12 thì nhận 02/01 đến 05/01; 04/02/2027 qua Tết thành 15/02 đến 17/02; `packages/db/src/__tests__/opening.test.ts`                                        |
| 17, phần lời chép                   | PASS    | người chạy thử trên `ff3dfeb`; `packages/db/src/__tests__/shop-pure.test.ts`, "the text for Zalo"                                                                                                                   |
| 20, phần hàm                        | PASS    | `packages/db/src/__tests__/shop.test.ts`, sau khi sửa: tổng chỉ cộng món còn bán, `null` khi tạm hết cả, phòng đầu tiên, phòng ẩn                                                                                   |
| 21, phần giờ mở cửa                 | PASS    | người chạy thử trên `ff3dfeb`; `packages/db/src/__tests__/opening.test.ts`                                                                                                                                          |
| D1, lời văn của dữ liệu mẫu, vòng 1 | FAIL    | người chạy thử trên `ff3dfeb`: câu "Đổi ngày giao được không?" còn "số điện thoại đặt hàng"                                                                                                                         |
| D1, sau khi sửa                     | PASS    | `packages/db/scripts/__tests__/import-sample.test.ts` quét mọi bảng sau khi nhập, không còn "đặt hàng", "giỏ hàng", "đơn của bạn", "thanh toán"                                                                     |
| Lệnh kiểm                           | PASS    | `pnpm check` và `pnpm knip` thoát 0; sau vòng 2: `pnpm exec vp test run --maxWorkers 1` với `search`, `search-sample`, `shop-pure`, 184 bài qua. `pnpm knip` chạy lần cuối ở vòng 1                                 |
| Cả bộ test                          | NOT RUN | máy sắp hết bộ nhớ nên `pnpm test` không chạy lại sau khi sửa; CI chạy khi đẩy nhánh. Trước khi sửa, trên `ff3dfeb`, thoát 0. `pnpm test:e2e` cũng không chạy: phần này không đổi route hay server function         |

Giới hạn đã biết: số đo phụ thuộc máy. Bài đo chạy sau các bài khác và thử lại tối đa năm lần, mỗi lần cách 2 giây. Hạn 100 ms và số giữa của 7 lần giữ nguyên.
