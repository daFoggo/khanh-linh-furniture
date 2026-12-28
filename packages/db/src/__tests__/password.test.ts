import { expect, test } from "vite-plus/test"

import {
  checkPassword,
  hashPassword,
  HashQueueFull,
} from "../password.server.ts"

const password = "Ghế gỗ sồi 1987"

test("only the right password matches, however its accents are typed", async () => {
  const stored = await hashPassword(password.normalize("NFC"))
  expect(stored).not.toContain(password.normalize("NFC"))
  expect(await checkPassword(password.normalize("NFD"), stored)).toBe(true)
  expect(await checkPassword("Ghế gỗ sồi 1988", stored)).toBe(false)
  expect(await checkPassword(password)).toBe(false)
})

test("the same password is stored differently each time", async () => {
  const [a, b] = await Promise.all([
    hashPassword(password),
    hashPassword(password),
  ])
  expect(a).not.toBe(b)
})

test("a hash made at another cost still matches", async () => {
  const stored =
    "scrypt$16384$8$1$00000000000000000000000000000000$" +
    (await import("node:crypto"))
      .scryptSync("old password", Buffer.alloc(16), 32)
      .toString("hex")
  expect(await checkPassword("old password", stored)).toBe(true)
})

test("the 23rd check at once is refused, and there is room again after", async () => {
  const results = await Promise.allSettled(
    Array.from({ length: 23 }, () => checkPassword(password))
  )
  expect(results.map(({ status }) => status)).toEqual([
    ...Array.from({ length: 22 }, () => "fulfilled"),
    "rejected",
  ])
  expect(results[22]).toMatchObject({ reason: expect.any(HashQueueFull) })
  expect(await checkPassword(password)).toBe(false)
}, 30_000)
