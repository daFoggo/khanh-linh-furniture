import { beforeAll, expect, test } from "vite-plus/test"

import type { Db } from "../client.server.ts"
import { listRevisions } from "../history.server.ts"
import { revision, showroom } from "../schema.server.ts"
import {
  createShowroom,
  listShowrooms,
  moveShowroom,
  restoreShowroom,
  saveShowroom,
  setShowroomHidden,
} from "../showrooms.server.ts"
import { createTestDb } from "./test-db.ts"

let db: Db
let admin: Db
beforeAll(async () => {
  ;({ db, admin } = await createTestDb())
})

const first = { name: "Showroom Quận 1", address: "12 Nguyễn Huệ, TP.HCM" }
const second = { name: "Showroom Thủ Đức", address: "88 Võ Văn Ngân, TP.HCM" }
const read = async (id: number) =>
  (await listShowrooms(db)).find((row) => row.id === id)

test("a showroom goes through every step of its life", async () => {
  const id = await createShowroom(db, first, null)
  expect(await saveShowroom(db, { id, version: 1 }, second, null)).toBe(2)
  expect(
    await setShowroomHidden(db, { id, version: 2, isHidden: true }, null)
  ).toBe(3)
  expect(await restoreShowroom(db, { id, version: 3, from: 1 }, null)).toBe(4)
  expect(await read(id)).toMatchObject({ ...first, isHidden: true, version: 4 })
  expect(await restoreShowroom(db, { id, version: 4, from: 2 }, null)).toBe(5)
  expect(
    await setShowroomHidden(db, { id, version: 5, isHidden: false }, null)
  ).toBe(6)
  expect(await read(id)).toMatchObject({
    ...second,
    isHidden: false,
    version: 6,
  })
  const actions = (await listRevisions(db, "showroom", id)).map(
    ({ action }) => action
  )
  expect(actions).toEqual([
    "shown",
    "restored",
    "restored",
    "hidden",
    "saved",
    "created",
  ])
})

test("whoever has an old version changes nothing", async () => {
  const id = await createShowroom(db, first, null)
  await saveShowroom(db, { id, version: 1 }, second, null)
  const before = await read(id)
  const old = { id, version: 1 }
  expect(await saveShowroom(db, old, first, null)).toBe("stale")
  expect(await setShowroomHidden(db, { ...old, isHidden: true }, null)).toBe(
    "stale"
  )
  expect(await restoreShowroom(db, { ...old, from: 1 }, null)).toBe("stale")
  expect(await read(id)).toEqual(before)
})

test("hiding what is hidden already writes nothing", async () => {
  const id = await createShowroom(db, first, null)
  await setShowroomHidden(db, { id, version: 1, isHidden: true }, null)
  expect(
    await setShowroomHidden(db, { id, version: 2, isHidden: true }, null)
  ).toBe("unchanged")
  expect(await read(id)).toMatchObject({ isHidden: true, version: 2 })
  expect(await listRevisions(db, "showroom", id)).toHaveLength(2)
})

test("a revision that no longer fits is not restored", async () => {
  const id = await createShowroom(db, first, null)
  await saveShowroom(db, { id, version: 1 }, second, null)
  await admin.update(revision).set({ data: { name: "Cũ" } })
  expect(await restoreShowroom(db, { id, version: 2, from: 1 }, null)).toBe(
    "unreadable"
  )
  expect(await restoreShowroom(db, { id, version: 2, from: 9 }, null)).toBe(
    "unreadable"
  )
  expect(await read(id)).toMatchObject({ ...second, version: 2 })
})

test("a new showroom comes last and moves cleanly under concurrency", async () => {
  await admin.delete(showroom)
  const [a, b, c, d] = [
    await createShowroom(db, { name: "a", address: "Addr a" }, null),
    await createShowroom(db, { name: "b", address: "Addr b" }, null),
    await createShowroom(db, { name: "c", address: "Addr c" }, null),
    await createShowroom(db, { name: "d", address: "Addr d" }, null),
  ]
  const order = async () =>
    (await listShowrooms(db)).map(({ name }) => name).join("")
  expect(await order()).toBe("abcd")
  await moveShowroom(db, c, "up")
  expect(await order()).toBe("acbd")
  await moveShowroom(db, a, "down")
  expect(await order()).toBe("cabd")
  await moveShowroom(db, c, "up")
  await moveShowroom(db, d, "down")
  expect(await order()).toBe("cabd")

  await admin.update(showroom).set({ position: 0 })
  await moveShowroom(db, b, "up")
  expect(await read(b)).toMatchObject({ version: 1 })

  const round = async (left: number): Promise<void> => {
    const [, middle = 0, last = 0] = (await listShowrooms(db)).map(
      ({ id }) => id
    )
    await Promise.all([
      moveShowroom(db, middle, "up"),
      moveShowroom(db, last, "up"),
    ])
    const rows = await db.select({ position: showroom.position }).from(showroom)
    expect(new Set(rows.map(({ position }) => position)).size).toBe(4)
    if (left > 0) await round(left - 1)
  }
  await round(15)
})
