import type { ShopPhoto, ShopProduct } from "@workspace/db/shop"
import { expect, test } from "vite-plus/test"

import {
  captionOf,
  changeColour,
  describeProduct,
  isInFirstColour,
  isSample,
  splitPhotos,
} from "../view"

const photo = (
  id: string,
  colourId: number | null,
  role: ShopPhoto["role"],
  isCutOut: boolean
): ShopPhoto => ({
  id,
  colourId,
  role,
  alt: id,
  width: 1200,
  height: 900,
  transparent: isCutOut,
  focusX: 50,
  focusY: 50,
  box: isCutOut ? { x: 0, y: 0, width: 1000, height: 1000 } : null,
})
const photos = [
  photo("black", 10, "main", true),
  photo("cream", 11, "main", false),
  photo("side", null, "extra", true),
  photo("room", null, "extra", false),
]
const product: ShopProduct = {
  id: 12,
  slug: "sofa-may",
  name: "Sofa Mây",
  material: "Vải",
  category: { slug: "sofa", tint: "sky" },
  wide: false,
  hanging: false,
  tileScale: 100,
  photo: photos[0] ?? null,
  colours: [
    { id: 10, name: "Đen", hex: "#000000", photo: null },
    { id: 11, name: "Kem", hex: "#ffffff", photo: null },
  ],
  price: 4_000_000,
  isFrom: true,
  isSoldOut: false,
  code: "KL-0012",
  description: "",
  specs: [],
  customSize: false,
  sizes: [
    { id: 1, name: "1m6", width: 160, depth: 80, height: 75 },
    { id: 2, name: "1m8", width: 180, depth: 80, height: 75 },
  ],
  photos,
  variants: [
    { id: 1, colourId: 10, sizeId: 1, price: 5_000_000, stock: "sold-out" },
    {
      id: 2,
      colourId: 10,
      sizeId: 2,
      price: 6_000_000,
      stock: "made-to-order",
    },
    { id: 3, colourId: 11, sizeId: 1, price: 4_000_000, stock: "in-stock" },
  ],
  related: [],
  kindTotal: 1,
}

const ids = (list: ShopPhoto[]) => list.map(({ id }) => id)

test("the main photo leads the stage, whatever its kind, and only cut out photos join it", () => {
  const black = splitPhotos(product, 10)
  expect(ids(black.stage)).toEqual(["black", "side"])
  expect(ids(black.scenes)).toEqual(["room"])
  const cream = splitPhotos(product, 11)
  expect(ids(cream.stage)).toEqual(["cream", "side"])
  expect(ids(cream.scenes)).toEqual(["room"])
})

test("a cut out photo without a frame joins the stage, and shows whole", () => {
  const back = { ...photo("back", null, "extra", true), box: null }
  const { stage, scenes } = splitPhotos(
    { ...product, photos: [...photos, back] },
    10
  )
  expect(ids(stage)).toEqual(["black", "side", "back"])
  expect(stage.at(-1)?.box).toEqual({ x: 0, y: 0, width: 1000, height: 1000 })
  expect(ids(scenes)).toEqual(["room"])
})

test("a caption leaves out the name of the product, which the page says already", () => {
  expect(captionOf(product, { alt: "Sofa Mây, chân gỗ" })).toBe("Chân gỗ")
  expect(captionOf(product, { alt: "Sofa Mây trong phòng" })).toBe(
    "Sofa Mây trong phòng"
  )
  expect(captionOf(product, { alt: "" })).toBe("")
})

test("a close-up of a material is a sample, a part made of it is not", () => {
  expect(["Vải", "Gỗ", "Vân gỗ óc chó", "Da"].map(isSample)).toEqual([
    true,
    true,
    true,
    true,
  ])
  expect(["Chân gỗ", "Dây đèn", "Trong phòng", ""].map(isSample)).toEqual([
    false,
    false,
    false,
    false,
  ])
})

test("a product without photos has an empty stage", () => {
  expect(splitPhotos({ ...product, photos: [] }, 10)).toEqual({
    stage: [],
    scenes: [],
  })
})

test("only a further photo without a colour, beside another colour, names the first one", () => {
  const [black, , side] = photos
  if (!black || !side) throw new Error("the photos are above")
  expect(isInFirstColour(product, side, 11)).toBe(true)
  expect(isInFirstColour(product, side, 10)).toBe(false)
  expect(isInFirstColour(product, black, 11)).toBe(false)
  expect(isInFirstColour({ ...product, colours: [] }, side, undefined)).toBe(
    false
  )
})

test("a colour that lacks the size takes one it has, and says which was left", () => {
  expect(changeColour(product, { colour: 10, size: 2 }, 11)).toEqual({
    choice: { colour: 11, size: 1 },
    lostSize: "1m8",
  })
  expect(changeColour(product, { colour: 10, size: 1 }, 11)).toEqual({
    choice: { colour: 11, size: 1 },
    lostSize: undefined,
  })
})

test("search engines read the price and the stock that the address shows", () => {
  const { path, facts, image } = describeProduct(product, "https://shop.test")
  expect(path).toBe("/san-pham/sofa-may")
  expect(facts).toMatchObject({
    "@type": "Product",
    name: "Sofa Mây",
    sku: "KL-0012",
    image: ["https://shop.test/anh/black-1200.webp"],
    offers: {
      price: 6_000_000,
      priceCurrency: "VND",
      availability: "https://schema.org/MadeToOrder",
      url: "https://shop.test/san-pham/sofa-may",
    },
  })
  expect(image).toEqual({
    path: "/anh/black-1200.webp",
    width: 1200,
    height: 900,
    alt: "black",
  })
  expect(
    describeProduct({ ...product, photos: [] }, "https://shop.test").image
  ).toBeUndefined()
})
