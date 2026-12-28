import {
  and,
  DrizzleQueryError,
  eq,
  getTableColumns,
  notInArray,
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
import { type Product, productSchema } from "./product.ts"
import {
  colour,
  product,
  productPhoto,
  size,
  variant,
} from "./schema.server.ts"

const temporaryName = () => sql`chr(1) || gen_random_uuid()`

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

export const createProduct = (
  db: Db | Tx,
  values: Product,
  { userId, publish }: { userId: number | null; publish: boolean }
) =>
  createWithHistory(db, "product", userId, async (tx) => {
    if (publish && !hasMainPhoto(values)) return { refused: "no-main-photo" }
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

async function writeProduct(db: Db | Tx, save: Save, values: Product) {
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
        if (saved?.publishedAt && !hasMainPhoto(values))
          return { refused: "no-main-photo" }
        await tx
          .update(product)
          .set({
            ...columnsOf(values),
            slug: saved?.publishedAt ? saved.slug : values.slug,
          })
          .where(eq(product.id, id))
        await saveParts(tx, id, values)
        return readSaved(tx, id)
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
  userId: number | null
) => writeProduct(db, { id, version, userId, action: "saved" }, values)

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
