import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test"

import { addressKey, createAttempts } from "../attempts.server"

const minute = 60_000

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

const takeMany = (
  attempts: ReturnType<typeof createAttempts>,
  key: string,
  times: number
) => Array.from({ length: times }, () => attempts.take(key) !== undefined)

test("the sixth try waits fifteen minutes from the fifth", () => {
  const attempts = createAttempts()
  expect(takeMany(attempts, "a", 4)).toEqual([true, true, true, true])
  vi.advanceTimersByTime(14 * minute)
  expect(takeMany(attempts, "a", 2)).toEqual([true, false])
  vi.advanceTimersByTime(14 * minute)
  expect(attempts.take("a")).toBeUndefined()
  vi.advanceTimersByTime(minute)
  expect(attempts.take("a")).toBeDefined()
})

test("tries older than fifteen minutes no longer count", () => {
  const attempts = createAttempts()
  takeMany(attempts, "a", 4)
  vi.advanceTimersByTime(15 * minute)
  expect(takeMany(attempts, "a", 6)).toEqual([
    true,
    true,
    true,
    true,
    true,
    false,
  ])
})

test("each key has its own count, and a cleared one starts again", () => {
  const attempts = createAttempts()
  takeMany(attempts, "a", 5)
  expect(attempts.take("b")).toBeDefined()
  attempts.clear("a")
  expect(attempts.take("a")).toBeDefined()
})

test("a try given back does not count", () => {
  const attempts = createAttempts()
  takeMany(attempts, "a", 4)
  attempts.take("a")?.()
  expect(takeMany(attempts, "a", 2)).toEqual([true, false])
})

test("a fifth try given back leaves the other four their time", () => {
  const attempts = createAttempts()
  takeMany(attempts, "a", 4)
  vi.advanceTimersByTime(14 * minute)
  attempts.take("a")?.()
  vi.advanceTimersByTime(minute)
  expect(takeMany(attempts, "a", 5)).toEqual([true, true, true, true, true])
})

test.each<[string, (attempts: ReturnType<typeof createAttempts>) => void]>([
  ["was cleared", (attempts) => attempts.clear("a")],
  ["ran out", () => vi.advanceTimersByTime(15 * minute)],
])("a try from a count that %s takes nothing off the next", (_, end) => {
  const attempts = createAttempts()
  const giveBack = attempts.take("a")
  end(attempts)
  takeMany(attempts, "a", 5)
  giveBack?.()
  expect(attempts.take("a")).toBeUndefined()
})

test("tries that were all given back take no room", () => {
  const attempts = createAttempts()
  attempts.take("a")?.()
  expect(attempts.clear("a")).toBe(false)
})

test("createAttempts accepts a custom limit and defaults to 5", () => {
  const defaultAttempts = createAttempts()
  expect(takeMany(defaultAttempts, "a", 6)).toEqual([
    true,
    true,
    true,
    true,
    true,
    false,
  ])

  const addressAttempts = createAttempts(20)
  expect(takeMany(addressAttempts, "ip", 21)).toEqual([
    ...Array<boolean>(20).fill(true),
    false,
  ])
  vi.advanceTimersByTime(14 * minute)
  expect(addressAttempts.take("ip")).toBeUndefined()
  vi.advanceTimersByTime(minute)
  expect(addressAttempts.take("ip")).toBeDefined()
})

test("justBlocked reports once when the limit is reached and resets after expiry or giveBack", () => {
  const attempts = createAttempts(2)
  attempts.take("a")
  expect(attempts.justBlocked("a")).toBe(false)

  const second = attempts.take("a")
  expect(attempts.justBlocked("a")).toBe(true)
  expect(attempts.justBlocked("a")).toBe(false)

  second?.()
  expect(attempts.justBlocked("a")).toBe(false)
  attempts.take("a")
  expect(attempts.justBlocked("a")).toBe(true)
  expect(attempts.justBlocked("a")).toBe(false)

  vi.advanceTimersByTime(15 * minute)
  attempts.take("a")
  attempts.take("a")
  expect(attempts.justBlocked("a")).toBe(true)
  expect(attempts.justBlocked("a")).toBe(false)
})

test("addressKey keeps IPv4, unwraps IPv4-mapped IPv6, and groups IPv6 by /64", () => {
  expect(addressKey("1.2.3.4")).toBe("1.2.3.4")
  expect(addressKey(" 192.168.0.1 ")).toBe("192.168.0.1")

  for (const mapped of [
    "::ffff:1.2.3.4",
    "::FFFF:1.2.3.4",
    "0:0:0:0:0:ffff:1.2.3.4",
    "::ffff:0102:0304",
  ]) {
    expect(addressKey(mapped)).toBe("1.2.3.4")
  }

  const sameSubnet = [
    "2001:0db8:0000:0001::1",
    "2001:DB8:0:1:abcd:ef01:2345:6789",
    "2001:db8:0:1:0:0:0:2",
  ].map(addressKey)
  expect(new Set(sameSubnet).size).toBe(1)
  expect(addressKey("2001:db8:0:2::1")).not.toBe(sameSubnet[0])

  expect(addressKey("::1")).toBe(addressKey("::"))
  expect(addressKey("::ffff")).toBe(addressKey("::"))
  expect(addressKey("fe80::1%eth0")).toBe(addressKey("fe80::2"))
})
