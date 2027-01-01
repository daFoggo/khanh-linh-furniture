import { z } from "zod/mini"

import { hues } from "./shop.ts"
import { line, multiline, noControl } from "./text.ts"

const text = line()
const optionName = z.string().check(z.trim(), noControl)
const centimetres = z.int().check(z.positive(), z.maximum(2000))
const percent = z.int().check(z.gte(0), z.lte(100))
const permille = z.int().check(z.gte(0), z.lte(1000))

export const boxSchema = z
  .object({
    x: permille,
    y: permille,
    width: permille.check(z.positive()),
    height: permille.check(z.positive()),
  })
  .check(
    z.refine(
      ({ x, y, width, height }) => x + width <= 1000 && y + height <= 1000,
      {
        error: "box-out-of-bounds",
      }
    )
  )
export type Box = z.infer<typeof boxSchema>

const savedId = z.optional(z.int32())

export const colourSchema = z.object({
  id: savedId,
  name: text,
  hex: z.string().check(z.toLowerCase(), z.regex(/^#[0-9a-f]{6}$/)),
  hue: z.nullable(z.enum(hues)),
})

export const sizeSchema = z.object({
  id: savedId,
  name: text,
  width: centimetres,
  depth: centimetres,
  height: centimetres,
})

const days = z.int().check(z.positive(), z.maximum(365))
export const stockSchema = z.discriminatedUnion("state", [
  z.object({ state: z.literal("in-stock") }),
  z.object({ state: z.literal("sold-out") }),
  z
    .object({ state: z.literal("made-to-order"), minDays: days, maxDays: days })
    .check(
      z.refine(({ minDays, maxDays }) => minDays <= maxDays, {
        path: ["maxDays"],
        error: "days-out-of-order",
      })
    ),
])

export const priceSchema = z
  .int()
  .check(z.gte(1000), z.maximum(2_000_000_000), z.multipleOf(1000))

export const variantSchema = z.object({
  colour: z.nullable(optionName),
  size: optionName,
  price: priceSchema,
  stock: stockSchema,
})

export const productPhotoSchema = z.object({
  photoId: z.string().check(z.regex(/^[0-9a-f]{32}$/)),
  colour: z.nullable(optionName),
  role: z.enum(["main", "extra"]),
  alt: text,
  focusX: percent,
  focusY: percent,
  box: z.nullable(boxSchema),
})

const isUnique = (values: string[]) => new Set(values).size === values.length

export const productSchema = z
  .object({
    slug: z.string().check(z.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)),
    name: text,
    categoryId: z.int32(),
    material: text,
    description: multiline(0, 5000),
    specs: z
      .array(z.object({ label: text, value: text }))
      .check(z.maxLength(30)),
    customSize: z.boolean(),
    bestSeller: z.boolean(),
    wide: z.boolean(),
    hanging: z.boolean(),
    tileScale: z.int().check(z.gte(10), z.lte(100)),
    colours: z.array(colourSchema).check(z.maxLength(20)),
    sizes: z.array(sizeSchema).check(z.minLength(1), z.maxLength(20)),
    variants: z.array(variantSchema).check(z.minLength(1), z.maxLength(400)),
    photos: z.array(productPhotoSchema).check(z.maxLength(60)),
  })
  .check(
    z.refine(({ colours }) => isUnique(colours.map(({ name }) => name)), {
      path: ["colours"],
      error: "duplicate-name",
    }),
    z.refine(({ sizes }) => isUnique(sizes.map(({ name }) => name)), {
      path: ["sizes"],
      error: "duplicate-name",
    }),
    z.refine(
      ({ variants }) =>
        isUnique(variants.map((v) => JSON.stringify([v.colour, v.size]))),
      { path: ["variants"], error: "duplicate-variant" }
    ),
    z.refine(
      ({ colours, sizes, variants }) =>
        variants.every(
          (v) =>
            sizes.some(({ name }) => name === v.size) &&
            (colours.length === 0
              ? v.colour === null
              : colours.some(({ name }) => name === v.colour))
        ),
      { path: ["variants"], error: "unknown-option" }
    ),
    z.refine(
      ({ colours, photos }) =>
        photos.every(
          (photo) =>
            photo.colour === null ||
            colours.some(({ name }) => name === photo.colour)
        ),
      { path: ["photos"], error: "unknown-option" }
    ),
    z.refine(
      ({ photos }) =>
        isUnique(
          photos
            .filter(({ role }) => role === "main")
            .map(({ colour: name }) => name ?? "")
        ),
      { path: ["photos"], error: "two-main-photos" }
    )
  )
export type Product = z.infer<typeof productSchema>

export const adminProductStatuses = [
  "all",
  "published",
  "draft",
  "hidden",
] as const
export type AdminProductStatus = (typeof adminProductStatuses)[number]

export const adminProductPageSize = 24

export const adminProductFilterSchema = z.object({
  q: z._default(z.string().check(z.trim(), z.maxLength(200)), ""),
  category: z._default(z.string().check(z.trim(), z.maxLength(100)), ""),
  status: z._default(z.enum(adminProductStatuses), "all"),
  page: z._default(z.int().check(z.positive(), z.maximum(100_000)), 1),
})
export type AdminProductFilter = z.infer<typeof adminProductFilterSchema>

export const updateProductPricesSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("all"),
    price: priceSchema,
  }),
  z.object({
    mode: z.literal("variants"),
    variants: z
      .array(
        z.object({
          id: z.int32(),
          price: priceSchema,
          stock: stockSchema,
        })
      )
      .check(
        z.minLength(1),
        z.maxLength(400),
        z.refine(
          (items) => new Set(items.map((v) => v.id)).size === items.length,
          { error: "duplicate-variant" }
        )
      ),
  }),
])
export type UpdateProductPrices = z.infer<typeof updateProductPricesSchema>

export type PhotoMeta = {
  width: number
  height: number
  transparent: boolean
}

export type AdminCategory = {
  id: number
  slug: string
  name: string
}

export type AdminProductRow = {
  id: number
  code: string
  slug: string
  name: string
  material: string
  category: AdminCategory
  publishedAt: Date | null
  hiddenAt: Date | null
  version: number
  minPrice: number | null
  maxPrice: number | null
  variantCount: number
  hasActiveSale: boolean
  mainPhoto: (PhotoMeta & { id: string }) | null
}

export type AdminProductList = {
  total: number
  page: number
  pageSize: number
  items: AdminProductRow[]
}

export type AdminProductVariantRow = {
  id: number
  colour: string | null
  size: string
  price: number
  stock: Product["variants"][number]["stock"]
}

export type AdminProductDetail = {
  id: number
  code: string
  version: number
  publishedAt: Date | null
  hiddenAt: Date | null
  product: Product
  photoMeta: Record<string, PhotoMeta>
  variantRows: AdminProductVariantRow[]
  hasActiveSale: boolean
}
