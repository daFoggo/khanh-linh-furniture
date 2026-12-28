import { expect, test } from "vite-plus/test"

import { parseSearch } from "../search.ts"

const between = (from: number, to?: number) =>
  to === undefined ? { from } : { from, to: to + 1 }

test.each([
  ["Ghế  DƯỚI 5 triệu", ["ghế"], between(0, 5_000_000)],
  ["ghe duoi 5tr", ["ghe"], between(0, 5_000_000)],
  ["từ 5 đến 10tr", [], between(5_000_000, 10_000_000)],
  ["sofa 500k - 1,5 triệu", ["sofa"], between(500_000, 1_500_000)],
  ["đèn trên 2 triệu", ["đèn"], between(2_000_000)],
  ["tu 2 den 5 trieu", [], between(2_000_000, 5_000_000)],
  ["tủ 2 đến 5 triệu", ["tủ"], between(2_000_000, 5_000_000)],
  ["trên 2 triệu dưới 3 triệu", [], between(2_000_000, 3_000_000)],
  ["bàn 6 người", ["bàn", "6", "người"], undefined],
  ["KL-0012", ["kl0012"], undefined],
  ["dưới 5 trăng", ["dưới", "5", "trăng"], undefined],
])("%s is read as words and a price", (text, words, price) => {
  expect(parseSearch(text)).toEqual({ words, ...(price && { price }) })
})

const million = 1_000_000
test.each([
  ["ghế giá dưới 5 triệu", between(0, 5 * million)],
  ["ghế giá từ 5 đến 20 triệu", between(5 * million, 20 * million)],
  ["ghế giá 10 - 20 triệu", between(10 * million, 20 * million)],
  ["ghế tầm giá 10 - 20 triệu", between(10 * million, 20 * million)],
  ["ghế khoảng giá từ 5 đến 10tr", between(5 * million, 10 * million)],
  ["ghế có giá trên 3 triệu", between(3 * million)],
  ["ghế có giá trong khoảng 5-10tr", between(5 * million, 10 * million)],
  ["ghế giá: dưới 5tr", between(0, 5 * million)],
  ["ghế gia duoi 5 trieu", between(0, 5 * million)],
  ["ghế tầm 5 đến 10 triệu", between(5 * million, 10 * million)],
  ["ghế khoảng 5 đến 10 triệu", between(5 * million, 10 * million)],
  ["ghế từ 500 đến 2 triệu", between(500_000, 2 * million)],
  ["ghế 1.500 đến 2 triệu", between(1_500_000, 2 * million)],
  ["ghế từ 100 đến 200 triệu", between(100 * million, 200 * million)],
  ["ghế từ 5tr đến 10", between(5 * million, 10 * million)],
  ["ghế từ 5 tới 10 triệu", between(5 * million, 10 * million)],
  ["ghế từ 5 đến dưới 10 triệu", between(5 * million, 10 * million)],
  ["ghế trên 5 đến 10 triệu", between(5 * million, 10 * million)],
  ["ghế từ 1.000.000 đến 2.000.000đ", between(million, 2 * million)],
  ["ghế 500.000 - 2 triệu", between(500_000, 2 * million)],
  ["ghế dưới 2tr5", between(0, 2_500_000)],
  ["ghế dưới 2tr500", between(0, 2_500_000)],
  ["ghế dưới 2 triệu rưỡi", between(0, 2_500_000)],
  ["ghế từ 1tr5 đến 2tr5", between(1_500_000, 2_500_000)],
  ["ghế dưới 1.500k", between(0, 1_500_000)],
  ["ghế dưới 1,500k", between(0, 1_500_000)],
  ["ghế dưới 1.500 nghìn", between(0, 1_500_000)],
  ["ghế dưới 1.5 triệu", between(0, 1_500_000)],
  ["ghế dưới 5.000.000", between(0, 5 * million)],
  ["ghế dưới 5,000,000", between(0, 5 * million)],
  ["ghế dưới 5.000.000đ", between(0, 5 * million)],
  ["ghế dưới 5.000.000 ₫", between(0, 5 * million)],
  ["ghế dưới 5000000", between(0, 5 * million)],
  ["ghế dưới 5000000 đồng", between(0, 5 * million)],
  ["ghế 5 triệu trở lên", between(5 * million)],
  ["ghế từ 5 triệu", between(5 * million)],
  ["ghế từ 5 triệu trở lên", between(5 * million)],
  ["ghế giá 5 triệu trở xuống", between(0, 5 * million)],
  ["ghế từ 5.000.000 trở xuống", between(0, 5 * million)],
  ["ghế ít hơn 5 triệu", between(0, 5 * million)],
  ["ghế 2 - 3tr", between(2 * million, 3 * million)],
])("%s is a price and nothing else", (text, price) => {
  expect(parseSearch(text)).toEqual({ words: ["ghế"], price })
})

test.each([
  "ghế từ 10 triệu đến 5 triệu",
  "ghế từ 50 đến 2 triệu",
  "ghế trên 5 triệu dưới 3 triệu",
  "ghế dưới 500 đồng",
  `ghế dưới ${"9".repeat(60)} triệu`,
])("%s has no price that makes sense, so it has none", (text) => {
  expect(parseSearch(text)).toEqual({ words: ["ghế"] })
})

test.each([
  ["giá sách", ["giá", "sách"], undefined],
  ["giá sách dưới 5 triệu", ["giá", "sách"], between(0, 5 * million)],
  ["giá sách giá dưới 5 triệu", ["giá", "sách"], between(0, 5 * million)],
  ["tủ giá 2 triệu trở lên", ["tủ"], between(2 * million)],
  ["bàn 4 - 6 người", ["bàn", "4", "6", "người"], undefined],
  [
    "bàn 4-6 người 5-10 triệu",
    ["bàn", "4", "6", "người"],
    between(5 * million, 10 * million),
  ],
  ["bàn từ 6 người", ["bàn", "từ", "6", "người"], undefined],
  ["tủ 1m6 dưới 5 triệu", ["tủ", "1m6"], between(0, 5 * million)],
])("%s keeps the words that are not about money", (text, words, price) => {
  expect(parseSearch(text)).toEqual({ words, ...(price && { price }) })
})

test.each(["khuyến mãi", "đang giảm giá", "giam gia", "SALE"])(
  "%s asks for what is on sale",
  (text) => {
    expect(parseSearch(`ghế ${text}`)).toEqual({ words: ["ghế"], onSale: true })
  }
)

test.each([
  ["sa lông da", ["sofa", "da"]],
  ["sa long", ["sofa"]],
  ["kệ ti vi gỗ", ["tủ", "thấp", "gỗ"]],
  ["ke tivi", ["tu", "thap"]],
  ["đèn ngủ", ["đèn", "bàn"]],
])("%s is also looked for by its name in the shop", (text, synonym) => {
  expect(parseSearch(text).synonym).toEqual(synonym)
})

test("an accent that is typed counts in a synonym too", () => {
  expect(parseSearch("đen ngủ").synonym).toBeUndefined()
})

test.each(["", "  ", "?!… ", "':*&|<>()\\", "\u0000", "🛋️"])(
  "%j asks for nothing",
  (text) => {
    expect(parseSearch(text)).toEqual({ words: [] })
  }
)

test("operators of Postgres never reach a word", () => {
  expect(parseSearch("đèn':* & !ghế | <-> \\").words).toEqual(["đèn", "ghế"])
})

test("accents typed as separate marks are the same letters", () => {
  expect(parseSearch("Đèn".normalize("NFD")).words).toEqual(["đèn"])
})

test("a long text is cut at 100 characters", () => {
  expect(parseSearch(`${"a".repeat(100)} đèn`).words).toEqual(["a".repeat(100)])
})
