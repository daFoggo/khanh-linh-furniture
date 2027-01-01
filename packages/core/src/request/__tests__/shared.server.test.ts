import {
  createServerEntry,
  getCookies,
  getRequest,
} from "@tanstack/react-start/server"
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test"

import { shared } from "../shared.server"

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

const insideRequest = async <T>(run: () => Promise<T>) => {
  const results: Promise<T>[] = []
  const entry = createServerEntry({
    fetch: async () => {
      results.push(run())
      await Promise.allSettled(results)
      return new Response()
    },
  })
  await entry.fetch(
    new Request("http://localhost/", { headers: { cookie: "a=1" } })
  )
  const [result] = await Promise.all(results)
  return result
}

test("people who ask at once share one slow read", async () => {
  const held: ((value: number[]) => void)[] = []
  const read = vi.fn<() => Promise<number[]>>(
    () => new Promise((done) => held.push(done))
  )
  const ask = shared(read, 15)
  const answers = Array.from({ length: 50 }, () => ask())
  await vi.advanceTimersByTimeAsync(5000)
  held[0]?.([1])
  const got = await Promise.all(answers)
  expect(got).toHaveLength(50)
  expect(new Set(got).size).toBe(1)
  expect(read).toHaveBeenCalledTimes(1)
})

test("an answer is kept for the given seconds, and no longer", async () => {
  let reads = 0
  const ask = shared(async () => ++reads, 15)
  await expect(ask()).resolves.toBe(1)
  await vi.advanceTimersByTimeAsync(14_999)
  await expect(ask()).resolves.toBe(1)
  await vi.advanceTimersByTimeAsync(1)
  await expect(ask()).resolves.toBe(2)
})

test("0 seconds reads each time", async () => {
  let reads = 0
  const ask = shared(async () => ++reads, 0)
  await ask()
  await expect(ask()).resolves.toBe(2)
})

test("a read that failed is not kept: the next one tries again", async () => {
  const read = vi
    .fn<() => Promise<string>>()
    .mockRejectedValueOnce(new Error("database is down"))
    .mockResolvedValue("back")
  const ask = shared(read, 15)
  const both = await Promise.allSettled([ask(), ask()])
  expect(both.map(({ status }) => status)).toEqual(["rejected", "rejected"])
  await expect(ask()).resolves.toBe("back")
  expect(read).toHaveBeenCalledTimes(2)
})

test("nobody can change what the next visitor gets", async () => {
  const ask = shared(
    async () => ({ kinds: [{ name: "Ghế" }], since: new Date() }),
    15
  )
  const first = await ask()
  expect(() => first.kinds.push({ name: "Bàn" })).toThrow(TypeError)
  expect(() => {
    Object.assign(first.kinds[0] ?? {}, { name: "Bàn" })
  }).toThrow(TypeError)
  await expect(ask()).resolves.toMatchObject({ kinds: [{ name: "Ghế" }] })
})

test.each([
  ["getRequest", () => getRequest().url],
  ["getCookies", () => getCookies()],
])("a reader that calls %s() is refused", async (_name, reach) => {
  const reader = async () => reach()
  await expect(insideRequest(reader)).resolves.toBeDefined()
  for (const seconds of [15, 0]) {
    // oxlint-disable-next-line no-await-in-loop -- one request after the other
    await expect(insideRequest(shared(reader, seconds))).rejects.toThrow(
      "No StartEvent found"
    )
  }
})
