import { eq } from "drizzle-orm"
import { beforeAll, expect, test } from "vite-plus/test"

import type { Db } from "../client.server.ts"
import { createFaq, listFaqs, saveFaq } from "../faqs.server.ts"
import {
  createWithHistory,
  listRevisions,
  readRevision,
  saveWithHistory,
} from "../history.server.ts"
import { faq } from "../schema.server.ts"
import { changeUser, createUser } from "../users.server.ts"
import { createTestDb } from "./test-db.ts"

const values = { question: "Có giao không?", answer: "Có." }
let db: Db
let userId: number

beforeAll(async () => {
  ;({ db } = await createTestDb())
  const id = await createUser(db, {
    email: "lan@test.vn",
    name: "Lan",
    role: "staff",
    password: "mat khau dai",
  })
  if (typeof id === "string") throw new Error(id)
  userId = id
})

test("one of two saves at the same time wins, and only it has a revision", async () => {
  const id = await createFaq(db, values, userId)
  const round = async (version: number): Promise<void> => {
    const results = await Promise.all(
      ["a", "b"].map((answer) =>
        saveFaq(db, { id, version }, { ...values, answer }, userId)
      )
    )
    expect(new Set(results)).toEqual(new Set([version + 1, "stale"]))
    const winner = results[0] === "stale" ? "b" : "a"
    expect(await readRevision(db, "faq", id, version + 1)).toEqual({
      ...values,
      answer: winner,
    })
    if (version < 20) await round(version + 1)
  }
  await round(1)
  expect(await listRevisions(db, "faq", id)).toHaveLength(21)
})

test("a refusal in the middle of a save leaves nothing", async () => {
  const id = await createFaq(db, values, userId)
  const saved = await saveWithHistory(
    db,
    { entity: "faq", id, version: 1, userId, action: "saved" },
    async (tx) => {
      await tx.update(faq).set({ answer: "dở dang" }).where(eq(faq.id, id))
      return { refused: "no" }
    }
  )
  expect(saved).toBe("no")
  const rows = await listFaqs(db)
  expect(rows.find((row) => row.id === id)).toMatchObject({
    answer: "Có.",
    version: 1,
  })
  expect(await listRevisions(db, "faq", id)).toHaveLength(1)

  const count = rows.length
  const created = await createWithHistory(db, "faq", userId, async (tx) => {
    await tx.insert(faq).values({ ...values, position: 9 })
    return { refused: "no" }
  })
  expect(created).toBe("no")
  expect(await listFaqs(db)).toHaveLength(count)
})

test("the history says who, when and what, the newest first", async () => {
  const id = await createFaq(db, values, null)
  await saveFaq(db, { id, version: 1 }, { ...values, answer: "Mới." }, userId)
  await changeUser(db, userId, { isDisabled: true })
  const rows = await listRevisions(db, "faq", id)
  expect(rows).toEqual([
    { version: 2, action: "saved", by: "Lan", at: expect.any(Date) },
    { version: 1, action: "created", by: null, at: expect.any(Date) },
  ])
  expect(await readRevision(db, "faq", id, 1)).toEqual(values)
  expect(await readRevision(db, "faq", id, 9)).toBeUndefined()
  expect(await readRevision(db, "showroom", id, 1)).toBeUndefined()
})
