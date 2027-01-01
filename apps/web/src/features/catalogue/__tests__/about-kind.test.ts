import { money } from "@workspace/db/marks"
import { expect, test } from "vite-plus/test"

import { isPlainFirstPage, kindQuestion, kindSum } from "../about-kind"

const sofa = { slug: "sofa", name: "Sofa" }
const other = { slug: "khac", name: "Khác" }
const prices = { lowest: 4_000_000, highest: 9_500_000 }
const one = { lowest: 4_000_000, highest: 4_000_000 }

test("the sum counts the models and names the lowest and the highest price", () => {
  expect(kindSum(sofa, 8, prices)).toBe(
    `8 mẫu sofa, giá từ ${money(4_000_000)} đến ${money(9_500_000)}.`
  )
  expect(kindSum(sofa, 1, one)).toBe(`1 mẫu sofa, giá ${money(4_000_000)}.`)
  expect(kindSum(other, 3, prices)).toBe(
    `3 món nội thất khác, giá từ ${money(4_000_000)} đến ${money(9_500_000)}.`
  )
  expect(kindSum(other, 1, one)).toBe(
    `1 món nội thất khác, giá ${money(4_000_000)}.`
  )
})

test("a kind has its question, and the kind for the rest has none", () => {
  expect(kindQuestion("den")?.question).toBe("Treo đèn thả cao bao nhiêu?")
  expect(kindQuestion("khac")).toBeUndefined()
  expect(kindQuestion("constructor")).toBeUndefined()
})

test("only the first page in its own order and without a filter is plain", () => {
  expect(isPlainFirstPage({ trang: 1 })).toBe(true)
  expect(isPlainFirstPage({ trang: 2 })).toBe(false)
  expect(isPlainFirstPage({ trang: 1, mau: "den" })).toBe(false)
  expect(isPlainFirstPage({ trang: 1, gia: "duoi-5" })).toBe(false)
  expect(isPlainFirstPage({ trang: 1, xep: "gia-tang" })).toBe(false)
})
