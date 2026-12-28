import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test"

import { createAttempts } from "../attempts.server"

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
