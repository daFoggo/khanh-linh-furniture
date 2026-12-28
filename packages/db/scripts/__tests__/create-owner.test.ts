import { execFile } from "node:child_process"
import { join } from "node:path"
import { promisify } from "node:util"

import { expect, test } from "vite-plus/test"

import { createTestDb } from "../../src/__tests__/test-db.ts"
import { findSession, startSession } from "../../src/sessions.server.ts"
import {
  changeUser,
  checkSignIn,
  createUser,
  listUsers,
} from "../../src/users.server.ts"

const script = join(import.meta.dirname, "../create-owner.ts")

test("the command opens the shop, and opens it again for a locked owner", async () => {
  const { db } = await createTestDb()
  const run = async (email: string) => {
    const { stdout } = await promisify(execFile)("node", [script, email], {
      env: {
        ...process.env,
        DATABASE_URL: db.$client.options.connectionString,
      },
    })
    return /Mật khẩu: (\S+)/.exec(stdout)?.[1] ?? ""
  }
  const first = await run(" Chu@Test.vn ")
  expect(first.length).toBeGreaterThanOrEqual(20)
  const saved = await checkSignIn(db, "chu@test.vn", first)
  const token = saved && (await startSession(db, saved))
  if (!saved || !token) throw new Error("the first password does not work")

  await createUser(db, {
    email: "hai@test.vn",
    name: "Hai",
    role: "owner",
    password: "mat khau dai",
  })
  await changeUser(db, saved.id, { name: "Khánh", role: "staff" })
  const second = await run("chu@test.vn")
  expect(await findSession(db, token)).toBeUndefined()
  expect(await checkSignIn(db, "chu@test.vn", first)).toBeUndefined()
  expect(await checkSignIn(db, "chu@test.vn", second)).toMatchObject({
    id: saved.id,
  })

  await changeUser(db, saved.id, { isDisabled: true })
  await run("chu@test.vn")
  expect(await listUsers(db)).toContainEqual({
    id: saved.id,
    name: "Khánh",
    email: "chu@test.vn",
    role: "owner",
    isLocked: false,
  })
  await expect(run("khong-phai-email")).rejects.toMatchObject({ code: 1 })
}, 30_000)
