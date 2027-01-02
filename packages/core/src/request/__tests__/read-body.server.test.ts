import { expect, test } from "vite-plus/test"

import { readBody } from "../read-body.server"

function streamRequest(
  body: BodyInit | null,
  options: { headers?: HeadersInit; signal?: AbortSignal } = {}
) {
  const init: RequestInit & { duplex?: "half" } = {
    method: "POST",
    body,
    ...options,
  }
  if (body instanceof ReadableStream) init.duplex = "half"
  return new Request("https://app.test/upload", init)
}

test("reads a small body and handles an empty body", async () => {
  const bytes = await readBody(
    streamRequest(new Uint8Array([1, 2, 3])),
    1024,
    5000
  )
  expect(bytes).toBeInstanceOf(Uint8Array)
  if (!(bytes instanceof Uint8Array)) throw new Error("expected Uint8Array")
  expect([...bytes]).toEqual([1, 2, 3])

  const empty = await readBody(streamRequest(null), 1024, 5000)
  expect(empty).toBeInstanceOf(Uint8Array)
  if (!(empty instanceof Uint8Array)) throw new Error("expected Uint8Array")
  expect(empty.byteLength).toBe(0)
})

test("refuses Content-Length above maxBytes without reading the stream", async () => {
  let pulled = false
  const body = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        pulled = true
        controller.enqueue(new Uint8Array([1]))
        controller.close()
      },
    },
    { highWaterMark: 0 }
  )
  const request = streamRequest(body, { headers: { "Content-Length": "2048" } })
  expect(await readBody(request, 1024, 5000)).toBe("too_large")
  expect(request.bodyUsed).toBe(false)
  expect(pulled).toBe(false)
})

test("reads a stream that is too large to its end", async () => {
  let pulled = 0
  let cancelled = false
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (pulled >= 100_000) {
        controller.close()
        return
      }
      pulled += 1000
      controller.enqueue(new Uint8Array(1000))
    },
    cancel() {
      cancelled = true
    },
  })
  expect(await readBody(streamRequest(body), 5000, 5000)).toBe("too_large")
  expect(cancelled).toBe(false)
  expect(pulled).toBe(100_000)
})

test.each<HeadersInit>([{}, { "Content-Length": "100" }])(
  "refuses a small body in many tiny pieces, because each piece costs memory (%j)",
  async (headers) => {
    let left = 100
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (left === 0) controller.close()
        else controller.enqueue(new Uint8Array(1))
        left -= 1
      },
    })
    expect(await readBody(streamRequest(body, { headers }), 5000, 5000)).toBe(
      "too_large"
    )
    expect(left).toBe(-1)
  }
)

test("reads a body of exactly the limit whose last piece is short", async () => {
  const sizes = [256, 256, 256, 255, 1]
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const size of sizes) controller.enqueue(new Uint8Array(size))
      controller.close()
    },
  })
  expect(await readBody(streamRequest(body), 1024, 5000)).toHaveLength(1024)
})

test("cancels the stream on timeout or client abort", async () => {
  let timedOutCancel = false
  const stalled = new ReadableStream<Uint8Array>({
    start() {},
    cancel() {
      timedOutCancel = true
    },
  })
  expect(await readBody(streamRequest(stalled), 1024, 30)).toBe("too_slow")
  await expect.poll(() => timedOutCancel).toBe(true)

  let abortedCancel = false
  const hung = new ReadableStream<Uint8Array>({
    start() {},
    cancel() {
      abortedCancel = true
    },
  })
  const controller = new AbortController()
  const pending = readBody(
    streamRequest(hung, { signal: controller.signal }),
    1024,
    5000
  )
  controller.abort()
  expect(await pending).toBe("aborted")
  await expect.poll(() => abortedCancel).toBe(true)
})
