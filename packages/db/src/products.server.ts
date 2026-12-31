import {
  and,
  desc,
  DrizzleQueryError,
  eq,
  getTableColumns,
  inArray,
  isNotNull,
  isNull,
  max,
  min,
  notInArray,
  or,
  sql,
} from "drizzle-orm"
import { DatabaseError } from "pg"

import type { Db, Tx } from "./client.server.ts"
import {
  createWithHistory,
  readRevision,
  type Save,
  saveWithHistory,
} from "./history.server.ts"
import {
  type AdminCategory,
  type AdminProductDetail,
  type AdminProductFilter,
  type AdminProductList,
  type AdminProductRow,
  adminProductPageSize,
  type PhotoMeta,
  type Product,
  productSchema,
  type UpdateProductPrices,
} from "./product.ts"
import {
  category,
  colour,
  photo,
  product,
  productPhoto,
  promotion,
  promotionProduct,
  size,
  variant,
} from "./schema.server.ts"
import { productCode } from "./shop.ts"

const temporaryName = () => sql`chr(1) || gen_random_uuid()`
const MAX_INT32 = 2_147_483_647

const foldSearch = (text: string) =>
  text
    .toLowerCase()
    .replaceAll("đ", "d")
    .normalize("NFD")
    .replaceAll(/\p{Mark}/gu, "")

const escapeLike = (text: string) => text.replaceAll(/[\\%_]/g, "\\$&")

const parseCodeId = (q: string): number | null => {
  const match = /^(?:kl-?)?(\d+)$/i.exec(q.trim())
  if (!match) return null
  const num = Number(match[1])
  if (!Number.isSafeInteger(num) || num < 1 || num > MAX_INT32) return null
  return num
}

export function readProduct(db: Db | Tx, id: number) {
  return "$client" in db
    ? db.transaction((tx) => readParts(tx, id), {
        isolationLevel: "repeatable read",
        accessMode: "read only",
      })
    : readParts(db, id)
}

async function readParts(db: Tx, id: number) {
  const [row] = await db.select().from(product).where(eq(product.id, id))
  if (!row) return undefined
  const colours = await db
    .select()
    .from(colour)
    .where(eq(colour.productId, id))
    .orderBy(colour.position)
  const sizes = await db
    .select()
    .from(size)
    .where(eq(size.productId, id))
    .orderBy(size.position)
  const variants = await db
    .select({ variant, colour: colour.name, size: size.name })
    .from(variant)
    .innerJoin(size, eq(size.id, variant.sizeId))
    .leftJoin(colour, eq(colour.id, variant.colourId))
    .where(eq(variant.productId, id))
    .orderBy(size.position, colour.position)
  const photos = await db
    .select({ ...getTableColumns(productPhoto), colour: colour.name })
    .from(productPhoto)
    .leftJoin(colour, eq(colour.id, productPhoto.colourId))
    .where(eq(productPhoto.productId, id))
    .orderBy(productPhoto.position)
  return {
    version: row.version,
    publishedAt: row.publishedAt,
    hiddenAt: row.hiddenAt,
    product: productSchema.parse({
      ...row,
      colours,
      sizes,
      variants: variants.map((v) => ({
        colour: v.colour,
        size: v.size,
        price: v.variant.price,
        stock: {
          state: v.variant.stock,
          minDays: v.variant.leadDaysMin,
          maxDays: v.variant.leadDaysMax,
        },
      })),
      photos,
    }),
  }
}

export const listCategories = (db: Db): Promise<AdminCategory[]> =>
  db
    .select({
      id: category.id,
      slug: category.slug,
      name: category.name,
    })
    .from(category)
    .orderBy(category.position, category.id)

export async function readAdminProduct(
  db: Db | Tx,
  id: number
): Promise<AdminProductDetail | undefined> {
  const run = async (tx: Tx): Promise<AdminProductDetail | undefined> => {
    const saved = await readParts(tx, id)
    if (!saved) return undefined
    const photoIds = [...new Set(saved.product.photos.map((p) => p.photoId))]
    const metaRows =
      photoIds.length > 0
        ? await tx
            .select({
              id: photo.id,
              width: photo.width,
              height: photo.height,
              transparent: photo.transparent,
            })
            .from(photo)
            .where(inArray(photo.id, photoIds))
        : []
    const photoMeta: Record<string, PhotoMeta> = {}
    for (const row of metaRows) {
      photoMeta[row.id] = {
        width: row.width,
        height: row.height,
        transparent: row.transparent,
      }
    }
    const variants = await tx
      .select({
        id: variant.id,
        colour: colour.name,
        size: size.name,
        price: variant.price,
        stock: variant.stock,
        leadDaysMin: variant.leadDaysMin,
        leadDaysMax: variant.leadDaysMax,
      })
      .from(variant)
      .innerJoin(size, eq(size.id, variant.sizeId))
      .leftJoin(colour, eq(colour.id, variant.colourId))
      .where(eq(variant.productId, id))
      .orderBy(size.position, colour.position)
    const [activeSale] = await tx
      .select({ id: promotion.id })
      .from(promotionProduct)
      .innerJoin(promotion, eq(promotion.id, promotionProduct.promotionId))
      .where(
        and(
          eq(promotionProduct.productId, id),
          isNull(promotion.hiddenAt),
          sql`(now() at time zone 'Asia/Ho_Chi_Minh')::date between ${promotion.startsOn} and ${promotion.endsOn}`
        )
      )
      .limit(1)
    return {
      id,
      code: productCode(id),
      version: saved.version,
      publishedAt: saved.publishedAt,
      hiddenAt: saved.hiddenAt,
      product: saved.product,
      photoMeta,
      variantRows: variants.map((v) => ({
        id: v.id,
        colour: v.colour,
        size: v.size,
        price: v.price,
        stock:
          v.stock === "made-to-order" &&
          v.leadDaysMin !== null &&
          v.leadDaysMax !== null
            ? {
                state: "made-to-order",
                minDays: v.leadDaysMin,
                maxDays: v.leadDaysMax,
              }
            : { state: v.stock === "sold-out" ? "sold-out" : "in-stock" },
      })),
      hasActiveSale: activeSale !== undefined,
    }
  }
  return "$client" in db
    ? db.transaction(run, {
        isolationLevel: "repeatable read",
        accessMode: "read only",
      })
    : run(db)
}

export async function listAdminProducts(
  db: Db,
  filter: AdminProductFilter
): Promise<AdminProductList> {
  if (filter.q.includes("\0") || filter.category.includes("\0")) {
    return {
      total: 0,
      page: filter.page,
      pageSize: adminProductPageSize,
      items: [],
    }
  }
  const conditions = []
  if (filter.category) {
    conditions.push(eq(category.slug, filter.category))
  }
  if (filter.status === "hidden") {
    conditions.push(isNotNull(product.hiddenAt))
  } else if (filter.status === "published") {
    conditions.push(isNull(product.hiddenAt), isNotNull(product.publishedAt))
  } else if (filter.status === "draft") {
    conditions.push(isNull(product.hiddenAt), isNull(product.publishedAt))
  }
  const trimmedQ = filter.q.trim()
  if (trimmedQ) {
    const pattern = `%${escapeLike(foldSearch(trimmedQ))}%`
    const textMatch = or(
      sql`translate(lower(unaccent(${product.name})), 'đ', 'd') like ${pattern} escape '\\'`,
      sql`translate(lower(unaccent(${product.material})), 'đ', 'd') like ${pattern} escape '\\'`
    )
    const codeId = parseCodeId(trimmedQ)
    conditions.push(
      codeId === null ? textMatch : or(textMatch, eq(product.id, codeId))
    )
  }
  const where = conditions.length > 0 ? and(...conditions) : undefined

  const [counted] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(product)
    .innerJoin(category, eq(category.id, product.categoryId))
    .where(where)
  const total = counted?.count ?? 0
  const offset = (filter.page - 1) * adminProductPageSize

  const rows = await db
    .select({
      id: product.id,
      slug: product.slug,
      name: product.name,
      material: product.material,
      publishedAt: product.publishedAt,
      hiddenAt: product.hiddenAt,
      version: product.version,
      categoryId: category.id,
      categorySlug: category.slug,
      categoryName: category.name,
    })
    .from(product)
    .innerJoin(category, eq(category.id, product.categoryId))
    .where(where)
    .orderBy(desc(product.id))
    .limit(adminProductPageSize)
    .offset(offset)

  const ids = rows.map((row) => row.id)
  if (ids.length === 0) {
    return {
      total,
      page: filter.page,
      pageSize: adminProductPageSize,
      items: [],
    }
  }

  const [priceRows, mainPhotos, saleRows] = await Promise.all([
    db
      .select({
        productId: variant.productId,
        minPrice: min(variant.price),
        maxPrice: max(variant.price),
        variantCount: sql<number>`count(*)::int`,
      })
      .from(variant)
      .where(inArray(variant.productId, ids))
      .groupBy(variant.productId),
    db
      .select({
        productId: productPhoto.productId,
        id: photo.id,
        width: photo.width,
        height: photo.height,
        transparent: photo.transparent,
        role: productPhoto.role,
        position: productPhoto.position,
      })
      .from(productPhoto)
      .innerJoin(photo, eq(photo.id, productPhoto.photoId))
      .where(inArray(productPhoto.productId, ids))
      .orderBy(
        sql`case when ${productPhoto.role} = 'main' then 0 else 1 end`,
        productPhoto.position
      ),
    db
      .select({ productId: promotionProduct.productId })
      .from(promotionProduct)
      .innerJoin(promotion, eq(promotion.id, promotionProduct.promotionId))
      .where(
        and(
          inArray(promotionProduct.productId, ids),
          isNull(promotion.hiddenAt),
          sql`(now() at time zone 'Asia/Ho_Chi_Minh')::date between ${promotion.startsOn} and ${promotion.endsOn}`
        )
      )
      .groupBy(promotionProduct.productId),
  ])

  const priceByProduct = new Map(priceRows.map((r) => [r.productId, r]))
  const photoByProduct = new Map<number, PhotoMeta & { id: string }>()
  for (const row of mainPhotos) {
    if (!photoByProduct.has(row.productId)) {
      photoByProduct.set(row.productId, {
        id: row.id,
        width: row.width,
        height: row.height,
        transparent: row.transparent,
      })
    }
  }
  const activeSaleIds = new Set(saleRows.map((r) => r.productId))

  const items: AdminProductRow[] = rows.map((row) => {
    const prices = priceByProduct.get(row.id)
    return {
      id: row.id,
      code: productCode(row.id),
      slug: row.slug,
      name: row.name,
      material: row.material,
      category: {
        id: row.categoryId,
        slug: row.categorySlug,
        name: row.categoryName,
      },
      publishedAt: row.publishedAt,
      hiddenAt: row.hiddenAt,
      version: row.version,
      minPrice: prices?.minPrice ?? null,
      maxPrice: prices?.maxPrice ?? null,
      variantCount: prices?.variantCount ?? 0,
      hasActiveSale: activeSaleIds.has(row.id),
      mainPhoto: photoByProduct.get(row.id) ?? null,
    }
  })

  return {
    total,
    page: filter.page,
    pageSize: adminProductPageSize,
    items,
  }
}

function splitSaved<T extends { id: number | undefined; name: string }>(
  saved: { id: number; name: string }[],
  options: T[]
) {
  const free = new Map(saved.map(({ id, name }) => [id, name]))
  const ids = options.map(({ id }) =>
    id !== undefined && free.delete(id) ? id : undefined
  )
  const kept: (Omit<T, "id"> & { id: number })[] = []
  const added: Omit<T, "id">[] = []
  for (const [index, { id: _, ...option }] of options.entries()) {
    const sameName = [...free].find(([, name]) => name === option.name)?.[0]
    const id = ids[index] ?? sameName
    if (id === undefined) added.push(option)
    else {
      free.delete(id)
      kept.push({ ...option, id })
    }
  }
  return { kept, added }
}

async function saveColours(
  tx: Tx,
  productId: number,
  colours: Product["colours"]
) {
  const ofProduct = eq(colour.productId, productId)
  const saved = await tx.select().from(colour).where(ofProduct)
  await tx.update(colour).set({ name: temporaryName() }).where(ofProduct)
  const { kept, added } = splitSaved(
    saved,
    colours.map(({ id, name, hex, hue }, position) => ({
      id,
      productId,
      name,
      hex,
      hue,
      position,
    }))
  )
  const keptRows =
    kept.length > 0
      ? await tx
          .insert(colour)
          .overridingSystemValue()
          .values(kept)
          .onConflictDoUpdate({
            target: colour.id,
            set: {
              name: sql`excluded.name`,
              hex: sql`excluded.hex`,
              hue: sql`excluded.hue`,
              position: sql`excluded.position`,
            },
          })
          .returning({ id: colour.id, name: colour.name })
      : []
  const addedRows =
    added.length > 0
      ? await tx
          .insert(colour)
          .values(added)
          .returning({ id: colour.id, name: colour.name })
      : []
  return new Map([...keptRows, ...addedRows].map((row) => [row.name, row.id]))
}

async function saveSizes(tx: Tx, productId: number, sizes: Product["sizes"]) {
  const ofProduct = eq(size.productId, productId)
  const saved = await tx.select().from(size).where(ofProduct)
  await tx.update(size).set({ name: temporaryName() }).where(ofProduct)
  const { kept, added } = splitSaved(
    saved,
    sizes.map(({ id, name, width, depth, height }, position) => ({
      id,
      productId,
      name,
      width,
      depth,
      height,
      position,
    }))
  )
  const keptRows =
    kept.length > 0
      ? await tx
          .insert(size)
          .overridingSystemValue()
          .values(kept)
          .onConflictDoUpdate({
            target: size.id,
            set: {
              name: sql`excluded.name`,
              width: sql`excluded.width`,
              depth: sql`excluded.depth`,
              height: sql`excluded.height`,
              position: sql`excluded.position`,
            },
          })
          .returning({ id: size.id, name: size.name })
      : []
  const addedRows =
    added.length > 0
      ? await tx
          .insert(size)
          .values(added)
          .returning({ id: size.id, name: size.name })
      : []
  return new Map([...keptRows, ...addedRows].map((row) => [row.name, row.id]))
}

const idOf = (ids: Map<string, number>, name: string) => {
  const id = ids.get(name)
  if (id === undefined) throw new Error(`unknown option ${name}`)
  return id
}

async function saveParts(
  tx: Tx,
  productId: number,
  { colours, sizes, variants, photos }: Product
) {
  const colourIds = await saveColours(tx, productId, colours)
  const sizeIds = await saveSizes(tx, productId, sizes)
  const rows = await tx
    .insert(variant)
    .values(
      variants.map(({ colour: name, size: sizeName, price, stock }) => {
        const days = stock.state === "made-to-order" ? stock : undefined
        return {
          productId,
          colourId: name === null ? null : idOf(colourIds, name),
          sizeId: idOf(sizeIds, sizeName),
          price,
          stock: stock.state,
          leadDaysMin: days?.minDays ?? null,
          leadDaysMax: days?.maxDays ?? null,
        }
      })
    )
    .onConflictDoUpdate({
      target: [variant.productId, variant.sizeId, variant.colourId],
      set: {
        price: sql`excluded.price`,
        stock: sql`excluded.stock`,
        leadDaysMin: sql`excluded.lead_days_min`,
        leadDaysMax: sql`excluded.lead_days_max`,
      },
    })
    .returning({ id: variant.id })
  await tx.delete(variant).where(
    and(
      eq(variant.productId, productId),
      notInArray(
        variant.id,
        rows.map(({ id }) => id)
      )
    )
  )
  await tx.delete(productPhoto).where(eq(productPhoto.productId, productId))
  if (photos.length > 0)
    await tx.insert(productPhoto).values(
      photos.map(
        (
          { colour: name, photoId, role, alt, focusX, focusY, box },
          position
        ) => ({
          photoId,
          role,
          alt,
          focusX,
          focusY,
          box,
          productId,
          colourId: name === null ? null : idOf(colourIds, name),
          position,
        })
      )
    )
  const keptColourIds = [...colourIds.values()]
  await tx
    .delete(colour)
    .where(
      keptColourIds.length > 0
        ? and(
            eq(colour.productId, productId),
            notInArray(colour.id, keptColourIds)
          )
        : eq(colour.productId, productId)
    )
  const keptSizeIds = [...sizeIds.values()]
  await tx
    .delete(size)
    .where(
      keptSizeIds.length > 0
        ? and(eq(size.productId, productId), notInArray(size.id, keptSizeIds))
        : eq(size.productId, productId)
    )
}

async function readSaved(tx: Tx, id: number) {
  const saved = await readProduct(tx, id)
  if (!saved) throw new Error(`product ${id} is missing after a save`)
  return { id, data: saved.product }
}

const columnsOf = ({
  colours: _colours,
  sizes: _sizes,
  variants: _variants,
  photos: _photos,
  ...columns
}: Product) => columns

const hasMainPhoto = ({ photos }: Product) =>
  photos.some(({ role }) => role === "main")

async function hasTransparentMainPhoto(tx: Tx, { photos }: Product) {
  const mainIds = photos
    .filter(({ role }) => role === "main")
    .map(({ photoId }) => photoId)
  if (mainIds.length === 0) return false
  const [found] = await tx
    .select({ id: photo.id })
    .from(photo)
    .where(and(inArray(photo.id, mainIds), eq(photo.transparent, true)))
    .limit(1)
  return found !== undefined
}

async function checkPublishPhotos(
  tx: Tx,
  values: Product,
  allowOpaqueMain = false
) {
  if (!hasMainPhoto(values)) return "no-main-photo" as const
  if (!allowOpaqueMain && !(await hasTransparentMainPhoto(tx, values))) {
    return "no-cutout-main-photo" as const
  }
  return undefined
}

export const createProduct = (
  db: Db | Tx,
  values: Product,
  {
    userId,
    publish,
    allowOpaqueMain = false,
  }: { userId: number | null; publish: boolean; allowOpaqueMain?: boolean }
) =>
  createWithHistory(db, "product", userId, async (tx) => {
    if (publish) {
      const refusal = await checkPublishPhotos(tx, values, allowOpaqueMain)
      if (refusal) return { refused: refusal }
    }
    const [row] = await tx
      .insert(product)
      .values({
        ...columnsOf(values),
        position: sql`(select coalesce(max(position), 0) + 1 from product)`,
        publishedAt: publish ? sql`now()` : null,
      })
      .onConflictDoNothing({ target: product.slug })
      .returning({ id: product.id })
    if (!row) return { refused: "slug-taken" }
    await saveParts(tx, row.id, values)
    return readSaved(tx, row.id)
  })

const isSlugTaken = (error: unknown) =>
  error instanceof DrizzleQueryError &&
  error.cause instanceof DatabaseError &&
  error.cause.constraint === "product_slug_unique"

async function writeProduct(
  db: Db | Tx,
  save: Save,
  values: Product,
  { publish = false }: { publish?: boolean } = {}
) {
  const { id } = save
  try {
    return await saveWithHistory(
      db,
      { entity: "product", ...save },
      async (tx) => {
        const [saved] = await tx
          .select({ slug: product.slug, publishedAt: product.publishedAt })
          .from(product)
          .where(eq(product.id, id))
        const isPublishing = publish && !saved?.publishedAt
        if (isPublishing) {
          const refusal = await checkPublishPhotos(tx, values, false)
          if (refusal) return { refused: refusal }
        } else if (saved?.publishedAt && !hasMainPhoto(values)) {
          return { refused: "no-main-photo" }
        }
        await tx
          .update(product)
          .set({
            ...columnsOf(values),
            slug: saved?.publishedAt ? saved.slug : values.slug,
            ...(isPublishing ? { publishedAt: sql`now()` } : {}),
          })
          .where(eq(product.id, id))
        await saveParts(tx, id, values)
        const savedData = await readSaved(tx, id)
        return isPublishing
          ? { ...savedData, action: "published" as const }
          : savedData
      }
    )
  } catch (error) {
    if (isSlugTaken(error)) return "slug-taken"
    throw error
  }
}

export const saveProduct = (
  db: Db | Tx,
  id: number,
  version: number,
  values: Product,
  userId: number | null,
  options?: { publish?: boolean }
) =>
  writeProduct(
    db,
    {
      id,
      version,
      userId,
      action: "saved",
    },
    values,
    options
  )

export const publishProduct = (
  db: Db,
  id: number,
  version: number,
  userId: number | null
) =>
  saveWithHistory<
    "unchanged" | "no-main-photo" | "no-cutout-main-photo" | "no-variant"
  >(
    db,
    { entity: "product", id, version, userId, action: "published" },
    async (tx) => {
      const [row] = await tx
        .select({ publishedAt: product.publishedAt })
        .from(product)
        .where(eq(product.id, id))
      if (!row || row.publishedAt !== null) return { refused: "unchanged" }
      const [hasVariant] = await tx
        .select({ id: variant.id })
        .from(variant)
        .where(eq(variant.productId, id))
        .limit(1)
      if (!hasVariant) return { refused: "no-variant" }
      const mains = await tx
        .select({ transparent: photo.transparent })
        .from(productPhoto)
        .innerJoin(photo, eq(photo.id, productPhoto.photoId))
        .where(
          and(eq(productPhoto.productId, id), eq(productPhoto.role, "main"))
        )
      if (mains.length === 0) return { refused: "no-main-photo" }
      if (!mains.some((m) => m.transparent)) {
        return { refused: "no-cutout-main-photo" }
      }
      await tx
        .update(product)
        .set({ publishedAt: sql`now()` })
        .where(eq(product.id, id))
      return readSaved(tx, id)
    }
  )

export const setProductHidden = (
  db: Db,
  { id, version, isHidden }: { id: number; version: number; isHidden: boolean },
  userId: number | null
) =>
  saveWithHistory<"unchanged">(
    db,
    {
      entity: "product",
      id,
      version,
      userId,
      action: isHidden ? "hidden" : "shown",
    },
    async (tx) => {
      const [updated] = await tx
        .update(product)
        .set({ hiddenAt: isHidden ? sql`now()` : null })
        .where(
          and(
            eq(product.id, id),
            isHidden ? isNull(product.hiddenAt) : isNotNull(product.hiddenAt)
          )
        )
        .returning({ id: product.id })
      if (!updated) return { refused: "unchanged" }
      return readSaved(tx, id)
    }
  )

export const updateProductPrices = (
  db: Db,
  {
    id,
    version,
    update,
  }: { id: number; version: number; update: UpdateProductPrices },
  userId: number | null
) =>
  saveWithHistory<"not-found">(
    db,
    { entity: "product", id, version, userId, action: "saved" },
    async (tx) => {
      if (update.mode === "all") {
        const rows = await tx
          .update(variant)
          .set({ price: update.price })
          .where(eq(variant.productId, id))
          .returning({ id: variant.id })
        if (rows.length === 0) return { refused: "not-found" }
        return readSaved(tx, id)
      }
      const targetIds = [...new Set(update.variants.map((v) => v.id))]
      const owned = await tx
        .select({ id: variant.id })
        .from(variant)
        .where(and(eq(variant.productId, id), inArray(variant.id, targetIds)))
      if (owned.length !== targetIds.length) return { refused: "not-found" }
      await Array.fromAsync(update.variants, (v) => {
        const days = v.stock.state === "made-to-order" ? v.stock : undefined
        return tx
          .update(variant)
          .set({
            price: v.price,
            stock: v.stock.state,
            leadDaysMin: days?.minDays ?? null,
            leadDaysMax: days?.maxDays ?? null,
          })
          .where(and(eq(variant.id, v.id), eq(variant.productId, id)))
      })
      return readSaved(tx, id)
    }
  )

export async function restoreProduct(
  db: Db | Tx,
  id: number,
  version: number,
  from: number,
  userId: number | null
) {
  const old = productSchema.safeParse(
    await readRevision(db, "product", id, from)
  )
  const [current] = await db
    .select({ slug: product.slug })
    .from(product)
    .where(eq(product.id, id))
  if (!old.success || !current) return "unreadable"
  return writeProduct(
    db,
    { id, version, userId, action: "restored" },
    { ...old.data, slug: current.slug }
  )
}
