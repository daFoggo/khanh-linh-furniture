import { ApiError } from "@workspace/core/errors/api-error"
import type { Box, Product } from "@workspace/db/product"
import { productSchema } from "@workspace/db/product"
import type { Hue } from "@workspace/db/shop"

export type StockState = Product["variants"][number]["stock"]["state"]

type DraftSpec = {
  key: string
  label: string
  value: string
}

export type DraftColour = {
  key: string
  id?: number
  name: string
  hex: string
  hue: Hue | null
}

export type DraftSize = {
  key: string
  id?: number
  name: string
  width: string
  depth: string
  height: string
}

export type DraftVariant = {
  colourKey: string | null
  sizeKey: string
  price: string
  stockState: StockState
  minDays: string
  maxDays: string
}

export type DraftPhoto = {
  key: string
  photoId: string
  colourKey: string | null
  role: "main" | "extra"
  alt: string
  focusX: string
  focusY: string
  box: Box | null
}

export type ProductDraft = {
  slug: string
  name: string
  categoryId: number
  material: string
  description: string
  specs: DraftSpec[]
  customSize: boolean
  bestSeller: boolean
  wide: boolean
  hanging: boolean
  tileScale: string
  colours: DraftColour[]
  sizes: DraftSize[]
  variants: DraftVariant[]
  photos: DraftPhoto[]
}

type ProductField =
  | "name"
  | "slug"
  | "material"
  | "description"
  | "tileScale"
  | "specs"
  | "colours"
  | "sizes"
  | "variants"
  | "photos"

export type DraftErrorCode =
  | "required"
  | "invalid"
  | "too_long"
  | "slug_invalid"
  | "slug_taken"
  | "tile_scale_invalid"
  | "colour_duplicate"
  | "colour_hex_invalid"
  | "size_duplicate"
  | "dimension_invalid"
  | "price_invalid"
  | "lead_days_invalid"
  | "no_variant"
  | "no_main_photo"
  | "no_cutout_main_photo"
  | "two_main_photos"
  | "focus_invalid"

export type ProductFieldErrors = Partial<Record<ProductField, DraftErrorCode>>

let keyCounter = 0
export function nextDraftKey(prefix: string): string {
  keyCounter += 1
  return `${prefix}-${keyCounter}`
}

export const parseStrictInt = (raw: string): number => {
  const cleaned = raw.trim()
  if (!/^\d+$/.test(cleaned)) return Number.NaN
  return Number(cleaned)
}

export const parseDigitsInt = (raw: string): number => {
  const cleaned = raw.replaceAll(/\D/g, "")
  if (!cleaned) return Number.NaN
  return Number(cleaned)
}

export function toDraft(product: Product): ProductDraft {
  const colourKeyByName = new Map<string, string>()
  const colours: DraftColour[] = product.colours.map((c) => {
    const key = nextDraftKey("c")
    colourKeyByName.set(c.name, key)
    return {
      key,
      ...(c.id !== undefined ? { id: c.id } : {}),
      name: c.name,
      hex: c.hex,
      hue: c.hue,
    }
  })

  const sizeKeyByName = new Map<string, string>()
  const sizes: DraftSize[] = product.sizes.map((s) => {
    const key = nextDraftKey("s")
    sizeKeyByName.set(s.name, key)
    return {
      key,
      ...(s.id !== undefined ? { id: s.id } : {}),
      name: s.name,
      width: String(s.width),
      depth: String(s.depth),
      height: String(s.height),
    }
  })

  const variants: DraftVariant[] = product.variants.map((v) => ({
    colourKey:
      v.colour === null ? null : (colourKeyByName.get(v.colour) ?? null),
    sizeKey: sizeKeyByName.get(v.size) ?? sizes[0]?.key ?? nextDraftKey("s"),
    price: String(v.price),
    stockState: v.stock.state,
    minDays: v.stock.state === "made-to-order" ? String(v.stock.minDays) : "7",
    maxDays: v.stock.state === "made-to-order" ? String(v.stock.maxDays) : "14",
  }))

  const photos: DraftPhoto[] = product.photos.map((p) => ({
    key: nextDraftKey("p"),
    photoId: p.photoId,
    colourKey:
      p.colour === null ? null : (colourKeyByName.get(p.colour) ?? null),
    role: p.role,
    alt: p.alt,
    focusX: String(p.focusX),
    focusY: String(p.focusY),
    box: p.box,
  }))

  return {
    slug: product.slug,
    name: product.name,
    categoryId: product.categoryId,
    material: product.material,
    description: product.description,
    specs: product.specs.map((s) => ({
      key: nextDraftKey("sp"),
      label: s.label,
      value: s.value,
    })),
    customSize: product.customSize,
    bestSeller: product.bestSeller,
    wide: product.wide,
    hanging: product.hanging,
    tileScale: String(product.tileScale),
    colours,
    sizes,
    variants,
    photos,
  }
}

export function isDraftUniform(draft: ProductDraft): boolean {
  const [first] = draft.variants
  if (!first) return true
  const expectedCount =
    draft.colours.length > 0
      ? draft.colours.length * draft.sizes.length
      : draft.sizes.length
  if (draft.variants.length !== expectedCount) return false
  return draft.variants.every(
    (v) =>
      v.price === first.price &&
      v.stockState === first.stockState &&
      (v.stockState !== "made-to-order" ||
        (v.minDays === first.minDays && v.maxDays === first.maxDays))
  )
}

export function draftSignature(draft: ProductDraft): string {
  const colourIndex = new Map(draft.colours.map((c, i) => [c.key, i]))
  const sizeIndex = new Map(draft.sizes.map((s, i) => [s.key, i]))
  return JSON.stringify({
    slug: draft.slug,
    name: draft.name,
    categoryId: draft.categoryId,
    material: draft.material,
    description: draft.description,
    specs: draft.specs.map(({ label, value }) => ({ label, value })),
    customSize: draft.customSize,
    bestSeller: draft.bestSeller,
    wide: draft.wide,
    hanging: draft.hanging,
    tileScale: draft.tileScale,
    colours: draft.colours.map(({ id, name, hex, hue }) => ({
      id,
      name,
      hex,
      hue,
    })),
    sizes: draft.sizes.map(({ id, name, width, depth, height }) => ({
      id,
      name,
      width,
      depth,
      height,
    })),
    variants: draft.variants.map((v) => ({
      c: v.colourKey === null ? null : (colourIndex.get(v.colourKey) ?? -1),
      s: sizeIndex.get(v.sizeKey) ?? -1,
      price: v.price,
      stockState: v.stockState,
      minDays: v.stockState === "made-to-order" ? v.minDays : null,
      maxDays: v.stockState === "made-to-order" ? v.maxDays : null,
    })),
    photos: draft.photos.map((p) => ({
      photoId: p.photoId,
      c: p.colourKey === null ? null : (colourIndex.get(p.colourKey) ?? -1),
      role: p.role,
      alt: p.alt,
      focusX: p.focusX,
      focusY: p.focusY,
      box: p.box,
    })),
  })
}

export const variantDraftKey = (colourKey: string | null, sizeKey: string) =>
  JSON.stringify([colourKey, sizeKey])

export function syncSimpleDraftVariants(
  colours: DraftColour[],
  sizes: DraftSize[],
  price: string,
  stock: Pick<DraftVariant, "stockState" | "minDays" | "maxDays">
): DraftVariant[] {
  const firstSize = sizes[0]
  if (!firstSize) return []
  if (colours.length === 0) {
    return [{ colourKey: null, sizeKey: firstSize.key, price, ...stock }]
  }
  return colours.map((c) => ({
    colourKey: c.key,
    sizeKey: firstSize.key,
    price,
    ...stock,
  }))
}

export function addColourToDraft(
  draft: ProductDraft,
  useMatrix: boolean
): ProductDraft {
  let n = draft.colours.length + 1
  let name = `Màu ${n}`
  while (draft.colours.some((c) => c.name === name)) {
    n += 1
    name = `Màu ${n}`
  }
  const added: DraftColour = {
    key: nextDraftKey("c"),
    name,
    hex: "#8b6f4e",
    hue: "nau",
  }
  const nextColours = [...draft.colours, added]
  if (draft.colours.length === 0) {
    const nextVariants = draft.variants.map((v) => ({
      ...v,
      colourKey: added.key,
    }))
    return { ...draft, colours: nextColours, variants: nextVariants }
  }
  const fallback = draft.variants[0] ?? {
    price: "1000000",
    stockState: "in-stock" as const,
    minDays: "7",
    maxDays: "14",
  }
  const nextVariants = useMatrix
    ? [
        ...draft.variants.filter((v) => v.colourKey !== null),
        ...draft.sizes.map((s) => ({
          colourKey: added.key,
          sizeKey: s.key,
          price: fallback.price,
          stockState: fallback.stockState,
          minDays: fallback.minDays,
          maxDays: fallback.maxDays,
        })),
      ]
    : syncSimpleDraftVariants(nextColours, draft.sizes, fallback.price, {
        stockState: fallback.stockState,
        minDays: fallback.minDays,
        maxDays: fallback.maxDays,
      })
  return { ...draft, colours: nextColours, variants: nextVariants }
}

export function removeColourFromDraft(
  draft: ProductDraft,
  colourKey: string
): ProductDraft {
  const nextColours = draft.colours.filter((c) => c.key !== colourKey)
  let hasGeneralMain = draft.photos.some(
    (p) => p.colourKey === null && p.role === "main"
  )
  const nextPhotos = draft.photos.map((p): DraftPhoto => {
    if (p.colourKey !== colourKey) return p
    if (p.role === "main") {
      if (hasGeneralMain) {
        return { ...p, colourKey: null, role: "extra" }
      }
      hasGeneralMain = true
    }
    return { ...p, colourKey: null }
  })

  let nextVariants: DraftVariant[]
  if (nextColours.length === 0) {
    const fromRemoved = draft.variants.filter((v) => v.colourKey === colourKey)
    const fallback = fromRemoved[0] ??
      draft.variants[0] ?? {
        price: "1000000",
        stockState: "in-stock" as const,
        minDays: "7",
        maxDays: "14",
      }
    const bySize = new Map(fromRemoved.map((v) => [v.sizeKey, v]))
    nextVariants = draft.sizes.map((s) => {
      const kept = bySize.get(s.key)
      return {
        colourKey: null,
        sizeKey: s.key,
        price: kept?.price ?? fallback.price,
        stockState: kept?.stockState ?? fallback.stockState,
        minDays: kept?.minDays ?? fallback.minDays,
        maxDays: kept?.maxDays ?? fallback.maxDays,
      }
    })
  } else {
    nextVariants = draft.variants.filter((v) => v.colourKey !== colourKey)
    if (nextVariants.length === 0) {
      const fallback = draft.variants[0] ?? {
        price: "1000000",
        stockState: "in-stock" as const,
        minDays: "7",
        maxDays: "14",
      }
      nextVariants = syncSimpleDraftVariants(
        nextColours,
        draft.sizes,
        fallback.price,
        {
          stockState: fallback.stockState,
          minDays: fallback.minDays,
          maxDays: fallback.maxDays,
        }
      )
    }
  }

  return {
    ...draft,
    colours: nextColours,
    variants: nextVariants,
    photos: nextPhotos,
  }
}

export function addSizeToDraft(draft: ProductDraft): ProductDraft {
  let n = draft.sizes.length + 1
  let name = `Cỡ ${n}`
  while (draft.sizes.some((s) => s.name === name)) {
    n += 1
    name = `Cỡ ${n}`
  }
  const base = draft.sizes[0]
  const added: DraftSize = {
    key: nextDraftKey("s"),
    name,
    width: base?.width ?? "100",
    depth: base?.depth ?? "60",
    height: base?.height ?? "75",
  }
  const fallback = draft.variants[0] ?? {
    price: "1000000",
    stockState: "in-stock" as const,
    minDays: "7",
    maxDays: "14",
  }
  const addedVariants: DraftVariant[] =
    draft.colours.length > 0
      ? draft.colours.map((c) => ({
          colourKey: c.key,
          sizeKey: added.key,
          price: fallback.price,
          stockState: fallback.stockState,
          minDays: fallback.minDays,
          maxDays: fallback.maxDays,
        }))
      : [
          {
            colourKey: null,
            sizeKey: added.key,
            price: fallback.price,
            stockState: fallback.stockState,
            minDays: fallback.minDays,
            maxDays: fallback.maxDays,
          },
        ]
  return {
    ...draft,
    sizes: [...draft.sizes, added],
    variants: [...draft.variants, ...addedVariants],
  }
}

export function removeSizeFromDraft(
  draft: ProductDraft,
  sizeKey: string
): ProductDraft {
  if (draft.sizes.length <= 1) return draft
  const nextSizes = draft.sizes.filter((s) => s.key !== sizeKey)
  const nextVariants = draft.variants.filter((v) => v.sizeKey !== sizeKey)
  if (nextVariants.length > 0) {
    return { ...draft, sizes: nextSizes, variants: nextVariants }
  }
  const fallback = draft.variants[0] ?? {
    price: "1000000",
    stockState: "in-stock" as const,
    minDays: "7",
    maxDays: "14",
  }
  return {
    ...draft,
    sizes: nextSizes,
    variants: syncSimpleDraftVariants(
      draft.colours,
      nextSizes,
      fallback.price,
      {
        stockState: fallback.stockState,
        minDays: fallback.minDays,
        maxDays: fallback.maxDays,
      }
    ),
  }
}

function buildProductPayload(draft: ProductDraft): Product {
  const colourNameByKey = new Map(draft.colours.map((c) => [c.key, c.name]))
  const sizeNameByKey = new Map(draft.sizes.map((s) => [s.key, s.name]))
  return {
    slug: draft.slug,
    name: draft.name,
    categoryId: draft.categoryId,
    material: draft.material,
    description: draft.description,
    specs: draft.specs.map(({ label, value }) => ({ label, value })),
    customSize: draft.customSize,
    bestSeller: draft.bestSeller,
    wide: draft.wide,
    hanging: draft.hanging,
    tileScale: parseStrictInt(draft.tileScale),
    colours: draft.colours.map((c) => ({
      ...(c.id !== undefined ? { id: c.id } : {}),
      name: c.name,
      hex: c.hex,
      hue: c.hue,
    })),
    sizes: draft.sizes.map((s) => ({
      ...(s.id !== undefined ? { id: s.id } : {}),
      name: s.name,
      width: parseStrictInt(s.width),
      depth: parseStrictInt(s.depth),
      height: parseStrictInt(s.height),
    })),
    variants: draft.variants.map((v) => ({
      colour:
        v.colourKey === null ? null : (colourNameByKey.get(v.colourKey) ?? ""),
      size: sizeNameByKey.get(v.sizeKey) ?? "",
      price: parseDigitsInt(v.price),
      stock:
        v.stockState === "made-to-order"
          ? {
              state: "made-to-order",
              minDays: parseStrictInt(v.minDays),
              maxDays: parseStrictInt(v.maxDays),
            }
          : { state: v.stockState },
    })),
    photos: draft.photos.map((p) => ({
      photoId: p.photoId,
      colour:
        p.colourKey === null
          ? null
          : (colourNameByKey.get(p.colourKey) ?? null),
      role: p.role,
      alt: p.alt,
      focusX: parseStrictInt(p.focusX),
      focusY: parseStrictInt(p.focusY),
      box: p.box,
    })),
  }
}

function textError(issue: { code?: string; origin?: string }): DraftErrorCode {
  if (issue.code === "too_small") return "required"
  const isTooLong = issue.code === "too_big" && issue.origin === "string"
  return isTooLong ? "too_long" : "invalid"
}

export function parseDraft(
  draft: ProductDraft
):
  | { ok: true; data: Product }
  | { ok: false; fieldErrors: ProductFieldErrors } {
  const parsed = productSchema.safeParse(buildProductPayload(draft))
  if (parsed.success) return { ok: true, data: parsed.data }

  const fieldErrors: ProductFieldErrors = {}
  for (const issue of parsed.error.issues) {
    const [root, , nested] = issue.path
    if (root === "slug") {
      fieldErrors.slug ??= "slug_invalid"
    } else if (root === "name") {
      fieldErrors.name ??= textError(issue)
    } else if (root === "material") {
      fieldErrors.material ??= textError(issue)
    } else if (root === "description") {
      fieldErrors.description ??= "invalid"
    } else if (root === "tileScale") {
      fieldErrors.tileScale ??= "tile_scale_invalid"
    } else if (root === "specs") {
      fieldErrors.specs ??= textError(issue)
    } else if (root === "colours") {
      if (issue.code === "custom" && issue.message === "duplicate-name") {
        fieldErrors.colours ??= "colour_duplicate"
      } else if (nested === "hex") {
        fieldErrors.colours ??= "colour_hex_invalid"
      } else {
        fieldErrors.colours ??= textError(issue)
      }
    } else if (root === "sizes") {
      if (issue.code === "custom" && issue.message === "duplicate-name") {
        fieldErrors.sizes ??= "size_duplicate"
      } else if (
        nested === "width" ||
        nested === "depth" ||
        nested === "height"
      ) {
        fieldErrors.sizes ??= "dimension_invalid"
      } else {
        fieldErrors.sizes ??= textError(issue)
      }
    } else if (root === "variants") {
      if (nested === "price") {
        fieldErrors.variants ??= "price_invalid"
      } else if (nested === "stock") {
        fieldErrors.variants ??= "lead_days_invalid"
      } else if (issue.code === "too_small") {
        fieldErrors.variants ??= "no_variant"
      } else {
        fieldErrors.variants ??= "invalid"
      }
    } else if (root === "photos") {
      if (issue.code === "custom" && issue.message === "two-main-photos") {
        fieldErrors.photos ??= "two_main_photos"
      } else if (nested === "focusX" || nested === "focusY") {
        fieldErrors.photos ??= "focus_invalid"
      } else {
        fieldErrors.photos ??= textError(issue)
      }
    }
  }
  return { ok: false, fieldErrors }
}

export function apiFieldErrors(error: unknown): ProductFieldErrors {
  if (!(error instanceof ApiError)) return {}
  switch (error.code) {
    case "slug_taken":
      return { slug: "slug_taken" }
    case "no_main_photo":
      return { photos: "no_main_photo" }
    case "no_cutout_main_photo":
      return { photos: "no_cutout_main_photo" }
    case "no_variant":
      return { variants: "no_variant" }
    case undefined:
    default:
      return {}
  }
}
