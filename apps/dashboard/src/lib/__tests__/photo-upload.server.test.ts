import { expect, test, vi } from "vite-plus/test"

import { createPhotoUploadHandler } from "../photo-upload.server"
import type { StorePhotoResult } from "../photo-upload.server"

const stored = {
  id: "a".repeat(32),
  width: 800,
  height: 600,
  transparent: false,
  box: null,
  createdAt: new Date("2026-12-29T00:00:00Z"),
}

function deferred<T>() {
  let resolve: ((value: T) => void) | undefined
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve: (value: T) => resolve?.(value) }
}

const okStore = vi.fn<(bytes: Uint8Array) => Promise<StorePhotoResult>>(
  async () => stored
)

function uploadRequest(
  body: BodyInit | null,
  options: { headers?: HeadersInit; signal?: AbortSignal } = {}
) {
  const init: RequestInit & { duplex?: "half" } = {
    method: "POST",
    body,
    ...options,
  }
  if (body instanceof ReadableStream) init.duplex = "half"
  return new Request("https://app.test/dashboard/api/photos", init)
}

test("stores a valid photo and answers 201 with only the public fields", async () => {
  const store = vi.fn<(bytes: Uint8Array) => Promise<StorePhotoResult>>(
    async () => stored
  )
  const receive = createPhotoUploadHandler({ store })
  const bytes = new Uint8Array([1, 2, 3, 4])

  const response = await receive(uploadRequest(bytes))

  expect(response.status).toBe(201)
  expect(response.headers.get("Cache-Control")).toBe("private, no-store")
  expect(await response.json()).toEqual({
    id: stored.id,
    width: 800,
    height: 600,
    transparent: false,
    box: null,
  })
  expect(store).toHaveBeenCalledOnce()
  expect(Array.from(store.mock.calls[0]?.[0] ?? [])).toEqual([1, 2, 3, 4])
})

test("returns computed box for transparent pre-cutout uploads", async () => {
  const cutoutStored = {
    ...stored,
    transparent: true,
    box: { x: 120, y: 80, width: 760, height: 840 },
  }
  const receive = createPhotoUploadHandler({
    store: async () => cutoutStored,
  })
  const response = await receive(uploadRequest(new Uint8Array([1, 2, 3])))
  expect(response.status).toBe(201)
  expect(await response.json()).toEqual({
    id: cutoutStored.id,
    width: 800,
    height: 600,
    transparent: true,
    box: { x: 120, y: 80, width: 760, height: 840 },
  })
})

test.each([
  ["heic", 422, "heic"],
  ["unsupported", 422, "unsupported"],
  ["too-many-pixels", 422, "too_many_pixels"],
  ["broken", 422, "broken"],
  ["too-large", 413, "too_large"],
] as const)(
  "maps store error %s to %d %s",
  async (storeError, status, code) => {
    const receive = createPhotoUploadHandler({
      store: async () => ({ error: storeError }),
    })

    const response = await receive(uploadRequest(new Uint8Array([1, 2, 3])))

    expect(response.status).toBe(status)
    expect(response.headers.get("Cache-Control")).toBe("private, no-store")
    expect(await response.json()).toEqual({ code })
  }
)

test("stops reading a 60 MB stream right after 25 MB and answers 413", async () => {
  const chunkSize = 1024 * 1024
  let pulledBytes = 0
  let cancelled = false
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (pulledBytes >= 60 * chunkSize) {
        controller.close()
        return
      }
      pulledBytes += chunkSize
      controller.enqueue(new Uint8Array(chunkSize))
    },
    cancel() {
      cancelled = true
    },
  })
  const store = vi.fn<(bytes: Uint8Array) => Promise<StorePhotoResult>>(okStore)
  const receive = createPhotoUploadHandler({ store })

  const response = await receive(uploadRequest(stream))

  expect(response.status).toBe(413)
  expect(await response.json()).toEqual({ code: "too_large" })
  expect(store).not.toHaveBeenCalled()
  expect(cancelled).toBe(true)
  expect(pulledBytes).toBeLessThanOrEqual(27 * chunkSize)
})

test("refuses a Content-Length over 25 MB without reading the stream", async () => {
  let pulled = false
  const stream = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        pulled = true
        controller.enqueue(new Uint8Array(16))
        controller.close()
      },
    },
    { highWaterMark: 0 }
  )
  const receive = createPhotoUploadHandler({ store: okStore })
  const request = uploadRequest(stream, {
    headers: { "Content-Length": String(60 * 1024 * 1024) },
  })

  const response = await receive(request)

  expect(response.status).toBe(413)
  expect(await response.json()).toEqual({ code: "too_large" })
  expect(request.bodyUsed).toBe(false)
  expect(pulled).toBe(false)
})

test("answers 408 too_slow when sending stalls past the timeout, and gives back its place", async () => {
  let cancelled = false
  const stalled = new ReadableStream<Uint8Array>({
    start() {},
    cancel() {
      cancelled = true
    },
  })
  const receive = createPhotoUploadHandler({
    store: okStore,
    timeoutMs: 30,
    maxInFlight: 1,
  })

  const slow = await receive(uploadRequest(stalled))

  expect(slow.status).toBe(408)
  expect(await slow.json()).toEqual({ code: "too_slow" })
  expect(cancelled).toBe(true)

  const after = await receive(uploadRequest(new Uint8Array([1])))
  expect(after.status).toBe(201)
})

test("refuses the seventh upload with 503 busy before reading its body, and frees places on exit", async () => {
  const gates = Array.from({ length: 6 }, () => deferred<StorePhotoResult>())
  let index = 0
  const receive = createPhotoUploadHandler({
    store: () => {
      const gate = gates[index]
      index += 1
      return gate ? gate.promise : Promise.resolve(stored)
    },
  })

  const active = Array.from({ length: 6 }, () =>
    receive(uploadRequest(new Uint8Array([1])))
  )
  await vi.waitFor(() => {
    expect(index).toBe(6)
  })

  let seventhRead = false
  const seventhBody = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        seventhRead = true
        controller.enqueue(new Uint8Array([1]))
        controller.close()
      },
    },
    { highWaterMark: 0 }
  )
  const seventhRequest = uploadRequest(seventhBody)
  const seventh = await receive(seventhRequest)
  expect(seventh.status).toBe(503)
  expect(await seventh.json()).toEqual({ code: "busy" })
  expect(seventhRequest.bodyUsed).toBe(false)
  expect(seventhRead).toBe(false)

  gates[0]?.resolve({ error: "broken" })
  expect((await active[0])?.status).toBe(422)

  const replacement = await receive(uploadRequest(new Uint8Array([2])))
  expect(replacement.status).toBe(201)

  for (const gate of gates.slice(1)) gate.resolve(stored)
  const rest = await Promise.all(active.slice(1))
  expect(rest.every((response) => response.status === 201)).toBe(true)
})

test("gives back its place when the client hangs up mid-upload", async () => {
  let cancelled = false
  const stalled = new ReadableStream<Uint8Array>({
    start() {},
    cancel() {
      cancelled = true
    },
  })
  const controller = new AbortController()
  const receive = createPhotoUploadHandler({
    store: okStore,
    maxInFlight: 1,
    timeoutMs: 60_000,
  })

  const pending = receive(uploadRequest(stalled, { signal: controller.signal }))
  controller.abort()
  await pending
  expect(cancelled).toBe(true)

  const after = await receive(uploadRequest(new Uint8Array([1])))
  expect(after.status).toBe(201)
})

test("answers 503 unavailable, logs, and gives back its place when the database fails", async () => {
  const output = vi.spyOn(console, "error").mockReturnValue()
  let shouldFail = true
  const receive = createPhotoUploadHandler({
    store: async () => {
      if (shouldFail) throw new Error("connection refused")
      return stored
    },
    maxInFlight: 1,
  })

  const response = await receive(uploadRequest(new Uint8Array([1])))

  expect(response.status).toBe(503)
  expect(await response.json()).toEqual({ code: "unavailable" })
  expect(output).toHaveBeenCalledOnce()
  output.mockRestore()

  shouldFail = false
  expect((await receive(uploadRequest(new Uint8Array([1])))).status).toBe(201)
})
