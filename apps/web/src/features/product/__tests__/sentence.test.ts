import type { ShopProduct, Stock } from "@workspace/db/shop"
import { expect, test } from "vite-plus/test"

import { factSentence } from "../sentence"
import { product } from "./sample"

const plain = (text: string) => text.replaceAll("\u00A0", " ")
const sentence = (
  change: Partial<ShopProduct> = {},
  kind: string | undefined = "Sofa",
  showrooms: { name: string; address: string }[] = []
) => plain(factSentence({ ...product, ...change }, kind, showrooms))

const only = (stock: Stock): Partial<ShopProduct> => ({
  variants: [{ id: 1, colourId: 10, sizeId: 1, price: 4_000_000, stock }],
})

test("a product says what it is in one sentence", () => {
  expect(sentence({ material: "Vải, chân gỗ" })).toBe(
    "Sofa vải, chân gỗ, rộng 180 × sâu 80 × cao 75 cm, 2 màu, giá từ 4.000.000 ₫. Đặt làm, giao và lắp tận nhà."
  )
})

test("a fact that is not there leaves no gap", () => {
  const text = sentence({
    ...only("in-stock"),
    colours: product.colours.slice(0, 1),
    isFrom: false,
  })
  expect(text).toBe(
    "Sofa vải, rộng 160 × sâu 80 × cao 75 cm, giá 4.000.000 ₫. Có sẵn, giao và lắp tận nhà."
  )
  expect(sentence({ ...only("sold-out"), colours: [] })).toMatch(
    /cm, giá từ 4\.000\.000 ₫\. Hết hàng\.$/
  )
})

test("a kind that says nothing is left out, and a short name keeps its capitals", () => {
  const other = { category: { slug: "khac", tint: null }, material: "Gỗ sồi" }
  expect(sentence(other, "Khác")).toMatch(/^Gỗ sồi, rộng/)
  expect(factSentence(product, undefined, [])).toMatch(/^Vải, rộng/)
  expect(sentence({ material: "MDF phủ gỗ" })).toMatch(/^Sofa MDF phủ gỗ, /)
})

const where = (...names: string[]) =>
  sentence(
    only("in-stock"),
    "Sofa",
    names.map((name) => ({ name, address: "1 Phố Thử" }))
  ).split(". ")[1]

test("a city is named only when a showroom stands in it", () => {
  expect(where("TP. Hồ Chí Minh", "Hà Nội")).toBe(
    "Có sẵn, giao và lắp tận nhà ở Hà Nội và TP.HCM."
  )
  expect(where("Showroom chính")).toBe("Có sẵn, giao và lắp tận nhà.")
})

test.each([
  ["Showroom 1", "120 Phố Huế, Hai Bà Trưng, Hà Nội", "ở Hà Nội"],
  ["Showroom 2", "300 Xa lộ Hà Nội, Thủ Đức, TP.HCM", "ở TP.HCM"],
  ["Xa lộ Hà Nội", "300 Xa lộ Hà Nội, TP.HCM", "ở TP.HCM"],
  ["Hà Nội", "12 Phố Huế", "ở Hà Nội"],
  ["Showroom 3", "12 Phố Huế", ""],
  ["Showroom 4", "120 Phố Huế, Hai Bà Trưng, Hà Nội, Việt Nam", "ở Hà Nội"],
  ["Showroom 5", "12 Phố Huế, Việt Nam", ""],
  ["Showroom 6", "Số 120, Phố Huế", ""],
  ["Showroom Phố Huế", "120 Phố Huế, Hai Bà Trưng", ""],
  ["Showroom 7", "5 Lê Lợi, Thành phố Huế", "ở Huế"],
])(
  "a street named after a city is not that city: %s, %s",
  (name, address, place) => {
    expect(
      sentence(only("in-stock"), "Sofa", [{ name, address }]).split(". ")[1]
    ).toBe(`Có sẵn, giao và lắp tận nhà${place && " "}${place}.`)
  }
)
