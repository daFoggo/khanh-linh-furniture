import { expect, test } from "vite-plus/test"

import type { ShopPhoto, ShopVariant } from "../shop.ts"
import {
  inRange,
  pickVariant,
  priceRanges,
  scenePhoto,
  zaloText,
} from "../shop.ts"

const million = (value: number) => value * 1_000_000

test("prices are split at round numbers and no range is empty", () => {
  const prices = [13.9, 14.5, 16.9, 19.9, 21.2, 21.9, 31.1, 34.9].map(million)
  expect(priceRanges(prices)).toEqual([
    { from: 0, to: million(20) },
    { from: million(20), to: million(30) },
    { from: million(30) },
  ])
})

test.each([
  [[1.29, 1.49, 1.59, 1.75, 1.89, 4.29]],
  [[11.1, 11.4, 12.2, 12.9, 13.5, 13.8]],
  [[0.2, 0.35, 0.5, 90, 91, 92, 1999]],
  [[3, 3, 3, 3, 9]],
])("every range of %s has a price, and every price one range", (list) => {
  const prices = list.map(million)
  const ranges = priceRanges(prices)
  expect(ranges.length).toBeGreaterThanOrEqual(2)
  expect(ranges.length).toBeLessThanOrEqual(4)
  for (const range of ranges)
    expect(prices.some((price) => inRange(price, range))).toBe(true)
  for (const price of prices)
    expect(ranges.filter((range) => inRange(price, range))).toHaveLength(1)
})

test("one price, or none, has no ranges", () => {
  expect(priceRanges([])).toEqual([])
  expect(priceRanges([5_000_000, 5_000_000])).toEqual([])
})

const variant = (
  id: number,
  colourId: number | null,
  sizeId: number,
  stock: ShopVariant["stock"] = "in-stock"
): ShopVariant => ({ id, colourId, sizeId, price: 1000, stock })
const photo = (
  id: string,
  colourId: number | null,
  role: "main" | "extra"
): ShopPhoto => ({
  id,
  colourId,
  role,
  alt: id,
  width: 1,
  height: 1,
  transparent: true,
  focusX: 50,
  focusY: 50,
  box: null,
})
const sizes = [
  { id: 1, name: "1m6", width: 160, depth: 80, height: 75 },
  { id: 2, name: "1m8", width: 180, depth: 80, height: 75 },
]
const sofa = {
  colours: [
    { id: 10, name: "Đen", hex: "#000000", photo: null },
    { id: 11, name: "Kem", hex: "#ffffff", photo: null },
  ],
  sizes,
  variants: [
    variant(100, 10, 1, "sold-out"),
    variant(101, 10, 2),
    variant(102, 11, 1),
  ],
  photos: [
    photo("black", 10, "main"),
    photo("cream", 11, "main"),
    photo("room", null, "extra"),
    photo("cream leg", 11, "extra"),
  ],
}

test.each([
  [{}, 101],
  [{ colour: 10, size: 1 }, 100],
  [{ colour: 11 }, 102],
  [{ colour: 11, size: 2 }, 102],
  [{ size: 1 }, 102],
  [{ colour: 99, size: 99 }, 101],
  [{ colour: 11, size: 99 }, 102],
])("the choice %j shows variant %i", (choice, id) => {
  expect(pickVariant(sofa, choice).variant.id).toBe(id)
})

test("a choice comes with its colour, its sizes and its photos", () => {
  const picked = pickVariant(sofa, { colour: 11 })
  expect(picked.colour?.name).toBe("Kem")
  expect(picked.size.name).toBe("1m6")
  expect(picked.sizes.map(({ id, isSold }) => [id, isSold])).toEqual([
    [1, true],
    [2, false],
  ])
  expect(picked.photos.map(({ id }) => id)).toEqual([
    "cream",
    "room",
    "cream leg",
  ])
})

const shownPhotos = (photos: ShopPhoto[]) =>
  pickVariant({ ...sofa, photos }, { colour: 11 }).photos.map(({ id }) => id)

test("a colour without a main photo borrows the shared one, then another colour's", () => {
  const extra = photo("room", null, "extra")
  const black = photo("black", 10, "main")
  expect(shownPhotos([extra, black])).toEqual(["black", "room"])
  expect(shownPhotos([black, photo("any", null, "main")])).toEqual(["any"])
})

test("a wide place gets the large photo of the room, never one of another colour or a small one", () => {
  const seen = (
    id: string,
    colourId: number | null,
    role: "main" | "extra",
    width: number
  ) => ({ ...photo(id, colourId, role), width, transparent: false })
  const main = seen("card", 10, "main", 640)
  const small = seen("small", 10, "extra", 1000)
  const other = seen("other colour", 11, "extra", 2400)
  const large = seen("room", null, "extra", 2400)
  expect(scenePhoto([main, small, other, large], main)?.id).toBe("room")
  expect(scenePhoto([main, small, other], main)).toBeUndefined()
  const cutOut = photo("cut out", 10, "main")
  expect(scenePhoto([cutOut, large], cutOut)).toBeUndefined()
})

test("a product without colours has its photos, and all sold out still shows", () => {
  const picked = pickVariant(
    {
      colours: [],
      sizes,
      variants: [variant(1, null, 2, "sold-out")],
      photos: [photo("extra", null, "extra"), photo("lamp", null, "main")],
    },
    { colour: 10, size: 1 }
  )
  expect(picked.variant.id).toBe(1)
  expect(picked.colour).toBeUndefined()
  expect(picked.photos.map(({ id }) => id)).toEqual(["lamp", "extra"])
})

test("the text for Zalo names what the visitor looks at", () => {
  const url = "https://khanhlinh.example/san-pham/sofa-an?mau=10&co=1"
  const item = { id: 12, name: "Sofa An", price: 5_000_000 }
  expect(zaloText({ ...item, colour: "Nâu", size: "1m6" }, url)).toBe(
    `Sofa An\nMã: KL-0012\nMàu: Nâu\nCỡ: 1m6\nGiá: 5.000.000\u00A0₫\n${url}`
  )
  expect(zaloText({ ...item, isFrom: true }, url)).toBe(
    `Sofa An\nMã: KL-0012\nGiá: Từ 5.000.000\u00A0₫\n${url}`
  )
})
