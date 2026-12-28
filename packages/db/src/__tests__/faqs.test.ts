import { beforeAll, expect, test } from "vite-plus/test"

import type { Db } from "../client.server.ts"
import {
  faqSchema,
  promotionSchema,
  roomSchema,
  showroomSchema,
} from "../content.ts"
import {
  createFaq,
  listFaqs,
  moveFaq,
  restoreFaq,
  saveFaq,
  setFaqHidden,
} from "../faqs.server.ts"
import { listRevisions } from "../history.server.ts"
import { faq, revision } from "../schema.server.ts"
import { createTestDb } from "./test-db.ts"

let db: Db
let admin: Db
beforeAll(async () => {
  ;({ db, admin } = await createTestDb())
})

const first = { question: "Có giao không?", answer: "Có." }
const second = { question: "Giao mấy ngày?", answer: "Trong {ngay} ngày." }
const read = async (id: number) =>
  (await listFaqs(db)).find((row) => row.id === id)

test("a question goes through every step of its life", async () => {
  const id = await createFaq(db, first, null)
  expect(await saveFaq(db, { id, version: 1 }, second, null)).toBe(2)
  expect(await setFaqHidden(db, { id, version: 2, isHidden: true }, null)).toBe(
    3
  )
  expect(await restoreFaq(db, { id, version: 3, from: 1 }, null)).toBe(4)
  expect(await read(id)).toMatchObject({ ...first, isHidden: true, version: 4 })
  expect(await restoreFaq(db, { id, version: 4, from: 2 }, null)).toBe(5)
  expect(
    await setFaqHidden(db, { id, version: 5, isHidden: false }, null)
  ).toBe(6)
  expect(await read(id)).toMatchObject({
    ...second,
    isHidden: false,
    version: 6,
  })
  const actions = (await listRevisions(db, "faq", id)).map(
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
  const id = await createFaq(db, first, null)
  await saveFaq(db, { id, version: 1 }, second, null)
  const before = await read(id)
  const old = { id, version: 1 }
  expect(await saveFaq(db, old, first, null)).toBe("stale")
  expect(await setFaqHidden(db, { ...old, isHidden: true }, null)).toBe("stale")
  expect(await restoreFaq(db, { ...old, from: 1 }, null)).toBe("stale")
  expect(await read(id)).toEqual(before)
})

test("hiding what is hidden already writes nothing", async () => {
  const id = await createFaq(db, first, null)
  await setFaqHidden(db, { id, version: 1, isHidden: true }, null)
  expect(await setFaqHidden(db, { id, version: 2, isHidden: true }, null)).toBe(
    "unchanged"
  )
  expect(await read(id)).toMatchObject({ isHidden: true, version: 2 })
  expect(await listRevisions(db, "faq", id)).toHaveLength(2)
})

test("a revision that no longer fits is not restored", async () => {
  const id = await createFaq(db, first, null)
  await saveFaq(db, { id, version: 1 }, second, null)
  await admin.update(revision).set({ data: { question: "Cũ" } })
  expect(await restoreFaq(db, { id, version: 2, from: 1 }, null)).toBe(
    "unreadable"
  )
  expect(await restoreFaq(db, { id, version: 2, from: 9 }, null)).toBe(
    "unreadable"
  )
  expect(await read(id)).toMatchObject({ ...second, version: 2 })
})

test("a new question comes last, and moves one place at a time", async () => {
  await admin.delete(faq)
  const [a, b, c] = [
    await createFaq(db, { ...first, question: "a" }, null),
    await createFaq(db, { ...first, question: "b" }, null),
    await createFaq(db, { ...first, question: "c" }, null),
  ]
  const order = async () =>
    (await listFaqs(db)).map(({ question }) => question).join("")
  expect(await order()).toBe("abc")
  await moveFaq(db, c, "up")
  expect(await order()).toBe("acb")
  await moveFaq(db, a, "down")
  expect(await order()).toBe("cab")
  await moveFaq(db, c, "up")
  await moveFaq(db, b, "down")
  expect(await order()).toBe("cab")

  await admin.update(faq).set({ position: 0 })
  expect(await order()).toBe("abc")
  await moveFaq(db, b, "up")
  expect(await order()).toBe("bac")
  expect(await read(b)).toMatchObject({ version: 1 })
})

test("two people who move at once never lose a question or a place", async () => {
  await admin.delete(faq)
  const ids = await Array.fromAsync(["a", "b", "c", "d"], (question) =>
    createFaq(db, { ...first, question }, null)
  )
  const round = async (left: number): Promise<void> => {
    const [, middle = 0, last = 0] = (await listFaqs(db)).map(({ id }) => id)
    await Promise.all([moveFaq(db, middle, "up"), moveFaq(db, last, "up")])
    const rows = await db.select({ position: faq.position }).from(faq)
    expect(new Set(rows.map(({ position }) => position)).size).toBe(ids.length)
    if (left > 0) await round(left - 1)
  }
  await round(20)
})

test.each([
  ["Cọc {coc}, giao {xa} ngày.", []],
  ["Cọc {cọc}.", [{ params: { code: "unknown-mark" } }]],
  ["Cọc {}.", [{ params: { code: "unknown-mark" } }]],
  ["Trả {coc trước.", [{ params: { code: "unknown-mark" } }]],
  ["Trả coc} trước.", [{ params: { code: "unknown-mark" } }]],
])("the answer %s", (answer, issues) => {
  const result = faqSchema.safeParse({ question: "?", answer })
  expect(result.error?.issues ?? []).toMatchObject(issues)
})

test("content schemas refuse control characters, keeping newlines and tabs in answers", async () => {
  expect(
    faqSchema.safeParse({ question: "Hỏi\nnhanh", answer: "Có." }).success
  ).toBe(false)
  expect(
    faqSchema.safeParse({ question: "Hỏi\tnhanh", answer: "Có." }).success
  ).toBe(false)
  expect(
    faqSchema.safeParse({ question: "Hỏi?", answer: "Dòng 1\tCột 2\n\nDòng 2" })
      .success
  ).toBe(true)
  const savedId = await createFaq(
    db,
    { question: "Dán từ Word?", answer: "Mục 1\tGiá trị\nMục 2" },
    null
  )
  expect(await read(savedId)).toMatchObject({
    answer: "Mục 1\tGiá trị\nMục 2",
  })
  expect(
    faqSchema.safeParse({ question: "Hỏi?", answer: "Dòng 1\u0001Dòng 2" })
      .success
  ).toBe(false)
  expect(
    showroomSchema.safeParse({ name: "\u0001Showroom", address: "Hà Nội" })
      .success
  ).toBe(false)
  expect(
    roomSchema.safeParse({
      slug: "phong-khach",
      name: "Phòng\tKhách",
      photoId: "a".repeat(32),
      alt: "Phòng khách",
      focusX: 50,
      focusY: 50,
      products: [],
    }).success
  ).toBe(false)
  expect(
    promotionSchema.safeParse({
      name: "Giảm\u0007giá",
      percent: 10,
      startsOn: "2026-01-01",
      endsOn: "2026-01-10",
      productIds: [],
    }).success
  ).toBe(false)
})
