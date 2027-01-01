import type * as Crypto from "node:crypto"

import { expect, test, vi } from "vite-plus/test"

import {
  checkPassword,
  hashPassword,
  HashQueueFull,
} from "../password.server.ts"

const hashing = vi.hoisted(() => ({ now: 0, most: 0 }))
vi.mock("node:crypto", async (importOriginal) => {
  const crypto = await importOriginal<typeof Crypto>()
  const scrypt = (
    password: Crypto.BinaryLike,
    salt: Crypto.BinaryLike,
    length: number,
    options: Crypto.ScryptOptions,
    done: (error: Error | null, key: Buffer) => void
  ) => {
    hashing.now += 1
    hashing.most = Math.max(hashing.most, hashing.now)
    crypto.scrypt(password, salt, length, options, (error, key) => {
      hashing.now -= 1
      done(error, key)
    })
  }
  return { ...crypto, scrypt }
})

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

test("no more than two passwords are hashed at the same time", async () => {
  hashing.most = 0
  const stored = await hashPassword(password)
  expect(hashing.most).toBe(1)
  const results = await Promise.all([
    ...Array.from({ length: 4 }, () => checkPassword(password, stored)),
    ...Array.from({ length: 2 }, () => hashPassword(password)),
  ])
  expect(results.slice(0, 4)).toEqual([true, true, true, true])
  expect(hashing).toEqual({ now: 0, most: 2 })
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
