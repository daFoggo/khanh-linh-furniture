import { eq } from "drizzle-orm"
import { beforeAll, expect, test } from "vite-plus/test"

import type { Db } from "../client.server.ts"
import { listRevisions, readRevision } from "../history.server.ts"
import { createProduct } from "../products.server.ts"
import {
  createRoom,
  listRoomsAdmin,
  moveRoom,
  restoreRoom,
  saveRoom,
  setRoomHidden,
} from "../rooms.server.ts"
import { revision, room, roomProduct } from "../schema.server.ts"
import {
  listRooms as listPublicRooms,
  readRoom as readPublicRoom,
} from "../shop.server.ts"
import { prepareSample, sampleProduct } from "./sample.ts"
import { createTestDb } from "./test-db.ts"

let db: Db
let admin: Db
let categoryId: number
const photoId = "a".repeat(32)
const productIds: number[] = []

beforeAll(async () => {
  ;({ db, admin } = await createTestDb())
  categoryId = await prepareSample(admin)
  for (let i = 1; i <= 3; i += 1) {
    // oxlint-disable-next-line no-await-in-loop -- deterministic product IDs
    const id = await createProduct(
      db,
      {
        ...sampleProduct(categoryId),
        slug: `room-item-${i}`,
        name: `Món phòng ${i}`,
      },
      { userId: null, publish: true }
    )
    if (typeof id === "string") throw new Error(id)
    productIds.push(id)
  }
})

const read = async (id: number) =>
  (await listRoomsAdmin(db)).find((row) => row.id === id)

test("a room keeps product order, inPhoto flags, photo size, history, and reflects on storefront", async () => {
  const first = {
    slug: "phong-khach",
    name: "Phòng khách",
    photoId,
    alt: "Ảnh phòng khách",
    focusX: 35,
    focusY: 65,
    products: [
      { productId: productIds[0] ?? 1, inPhoto: true },
      { productId: productIds[1] ?? 1, inPhoto: false },
      { productId: productIds[0] ?? 1, inPhoto: false },
    ],
  }
  const second = {
    ...first,
    slug: "phong-khach-moi",
    name: "Phòng khách mới",
    alt: "Ảnh mới",
    focusX: 50,
    focusY: 50,
    products: [{ productId: productIds[2] ?? 1, inPhoto: true }],
  }

  const id = await createRoom(db, first, null)
  expect(typeof id).toBe("number")
  if (typeof id !== "number") return

  expect(await read(id)).toMatchObject({
    slug: "phong-khach",
    name: "Phòng khách",
    photo: { width: 100, height: 100, transparent: true },
    products: [
      { productId: productIds[0] ?? 1, inPhoto: true },
      { productId: productIds[1] ?? 1, inPhoto: false },
    ],
    isHidden: false,
    version: 1,
  })
  expect(await readRevision(db, "room", id, 1)).toMatchObject({
    products: [
      { productId: productIds[0] ?? 1, inPhoto: true },
      { productId: productIds[1] ?? 1, inPhoto: false },
    ],
  })

  expect(await saveRoom(db, { id, version: 1 }, second, null)).toBe(2)
  expect((await listPublicRooms(db)).map((r) => r.slug)).toContain(
    "phong-khach-moi"
  )
  expect(await readPublicRoom(db, "phong-khach", new Date())).toBeUndefined()
  expect(await readPublicRoom(db, "phong-khach-moi", new Date())).toBeDefined()

  expect(
    await setRoomHidden(db, { id, version: 2, isHidden: true }, null)
  ).toBe(3)
  expect(
    await readPublicRoom(db, "phong-khach-moi", new Date())
  ).toBeUndefined()
  expect((await listPublicRooms(db)).map((r) => r.slug)).not.toContain(
    "phong-khach-moi"
  )
  expect(
    await setRoomHidden(db, { id, version: 3, isHidden: true }, null)
  ).toBe("unchanged")

  expect(await restoreRoom(db, { id, version: 3, from: 1 }, null)).toBe(4)
  expect(await read(id)).toMatchObject({
    slug: "phong-khach",
    alt: "Ảnh phòng khách",
    focusX: 35,
    focusY: 65,
    isHidden: true,
    version: 4,
  })
  expect(await restoreRoom(db, { id, version: 4, from: 2 }, null)).toBe(5)
  expect(
    await setRoomHidden(db, { id, version: 5, isHidden: false }, null)
  ).toBe(6)
  expect((await listRevisions(db, "room", id)).map((r) => r.action)).toEqual([
    "shown",
    "restored",
    "restored",
    "hidden",
    "saved",
    "created",
  ])
})

test("room refuses duplicate slug, missing photo, missing product, stale version, and unreadable revision", async () => {
  const base = {
    slug: "phong-ngu",
    name: "Phòng ngủ",
    photoId,
    alt: "Phòng ngủ",
    focusX: 50,
    focusY: 50,
    products: [],
  }
  const id = await createRoom(db, base, null)
  if (typeof id !== "number") throw new Error(id)

  expect(await createRoom(db, base, null)).toBe("slug-taken")
  expect(
    await createRoom(
      db,
      { ...base, slug: "phong-a", photoId: "b".repeat(32) },
      null
    )
  ).toBe("missing-photo")
  expect(
    await createRoom(
      db,
      {
        ...base,
        slug: "phong-b",
        products: [{ productId: 999_999, inPhoto: true }],
      },
      null
    )
  ).toBe("missing-product")

  const otherId = await createRoom(
    db,
    { ...base, slug: "phong-lam-viec" },
    null
  )
  if (typeof otherId !== "number") throw new Error(otherId)
  expect(await saveRoom(db, { id: otherId, version: 1 }, base, null)).toBe(
    "slug-taken"
  )
  expect(
    await saveRoom(
      db,
      { id: otherId, version: 1 },
      { ...base, slug: "phong-lam-viec", photoId: "c".repeat(32) },
      null
    )
  ).toBe("missing-photo")
  expect(
    await saveRoom(
      db,
      { id: otherId, version: 1 },
      {
        ...base,
        slug: "phong-lam-viec",
        products: [{ productId: 999_999, inPhoto: true }],
      },
      null
    )
  ).toBe("missing-product")

  expect(await saveRoom(db, { id, version: 99 }, base, null)).toBe("stale")

  await admin
    .update(revision)
    .set({ data: { ...base, slug: "phong-lam-viec" } })
    .where(eq(revision.entityId, id))
  expect(await restoreRoom(db, { id, version: 1, from: 1 }, null)).toBe(
    "slug-taken"
  )
  await admin
    .update(revision)
    .set({ data: { ...base, photoId: "d".repeat(32) } })
    .where(eq(revision.entityId, id))
  expect(await restoreRoom(db, { id, version: 1, from: 1 }, null)).toBe(
    "missing-photo"
  )
  await admin
    .update(revision)
    .set({
      data: { ...base, products: [{ productId: 999_999, inPhoto: true }] },
    })
    .where(eq(revision.entityId, id))
  expect(await restoreRoom(db, { id, version: 1, from: 1 }, null)).toBe(
    "missing-product"
  )

  await admin
    .update(revision)
    .set({ data: { slug: "bad" } })
    .where(eq(revision.entityId, id))
  expect(await restoreRoom(db, { id, version: 1, from: 1 }, null)).toBe(
    "unreadable"
  )
})

test("rooms reorder safely under concurrency", async () => {
  await admin.delete(roomProduct)
  await admin.delete(room)
  const ids = await Array.fromAsync(["r1", "r2", "r3", "r4"], (slug) =>
    createRoom(
      db,
      {
        slug,
        name: slug,
        photoId,
        alt: slug,
        focusX: 50,
        focusY: 50,
        products: [],
      },
      null
    )
  )
  const numericIds = ids.filter((id): id is number => typeof id === "number")
  expect(numericIds).toHaveLength(4)
  const [a = 0, b = 0, c = 0] = numericIds
  await moveRoom(db, c, "up")
  expect((await listRoomsAdmin(db)).map((r) => r.slug)).toEqual([
    "r1",
    "r3",
    "r2",
    "r4",
  ])
  await moveRoom(db, a, "down")
  expect((await listRoomsAdmin(db)).map((r) => r.slug)).toEqual([
    "r3",
    "r1",
    "r2",
    "r4",
  ])
  expect((await read(b))?.version).toBe(1)

  const round = async (left: number): Promise<void> => {
    const [, middle = 0, last = 0] = (await listRoomsAdmin(db)).map(
      ({ id }) => id
    )
    await Promise.all([moveRoom(db, middle, "up"), moveRoom(db, last, "up")])
    const rows = await db.select({ position: room.position }).from(room)
    expect(new Set(rows.map(({ position }) => position)).size).toBe(4)
    if (left > 0) await round(left - 1)
  }
  await round(15)
})
