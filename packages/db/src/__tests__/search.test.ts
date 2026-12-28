import { expect, test } from "vite-plus/test"

import { parseSearch } from "../search.ts"

const between = (from: number, to?: number) =>
  to === undefined ? { from } : { from, to: to + 1 }

test.each([
  ["Ghế  DƯỚI 5 triệu", ["ghế"], between(0, 5_000_000)],
  ["ghe duoi 5tr", ["ghe"], between(0, 5_000_000)],
  ["từ 5 đến 10tr", [], between(5_000_000, 10_000_000)],
  ["sofa 500k - 1,5 triệu", ["sofa"], between(500_000, 1_500_000)],
  ["sofa từ 10 triệu đến 5 triệu", ["sofa"], between(5_000_000, 10_000_000)],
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
