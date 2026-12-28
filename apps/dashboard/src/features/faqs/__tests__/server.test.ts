import type { Db } from "@workspace/db/client"
import { createTestDb } from "@workspace/db/testing"
import { createUser } from "@workspace/db/users"
import type { User } from "@workspace/db/user"
import { beforeAll, expect, test, vi } from "vite-plus/test"

import {
  addFaq,
  bringFaqBack,
  changeFaq,
  hideFaq,
  readFaqHistory,
  readFaqs,
  readOldFaq,
} from "../server"

const shared = vi.hoisted<{ db?: Db }>(() => ({}))
vi.mock("@workspace/db/instance", () => ({
  get db() {
    return shared.db
  },
}))
vi.mock("@tanstack/react-start/server", () => ({
  setResponseHeader: () => undefined,
}))

const lan: User = { id: 0, name: "Lan", email: "lan@test.vn", role: "staff" }
let admin: Db

beforeAll(async () => {
  const created = await createTestDb()
  shared.db = created.db
  admin = created.admin
  const id = await createUser(created.db, {
    name: "Lan",
    email: "lan@test.vn",
    role: "staff",
    password: "mat khau dai",
  })
  if (id === "email-taken") throw new Error("Lan is there already")
  lan.id = id
})

async function add(question: string) {
  await addFaq(lan, { question, answer: "Ba ngày." })
  const found = (await readFaqs()).find((faq) => faq.question === question)
  if (!found) throw new Error(`"${question}" was not added`)
  return found
}

test("whoever saves, hides or restores is in the history", async () => {
  const { id, question } = await add("Giao bao lâu?")
  await changeFaq(lan, { id, version: 1, question, answer: "Hai ngày." })
  await hideFaq(lan, { id, version: 2, isHidden: true })
  await bringFaqBack(lan, { id, version: 3, from: 1 })
  expect(
    (await readFaqHistory(id)).map(({ action, by }) => [action, by])
  ).toEqual([
    ["restored", "Lan"],
    ["hidden", "Lan"],
    ["saved", "Lan"],
    ["created", "Lan"],
  ])
  expect(await readOldFaq({ id, version: 2 })).toEqual({
    question,
    answer: "Hai ngày.",
  })
})

test("a write on an old version is refused as stale", async () => {
  const { id, question } = await add("Đổi được không?")
  const change = { id, version: 1, question, answer: "Được." }
  await changeFaq(lan, change)
  const stale = { status: 409, code: "stale" }
  await expect(changeFaq(lan, change)).rejects.toMatchObject(stale)
  await expect(
    hideFaq(lan, { id, version: 1, isHidden: true })
  ).rejects.toMatchObject(stale)
  await expect(
    bringFaqBack(lan, { id, version: 1, from: 1 })
  ).rejects.toMatchObject(stale)
})

test("a version of another shape is neither shown nor restored", async () => {
  const { id } = await add("Có lắp không?")
  await admin.$client.query(
    "update revision set data = '{}' where entity = 'faq' and entity_id = $1",
    [id]
  )
  const unreadable = { status: 422, code: "unreadable" }
  await expect(readOldFaq({ id, version: 1 })).rejects.toMatchObject(unreadable)
  await expect(
    bringFaqBack(lan, { id, version: 1, from: 1 })
  ).rejects.toMatchObject(unreadable)
})
