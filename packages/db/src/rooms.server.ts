import { and, DrizzleQueryError, eq, isNotNull, isNull, sql } from "drizzle-orm"
import { DatabaseError } from "pg"

import type { Db, Tx } from "./client.server.ts"
import { type Room, roomSchema } from "./content.ts"
import {
  createWithHistory,
  readRevision,
  type Save,
  saveWithHistory,
} from "./history.server.ts"
import { photo, room, roomProduct } from "./schema.server.ts"

type Target = Pick<Save, "id" | "version">
type RoomRefusal = "slug-taken" | "missing-photo" | "missing-product"

const constraintRefusal = (error: unknown): RoomRefusal | undefined => {
  if (
    !(error instanceof DrizzleQueryError) ||
    !(error.cause instanceof DatabaseError)
  ) {
    return undefined
  }
  switch (error.cause.constraint) {
    case "room_slug_unique":
      return "slug-taken"
    case "room_photo_id_photo_id_fk":
      return "missing-photo"
    case "room_product_product_id_product_id_fk":
      return "missing-product"
    case undefined:
      return undefined
    default:
      return undefined
  }
}

const dedupProducts = (products: Room["products"]) => {
  const seen = new Set<number>()
  return products.filter((item) => {
    if (seen.has(item.productId)) return false
    seen.add(item.productId)
    return true
  })
}

const replaceProducts = async (
  tx: Tx,
  roomId: number,
  products: Room["products"]
) => {
  await tx.delete(roomProduct).where(eq(roomProduct.roomId, roomId))
  if (products.length > 0) {
    await tx.insert(roomProduct).values(
      products.map((item, position) => ({
        roomId,
        productId: item.productId,
        inPhoto: item.inPhoto,
        position,
      }))
    )
  }
}

export async function readRoomPhoto(db: Db, photoId: string) {
  const [row] = await db
    .select({
      width: photo.width,
      height: photo.height,
      transparent: photo.transparent,
    })
    .from(photo)
    .where(eq(photo.id, photoId))
  return row ?? null
}

export async function listRoomsAdmin(db: Db) {
  const [rows, items] = await Promise.all([
    db
      .select({
        id: room.id,
        slug: room.slug,
        name: room.name,
        photoId: room.photoId,
        alt: room.alt,
        focusX: room.focusX,
        focusY: room.focusY,
        isHidden: sql<boolean>`${room.hiddenAt} is not null`,
        version: room.version,
        photo: {
          width: photo.width,
          height: photo.height,
          transparent: photo.transparent,
        },
      })
      .from(room)
      .innerJoin(photo, eq(photo.id, room.photoId))
      .orderBy(room.position, room.id),
    db
      .select({
        roomId: roomProduct.roomId,
        productId: roomProduct.productId,
        inPhoto: roomProduct.inPhoto,
      })
      .from(roomProduct)
      .orderBy(roomProduct.roomId, roomProduct.position),
  ])
  const byRoom = new Map<number, { productId: number; inPhoto: boolean }[]>()
  for (const item of items) {
    const entry = { productId: item.productId, inPhoto: item.inPhoto }
    const list = byRoom.get(item.roomId)
    if (list) list.push(entry)
    else byRoom.set(item.roomId, [entry])
  }
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    photoId: row.photoId,
    alt: row.alt,
    focusX: row.focusX,
    focusY: row.focusY,
    isHidden: row.isHidden,
    version: row.version,
    photo: row.photo,
    products: byRoom.get(row.id) ?? [],
  }))
}

export async function createRoom(
  db: Db | Tx,
  values: Room,
  userId: number | null
) {
  const data = { ...values, products: dedupProducts(values.products) }
  try {
    return await createWithHistory(db, "room", userId, async (tx) => {
      const { products, ...columns } = data
      const [row] = await tx
        .insert(room)
        .values({
          ...columns,
          position: sql`(select coalesce(max(position), -1) + 1 from room)`,
        })
        .returning({ id: room.id })
      if (!row) throw new Error("the room was not added")
      if (products.length > 0) {
        await tx.insert(roomProduct).values(
          products.map((item, position) => ({
            roomId: row.id,
            productId: item.productId,
            inPhoto: item.inPhoto,
            position,
          }))
        )
      }
      return { id: row.id, data }
    })
  } catch (error) {
    const refused = constraintRefusal(error)
    if (refused) return refused
    throw error
  }
}

async function write(db: Db, save: Save, values: Room) {
  const data = { ...values, products: dedupProducts(values.products) }
  try {
    return await saveWithHistory(
      db,
      { entity: "room", ...save },
      async (tx) => {
        const { products, ...columns } = data
        await tx.update(room).set(columns).where(eq(room.id, save.id))
        await replaceProducts(tx, save.id, products)
        return { data }
      }
    )
  } catch (error) {
    const refused = constraintRefusal(error)
    if (refused) return refused
    throw error
  }
}

export const saveRoom = (
  db: Db,
  target: Target,
  values: Room,
  userId: number | null
) => write(db, { ...target, userId, action: "saved" }, values)

export const setRoomHidden = (
  db: Db,
  { id, version, isHidden }: Target & { isHidden: boolean },
  userId: number | null
) =>
  saveWithHistory<"unchanged">(
    db,
    {
      entity: "room",
      id,
      version,
      userId,
      action: isHidden ? "hidden" : "shown",
    },
    async (tx) => {
      const [row] = await tx
        .update(room)
        .set({ hiddenAt: isHidden ? sql`now()` : null })
        .where(
          and(
            eq(room.id, id),
            isHidden ? isNull(room.hiddenAt) : isNotNull(room.hiddenAt)
          )
        )
        .returning({
          slug: room.slug,
          name: room.name,
          photoId: room.photoId,
          alt: room.alt,
          focusX: room.focusX,
          focusY: room.focusY,
        })
      if (!row) return { refused: "unchanged" }
      const products = await tx
        .select({
          productId: roomProduct.productId,
          inPhoto: roomProduct.inPhoto,
        })
        .from(roomProduct)
        .where(eq(roomProduct.roomId, id))
        .orderBy(roomProduct.position)
      return { data: { ...row, products } }
    }
  )

export async function restoreRoom(
  db: Db,
  { id, version, from }: Target & { from: number },
  userId: number | null
) {
  const saved = roomSchema.safeParse(await readRevision(db, "room", id, from))
  if (!saved.success) return "unreadable" as const
  const [address] = await db
    .select({ slug: room.slug })
    .from(room)
    .where(eq(room.id, id))
  return write(
    db,
    { id, version, userId, action: "restored" },
    { ...saved.data, ...address }
  )
}

export const moveRoom = (db: Db, id: number, direction: "up" | "down") =>
  db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('room order'))`)
    const rows = await tx
      .select({ id: room.id })
      .from(room)
      .orderBy(room.position, room.id)
    const ids = rows.map((row) => row.id)
    const from = ids.indexOf(id)
    const to = direction === "up" ? from - 1 : from + 1
    const other = ids[to]
    if (from === -1 || other === undefined) return
    ids[from] = other
    ids[to] = id
    await tx.execute(
      sql`update room set position = place.at - 1 from unnest(${sql.param(ids)}::int[]) with ordinality as place(id, at) where room.id = place.id and room.position <> place.at - 1`
    )
  })
