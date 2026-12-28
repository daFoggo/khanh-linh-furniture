import { z } from "zod/mini"

const text = z.string().check(z.trim(), z.minLength(1), z.maxLength(200))
const optionName = z.string().check(z.trim())
const centimetres = z.int().check(z.positive(), z.maximum(2000))
const percent = z.int().check(z.gte(0), z.lte(100))
const permille = z.int().check(z.gte(0), z.lte(1000))

const box = z.object({
  x: permille,
  y: permille,
  width: permille.check(z.positive()),
  height: permille.check(z.positive()),
})
export type Box = z.infer<typeof box>

export const hues = ["nau", "xam", "kem", "den", "xanh", "vang"] as const

const savedId = z.optional(z.int32())

const colour = z.object({
  id: savedId,
  name: text,
  hex: z.string().check(z.toLowerCase(), z.regex(/^#[0-9a-f]{6}$/)),
  hue: z.nullable(z.enum(hues)),
})

const size = z.object({
  id: savedId,
  name: text,
  width: centimetres,
  depth: centimetres,
  height: centimetres,
})

const days = z.int().check(z.positive(), z.maximum(365))
const stock = z.discriminatedUnion("state", [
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

const variant = z.object({
  colour: z.nullable(optionName),
  size: optionName,
  price: z
    .int()
    .check(z.gte(1000), z.maximum(2_000_000_000), z.multipleOf(1000)),
  stock,
})

const productPhoto = z.object({
  photoId: z.string().check(z.regex(/^[0-9a-f]{32}$/)),
  colour: z.nullable(optionName),
  role: z.enum(["main", "extra"]),
  alt: text,
  focusX: percent,
  focusY: percent,
  box: z.nullable(box),
})

const isUnique = (values: string[]) => new Set(values).size === values.length

export const productSchema = z
  .object({
    slug: z.string().check(z.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)),
    name: text,
    categoryId: z.int32(),
    material: text,
    description: z.string().check(z.trim(), z.maxLength(5000)),
    specs: z
      .array(z.object({ label: text, value: text }))
      .check(z.maxLength(30)),
    customSize: z.boolean(),
    bestSeller: z.boolean(),
    wide: z.boolean(),
    hanging: z.boolean(),
    tileScale: z.int().check(z.gte(10), z.lte(100)),
    colours: z.array(colour).check(z.maxLength(20)),
    sizes: z.array(size).check(z.minLength(1), z.maxLength(20)),
    variants: z.array(variant).check(z.minLength(1), z.maxLength(400)),
    photos: z.array(productPhoto).check(z.maxLength(60)),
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

export const productCode = (id: number) => `KL-${String(id).padStart(4, "0")}`
