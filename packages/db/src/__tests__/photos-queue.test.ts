import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { afterAll, beforeAll, expect, test, vi } from "vite-plus/test"

import type { Db } from "../client.server.ts"
import { createTestDb } from "./test-db.ts"

type Deferred = {
  promise: Promise<void>
  resolve: () => void
}

function deferred(): Deferred {
  let resolve: (() => void) | undefined
  const promise = new Promise<void>((done) => {
    resolve = done
  })
  return { promise, resolve: () => resolve?.() }
}

const tracker = vi.hoisted<{
  active: number
  peak: number
  started: number
  concurrency: number[]
  gates: Deferred[]
  failIndex: number
}>(() => ({
  active: 0,
  peak: 0,
  started: 0,
  concurrency: [],
  gates: [],
  failIndex: -1,
}))

const fakeSharp = vi.hoisted(() =>
  Object.assign(
    () => ({
      metadata: async () => {
        const index = tracker.started
        tracker.started += 1
        tracker.active += 1
        tracker.peak = Math.max(tracker.peak, tracker.active)
        try {
          await tracker.gates[index]?.promise
          if (index === tracker.failIndex) throw new Error("corrupt")
          return {
            width: 300,
            height: 200,
            autoOrient: { width: 300, height: 200 },
          }
        } finally {
          tracker.active -= 1
        }
      },
      stats: async () => ({ isOpaque: true }),
      autoOrient() {
        return this
      },
      resize() {
        return this
      },
      webp() {
        return this
      },
      toBuffer: async () => Buffer.from("RIFF\0\0\0\0WEBP"),
    }),
    {
      cache: () => {},
      concurrency: (threads?: number) => {
        if (threads !== undefined) tracker.concurrency.push(threads)
        return 2
      },
    }
  )
)

vi.mock("sharp", () => ({ default: fakeSharp }))

const { storePhoto } = await import("../photos.server.ts")

let db: Db
let dataDir: string

beforeAll(async () => {
  const databases = await createTestDb()
  db = databases.db
  dataDir = await mkdtemp(join(tmpdir(), "photos-queue-"))
})
afterAll(() => rm(dataDir, { recursive: true }))

const fakePng = (tag: number) =>
  Buffer.concat([
    Buffer.from("\u0089PNG\r\n\u001A\n", "latin1"),
    Buffer.from([tag, tag >> 8]),
  ])

const flush = async () => {
  for (let i = 0; i < 6; i += 1) {
    // oxlint-disable-next-line no-await-in-loop -- draining queued microtasks
    await Promise.resolve()
  }
}

test("at most one photo resizes at once while sharp keeps concurrency 2, and a broken one gives back its place", async () => {
  expect(tracker.concurrency).toEqual([2])
  tracker.active = 0
  tracker.peak = 0
  tracker.started = 0
  tracker.failIndex = 1
  tracker.gates = Array.from({ length: 6 }, () => deferred())

  const jobs = Array.from({ length: 6 }, (_, i) =>
    storePhoto(db, dataDir, fakePng(i + 1))
  )

  await vi.waitFor(() => {
    expect(tracker.started).toBe(1)
  })
  await flush()
  expect(tracker.active).toBe(1)
  expect(tracker.peak).toBe(1)

  tracker.gates[0]?.resolve()
  await vi.waitFor(() => {
    expect(tracker.started).toBe(2)
  })
  expect(tracker.peak).toBe(1)

  tracker.gates[1]?.resolve()
  await vi.waitFor(() => {
    expect(tracker.started).toBe(3)
  })
  expect(tracker.peak).toBe(1)

  for (const gate of tracker.gates) gate.resolve()
  const results = await Promise.all(jobs)

  expect(tracker.peak).toBe(1)
  expect(tracker.active).toBe(0)
  const broken = results.filter((result) => "error" in result)
  expect(broken).toEqual([{ error: "broken" }])
})
