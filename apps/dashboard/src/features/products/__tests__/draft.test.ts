import { ApiError } from "@workspace/core/errors/api-error"
import type { Product } from "@workspace/db/product"
import { expect, test } from "vite-plus/test"

import { normalizeListSearch } from "@/lib/list-search"
import {
  addColourToDraft,
  apiFieldErrors,
  draftSignature,
  isDraftUniform,
  parseDraft,
  removeColourFromDraft,
  toDraft,
} from "../draft"
import { readProductsSearch } from "../schemas"

const baseProduct: Product = {
  slug: "sofa-thu",
  name: "Sofa Thử",
  categoryId: 1,
  material: "Vải bố",
  description: "",
  specs: [{ label: "Tải trọng", value: "120 kg" }],
  customSize: false,
  bestSeller: false,
  wide: false,
  hanging: false,
  tileScale: 90,
  colours: [],
  sizes: [
    { name: "1m6", width: 160, depth: 80, height: 75 },
    { name: "2m0", width: 200, depth: 80, height: 75 },
  ],
  variants: [
    {
      colour: null,
      size: "1m6",
      price: 5_000_000,
      stock: { state: "in-stock" },
    },
    {
      colour: null,
      size: "2m0",
      price: 7_200_000,
      stock: { state: "made-to-order", minDays: 10, maxDays: 15 },
    },
  ],
  photos: [],
}

test("toDraft assigns stable keys across edits and ignores keys in signature", () => {
  const d1 = toDraft(baseProduct)
  const specKey = d1.specs[0]?.key
  const d2 = {
    ...d1,
    specs: d1.specs.map((s) => ({ ...s, label: "Khối lượng" })),
  }
  expect(d2.specs[0]?.key).toBe(specKey)
  expect(draftSignature(d1)).not.toBe(draftSignature(d2))

  const cloned = toDraft(baseProduct)
  expect(draftSignature(d1)).toBe(draftSignature(cloned))
})

test("adding first colour and removing last colour preserve per-size prices and stock", () => {
  const initial = toDraft(baseProduct)
  const withOne = addColourToDraft(initial, true)
  const c1 = withOne.colours[0]
  if (!c1) throw new Error("expected colour")

  expect(withOne.variants).toHaveLength(2)
  expect(
    withOne.variants.map((v) => [v.colourKey, v.price, v.stockState])
  ).toEqual([
    [c1.key, "5000000", "in-stock"],
    [c1.key, "7200000", "made-to-order"],
  ])

  const backToNone = removeColourFromDraft(withOne, c1.key)
  expect(backToNone.colours).toHaveLength(0)
  expect(
    backToNone.variants.map((v) => [v.colourKey, v.price, v.stockState])
  ).toEqual([
    [null, "5000000", "in-stock"],
    [null, "7200000", "made-to-order"],
  ])
})

test("renaming a colour to match an existing colour does not merge variants or photos", () => {
  const d0 = toDraft({
    ...baseProduct,
    colours: [
      { name: "Nâu", hex: "#6b4a2f", hue: "nau" },
      { name: "Xám", hex: "#777777", hue: "xam" },
    ],
    sizes: [{ name: "1m6", width: 160, depth: 80, height: 75 }],
    variants: [
      {
        colour: "Nâu",
        size: "1m6",
        price: 5_000_000,
        stock: { state: "in-stock" },
      },
      {
        colour: "Xám",
        size: "1m6",
        price: 6_000_000,
        stock: { state: "in-stock" },
      },
    ],
  })
  const renamed = {
    ...d0,
    colours: d0.colours.map((c, i) =>
      i === 1 ? { key: c.key, name: "Nâu", hex: c.hex, hue: c.hue } : c
    ),
  }
  const parsed = parseDraft(renamed)
  expect(parsed).toMatchObject({
    ok: false,
    fieldErrors: { colours: "colour_duplicate" },
  })
  expect(renamed.variants).toHaveLength(2)
  expect(renamed.variants.map((v) => v.price)).toEqual(["5000000", "6000000"])
})

test("removing a colour demotes its main photo when a general main photo already exists", () => {
  const d0 = toDraft({
    ...baseProduct,
    colours: [{ name: "Nâu", hex: "#6b4a2f", hue: "nau" }],
    sizes: [{ name: "1m6", width: 160, depth: 80, height: 75 }],
    variants: [
      {
        colour: "Nâu",
        size: "1m6",
        price: 5_000_000,
        stock: { state: "in-stock" },
      },
    ],
    photos: [
      {
        photoId: "a".repeat(32),
        colour: null,
        role: "main",
        alt: "Ảnh chung",
        focusX: 50,
        focusY: 50,
        box: null,
      },
      {
        photoId: "b".repeat(32),
        colour: "Nâu",
        role: "main",
        alt: "Ảnh nâu",
        focusX: 50,
        focusY: 50,
        box: null,
      },
    ],
  })
  const c0 = d0.colours[0]
  if (!c0) throw new Error("expected colour")
  const after = removeColourFromDraft(d0, c0.key)
  expect(after.photos.map((p) => [p.colourKey, p.role])).toEqual([
    [null, "main"],
    [null, "extra"],
  ])
})

test("parseDraft reports Vietnamese error codes for empty numeric inputs and invalid fields", () => {
  const d0 = toDraft(baseProduct)
  const invalid = {
    ...d0,
    name: "",
    slug: "INVALID",
    tileScale: "",
    sizes: d0.sizes.map((s, i) => (i === 0 ? { ...s, width: "" } : s)),
    variants: d0.variants.map((v, i) =>
      i === 1 ? { ...v, minDays: "20", maxDays: "10" } : { ...v, price: "500" }
    ),
  }
  const parsed = parseDraft(invalid)
  expect(parsed).toMatchObject({
    ok: false,
    fieldErrors: {
      name: "required",
      slug: "slug_invalid",
      tileScale: "tile_scale_invalid",
      sizes: "dimension_invalid",
      variants: "price_invalid",
    },
  })
  expect(isDraftUniform(d0)).toBe(false)
})

test("a text that is too long or holds a control character is not called empty", () => {
  const d0 = toDraft(baseProduct)
  const errorsOf = (text: string) => {
    const parsed = parseDraft({ ...d0, name: text, material: text })
    return parsed.ok ? {} : parsed.fieldErrors
  }
  expect(errorsOf("a".repeat(201))).toEqual({
    name: "too_long",
    material: "too_long",
  })
  expect(errorsOf("a\u0007b")).toEqual({ name: "invalid", material: "invalid" })
  expect(errorsOf(" ")).toEqual({ name: "required", material: "required" })
})

test("apiFieldErrors maps server error codes to field keys", () => {
  expect(apiFieldErrors(new ApiError(409, { code: "slug_taken" }))).toEqual({
    slug: "slug_taken",
  })
  expect(
    apiFieldErrors(new ApiError(422, { code: "no_cutout_main_photo" }))
  ).toEqual({ photos: "no_cutout_main_photo" })
  expect(apiFieldErrors(new ApiError(422, { code: "no_main_photo" }))).toEqual({
    photos: "no_main_photo",
  })
  expect(apiFieldErrors(new ApiError(422, { code: "no_variant" }))).toEqual({
    variants: "no_variant",
  })
  expect(apiFieldErrors(new ApiError(409, { code: "stale" }))).toEqual({})
})

test("readProductsSearch preserves numeric q and normalizeListSearch converts it to string", () => {
  const parsed = readProductsSearch({
    q: 190_210,
    category: 12,
    status: "bad",
    page: "nope",
  })
  expect(parsed).toEqual({
    q: 190_210,
    category: "12",
    status: "all",
    page: 1,
  })
  expect(normalizeListSearch(parsed)).toEqual({
    q: "190210",
    category: "12",
    status: "all",
    page: 1,
  })
})
