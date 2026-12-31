import { expect, test } from "vite-plus/test"

import { type Product, productSchema } from "../product.ts"
import { productCode } from "../shop.ts"
import { sampleProduct } from "./sample.ts"

const errorsOf = (change: Partial<Product>) =>
  productSchema
    .safeParse({ ...sampleProduct(1), ...change })
    .error?.issues.map(({ path, message }) => `${path.join(".")}: ${message}`)

const { colours, sizes, variants, photos } = sampleProduct(1)

test("a full product is accepted", () => {
  expect(errorsOf({})).toBeUndefined()
})

test("a product without colours has variants without a colour", () => {
  const plain = [
    {
      colour: null,
      size: "1m6",
      price: 5000,
      stock: { state: "sold-out" as const },
    },
  ]
  expect(errorsOf({ colours: [], variants: plain, photos: [] })).toBeUndefined()
  expect(errorsOf({ variants: plain })).toEqual(["variants: unknown-option"])
})

test.each<[string, Partial<Product>]>([
  ["colours: duplicate-name", { colours: [...colours, ...colours] }],
  ["sizes: duplicate-name", { sizes: [...sizes, ...sizes] }],
  ["variants: duplicate-variant", { variants: [...variants, ...variants] }],
  ["variants: unknown-option", { sizes: sizes.slice(0, 1) }],
  [
    "photos: unknown-option",
    {
      colours: colours.slice(1),
      variants: variants.filter(({ colour }) => colour === "Kem"),
    },
  ],
  [
    "photos: two-main-photos",
    { photos: [...photos, ...photos.filter(({ role }) => role === "main")] },
  ],
])("%s", (error, change) => {
  expect(errorsOf(change)).toEqual([error])
})

test("made to order needs its days in order", () => {
  const late = [
    {
      colour: "Nâu",
      size: "1m6",
      price: 5000,
      stock: { state: "made-to-order" as const, minDays: 9, maxDays: 3 },
    },
  ]
  expect(errorsOf({ variants: late })).toEqual([
    "variants.0.stock.maxDays: days-out-of-order",
  ])
})

test("an id that no row can have is refused before the database", () => {
  const id = 2 ** 31
  const saved = colours.map((colour) => ({ ...colour, id }))
  expect(errorsOf({ categoryId: id })).toHaveLength(1)
  expect(errorsOf({ colours: saved })).toHaveLength(colours.length)
})

test("the code comes from the number", () => {
  expect(productCode(7)).toBe("KL-0007")
  expect(productCode(12345)).toBe("KL-12345")
})

test("spaces around a name do not break what points to it", () => {
  const spaced = structuredClone(sampleProduct(1))
  for (const option of [...spaced.colours, ...spaced.sizes]) option.name += " "
  for (const row of spaced.variants) {
    row.colour += " "
    row.size = ` ${row.size}`
  }
  for (const photo of spaced.photos) photo.colour &&= ` ${photo.colour}`
  expect(productSchema.parse(spaced)).toEqual(sampleProduct(1))
})

test("control characters are refused in text, while newlines stay valid in description", () => {
  expect(errorsOf({ name: "\u0001Sofa" })).toHaveLength(1)
  expect(errorsOf({ name: "Sofa\nAn" })).toHaveLength(1)
  expect(errorsOf({ material: "Vải\tnhập" })).toHaveLength(1)
  const badColours = sampleProduct(1)
  if (badColours.colours[0]) badColours.colours[0].name = "\u0001Nâu"
  for (const variant of badColours.variants) {
    if (variant.colour === "Nâu") variant.colour = "\u0001Nâu"
  }
  for (const photo of badColours.photos) {
    if (photo.colour === "Nâu") photo.colour = "\u0001Nâu"
  }
  expect(errorsOf(badColours)).toBeDefined()
  expect(
    errorsOf({ description: "Dòng 1\tCột 2\n\nDòng 2\r\nDòng 3" })
  ).toBeUndefined()
  expect(errorsOf({ name: "Sofa\tAn" })).toHaveLength(1)
  expect(errorsOf({ description: "Dòng 1\u0001Dòng 2" })).toHaveLength(1)
})
