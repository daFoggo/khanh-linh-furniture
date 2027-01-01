import { setResponseHeader } from "@tanstack/react-start/server"
import { orUnavailable } from "@workspace/auth/unavailable"
import { ApiError } from "@workspace/core/errors/api-error"
import { db } from "@workspace/db/instance"
import { readPhotoMeta } from "@workspace/db/photo-meta"
import { productSchema } from "@workspace/db/product"
import type { AdminProductFilter } from "@workspace/db/product"
import {
  createProduct,
  listAdminProducts,
  listCategories,
  publishProduct,
  readAdminProduct,
  restoreProduct,
  saveProduct,
  setProductHidden,
  updateProductPrices,
} from "@workspace/db/products"
import { listRevisions, readRevision } from "@workspace/db/revisions"
import type { User } from "@workspace/db/user"

import { tellSearchEngines } from "@/lib/index-now.server"
import type {
  ProductCreate,
  ProductHidden,
  ProductPricesChange,
  ProductPublish,
  ProductRestore,
  ProductUpdate,
  ProductVersion,
} from "./schemas"

const unreadable = () => new ApiError(422, { code: "unreadable" })
const notFoundError = () => new ApiError(404, { code: "not_found" })

function throwRefusal(result: string): never {
  if (result === "stale") throw new ApiError(409, { code: "stale" })
  if (result === "slug-taken") {
    throw new ApiError(409, {
      code: "slug_taken",
      fields: ["slug"],
    })
  }
  if (result === "no-main-photo") {
    throw new ApiError(422, {
      code: "no_main_photo",
      fields: ["photos"],
    })
  }
  if (result === "no-cutout-main-photo") {
    throw new ApiError(422, {
      code: "no_cutout_main_photo",
      fields: ["photos"],
    })
  }
  if (result === "no-variant") {
    throw new ApiError(422, {
      code: "no_variant",
      fields: ["variants"],
    })
  }
  if (result === "not-found") throw notFoundError()
  throw unreadable()
}

export function readProducts(filter: AdminProductFilter) {
  setResponseHeader("Cache-Control", "private, no-store")
  return orUnavailable(() => listAdminProducts(db, filter))
}

export function readCategories() {
  setResponseHeader("Cache-Control", "private, no-store")
  return orUnavailable(() => listCategories(db))
}

export async function readProductForEdit(id: number) {
  setResponseHeader("Cache-Control", "private, no-store")
  const found = await orUnavailable(() => readAdminProduct(db, id))
  if (!found) throw notFoundError()
  return found
}

export function readProductHistory(id: number) {
  setResponseHeader("Cache-Control", "private, no-store")
  return orUnavailable(() => listRevisions(db, "product", id))
}

export async function readOldProduct({ id, version }: ProductVersion) {
  setResponseHeader("Cache-Control", "private, no-store")
  const data = await orUnavailable(() =>
    readRevision(db, "product", id, version)
  )
  const old = productSchema.safeParse(data)
  if (!old.success) throw unreadable()
  const photoMeta = await orUnavailable(() =>
    readPhotoMeta(
      db,
      old.data.photos.map(({ photoId }) => photoId)
    )
  )
  return { product: old.data, photoMeta }
}

export async function addProduct(
  user: User,
  { product, publish }: ProductCreate
): Promise<{ id: number }> {
  const result = await orUnavailable(() =>
    createProduct(db, product, { userId: user.id, publish })
  )
  if (typeof result === "string") throwRefusal(result)
  tellSearchEngines("product", result)
  return { id: result }
}

export async function changeProduct(
  user: User,
  { id, version, product, publish }: ProductUpdate
): Promise<{ version: number }> {
  const result = await orUnavailable(() =>
    saveProduct(
      db,
      id,
      version,
      product,
      user.id,
      publish ? { publish } : undefined
    )
  )
  if (typeof result === "string") throwRefusal(result)
  tellSearchEngines("product", id)
  return { version: result }
}

export async function publishDraftProduct(
  user: User,
  { id, version }: ProductPublish
): Promise<{ version: number }> {
  const result = await orUnavailable(() =>
    publishProduct(db, id, version, user.id)
  )
  if (result === "unchanged") return { version }
  if (typeof result === "string") throwRefusal(result)
  tellSearchEngines("product", id)
  return { version: result }
}

export async function hideProduct(
  user: User,
  { id, version, isHidden }: ProductHidden
): Promise<void> {
  const result = await orUnavailable(() =>
    setProductHidden(db, { id, version, isHidden }, user.id)
  )
  if (result === "unchanged") return
  if (typeof result === "string") throwRefusal(result)
  tellSearchEngines("product", id, { isLeaving: isHidden })
}

export async function changeProductPrices(
  user: User,
  { id, version, update }: ProductPricesChange
): Promise<{ version: number }> {
  const result = await orUnavailable(() =>
    updateProductPrices(db, { id, version, update }, user.id)
  )
  if (typeof result === "string") throwRefusal(result)
  tellSearchEngines("product", id)
  return { version: result }
}

export async function bringProductBack(
  user: User,
  { id, version, from }: ProductRestore
): Promise<{ version: number }> {
  const result = await orUnavailable(() =>
    restoreProduct(db, id, version, from, user.id)
  )
  if (typeof result === "string") throwRefusal(result)
  tellSearchEngines("product", id)
  return { version: result }
}
