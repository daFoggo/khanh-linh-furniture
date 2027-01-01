import { afterEach, expect, test, vi } from "vite-plus/test"

const renderPage = vi.hoisted(() =>
  vi.fn<(request: Request, options?: unknown) => Promise<Response>>()
)
vi.mock("@tanstack/react-start/server-entry", () => ({
  createServerEntry: (entry: unknown) => entry,
}))
vi.mock("../start-handler.server", () => ({
  renderPage,
}))

const { createEntry } = await import("../server-entry.server")

const errorPage = ({
  status,
  requestId,
}: {
  status: number
  requestId?: string
}) => new Response(`${status}:${requestId ?? ""}`, { status })

const maxBodyBytes = 2 * 1024 * 1024

const output = vi.spyOn(console, "error").mockReturnValue()
afterEach(() => {
  renderPage.mockReset()
  output.mockClear()
  vi.restoreAllMocks()
  vi.spyOn(console, "error").mockReturnValue()
})

function streamRequest(
  url: string,
  body: ReadableStream<Uint8Array> | null,
  options: {
    method?: string
    headers?: HeadersInit
    signal?: AbortSignal
  } = {}
) {
  const init: RequestInit & { duplex?: "half" } = {
    method: options.method ?? "POST",
    body,
    headers: options.headers,
    signal: options.signal,
  }
  if (body) init.duplex = "half"
  return new Request(url, init)
}

function bytesStream(bytes: Uint8Array, chunkSize = 64 * 1024) {
  let offset = 0
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (offset >= bytes.byteLength) {
        controller.close()
        return
      }
      const next = bytes.subarray(offset, offset + chunkSize)
      offset += next.byteLength
      controller.enqueue(next)
    },
  })
}

test("passes a 2 MB streamed body with the same bytes and headers", async () => {
  const payload = new Uint8Array(maxBodyBytes)
  for (let i = 0; i < payload.byteLength; i += 4099) {
    payload[i] = i & 0xff
  }
  let received: Request | undefined
  let receivedBytes: Uint8Array | undefined
  renderPage.mockImplementation(async (request) => {
    received = request
    receivedBytes = new Uint8Array(await request.arrayBuffer())
    return new Response("ok", { status: 200 })
  })

  const entry = createEntry(errorPage)
  const response = await entry.fetch(
    streamRequest("https://app.test/api/save", bytesStream(payload), {
      headers: {
        "Content-Type": "application/json",
        Cookie: "session=abc",
      },
    })
  )

  expect(response.status).toBe(200)
  expect(renderPage).toHaveBeenCalledOnce()
  expect(received?.method).toBe("POST")
  expect(received?.headers.get("Content-Type")).toBe("application/json")
  expect(received?.headers.get("Cookie")).toBe("session=abc")
  expect(receivedBytes).toEqual(payload)
  expect(output).not.toHaveBeenCalled()
})

test("rejects 2 MB + 1 byte with Content-Length without reading or calling handler", async () => {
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
  const request = streamRequest("https://app.test/api/save", body, {
    headers: { "Content-Length": String(maxBodyBytes + 1) },
  })

  const entry = createEntry(errorPage)
  const response = await entry.fetch(request)

  expect(response.status).toBe(413)
  expect(renderPage).not.toHaveBeenCalled()
  expect(request.bodyUsed).toBe(false)
  expect(pulled).toBe(false)
  expect(output).not.toHaveBeenCalled()
})

test("rejects 2 MB + 1 byte streamed without Content-Length after reading the rest, so the connection can be used again", async () => {
  let pulled = 0
  let cancelled = false
  const chunkSize = 64 * 1024
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (pulled >= 12 * 1024 * 1024) {
        controller.close()
        return
      }
      const next = Math.min(chunkSize, 12 * 1024 * 1024 - pulled)
      pulled += next
      controller.enqueue(new Uint8Array(next))
    },
    cancel() {
      cancelled = true
    },
  })

  const entry = createEntry(errorPage)
  const response = await entry.fetch(
    streamRequest("https://app.test/api/save", body)
  )

  expect(response.status).toBe(413)
  expect(renderPage).not.toHaveBeenCalled()
  expect(pulled).toBe(12 * 1024 * 1024)
  expect(cancelled).toBe(false)
  expect(output).not.toHaveBeenCalled()
})

test("answers 408 for a slow body using a 30 second timeout without logging", async () => {
  const realTimeout = AbortSignal.timeout.bind(AbortSignal)
  const timeoutSpy = vi
    .spyOn(AbortSignal, "timeout")
    .mockImplementation(() => realTimeout(30))
  let cancelled = false
  const stalled = new ReadableStream<Uint8Array>({
    start() {},
    cancel() {
      cancelled = true
    },
  })

  const entry = createEntry(errorPage)
  const response = await entry.fetch(
    streamRequest("https://app.test/api/save", stalled)
  )

  expect(timeoutSpy).toHaveBeenCalledWith(30_000)
  expect(response.status).toBe(408)
  expect(response.headers.get("Connection")).toBe("close")
  expect(renderPage).not.toHaveBeenCalled()
  await expect.poll(() => cancelled).toBe(true)
  expect(output).not.toHaveBeenCalled()
})

test("answers 499 with no error line when the visitor aborts while reading", async () => {
  let cancelled = false
  const hung = new ReadableStream<Uint8Array>({
    start() {},
    cancel() {
      cancelled = true
    },
  })
  const controller = new AbortController()
  const entry = createEntry(errorPage)
  const pending = entry.fetch(
    streamRequest("https://app.test/api/save", hung, {
      signal: controller.signal,
    })
  )
  controller.abort()
  const response = await pending

  expect(response.status).toBe(499)
  expect(renderPage).not.toHaveBeenCalled()
  await expect.poll(() => cancelled).toBe(true)
  expect(output).not.toHaveBeenCalled()
})

test("exempt paths keep their stream unread, including a 20 MB photo upload", async () => {
  const size = 20 * 1024 * 1024
  let wasUnread = false
  let totalRead = 0
  renderPage.mockImplementation(async (request) => {
    wasUnread = !request.bodyUsed
    const reader = request.body?.getReader()
    if (reader) {
      while (true) {
        // oxlint-disable-next-line no-await-in-loop -- draining streamed upload chunks
        const { done, value } = await reader.read()
        if (done) break
        totalRead += value.byteLength
      }
    }
    return new Response("uploaded", { status: 201 })
  })

  const entry = createEntry(errorPage, {
    ownBodyLimit: ["/dashboard/api/photos", "/dashboard/api/photo-cutout"],
  })
  const response = await entry.fetch(
    streamRequest(
      "https://app.test/dashboard/api/photos?source=test",
      bytesStream(new Uint8Array(size), 1024 * 1024)
    )
  )

  expect(response.status).toBe(201)
  expect(wasUnread).toBe(true)
  expect(totalRead).toBe(size)
  expect(output).not.toHaveBeenCalled()
})

test("a slow body on an exempt path closes the connection too", async () => {
  renderPage.mockResolvedValue(new Response(null, { status: 408 }))
  const entry = createEntry(errorPage, { ownBodyLimit: ["/api/photos"] })
  const response = await entry.fetch(
    streamRequest("https://app.test/api/photos", bytesStream(new Uint8Array(1)))
  )
  expect(response.headers.get("Connection")).toBe("close")
})

test("rebuilt request keeps the original AbortSignal after reading the body", async () => {
  const controller = new AbortController()
  let abortedBefore = true
  let abortedAfter = false
  let reason: unknown
  renderPage.mockImplementation(async (request) => {
    abortedBefore = request.signal.aborted
    controller.abort("left")
    abortedAfter = request.signal.aborted
    reason = request.signal.reason
    return new Response("ok", { status: 200 })
  })

  const entry = createEntry(errorPage)
  const response = await entry.fetch(
    streamRequest(
      "https://app.test/api/save",
      bytesStream(new Uint8Array([1, 2, 3])),
      { signal: controller.signal }
    )
  )

  expect(response.status).toBe(200)
  expect(abortedBefore).toBe(false)
  expect(abortedAfter).toBe(true)
  expect(reason).toBe("left")
})

test("GET, HEAD and empty POST pass straight to the handler", async () => {
  renderPage.mockImplementation(async () => new Response("ok", { status: 200 }))
  const entry = createEntry(errorPage)

  for (const req of [
    new Request("https://app.test/page", { method: "GET" }),
    new Request("https://app.test/page", { method: "HEAD" }),
    new Request("https://app.test/api/ping", { method: "POST" }),
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- checking each method sequentially
    expect((await entry.fetch(req)).status).toBe(200)
  }
  expect(renderPage).toHaveBeenCalledTimes(3)
  expect(output).not.toHaveBeenCalled()
})

test("an idle connection outlives those of a tunnel, which closes its own after 90 seconds", async () => {
  renderPage.mockResolvedValue(new Response("ok"))
  const server = { keepAliveTimeout: 5000 }
  const request = Object.assign(new Request("http://web/"), {
    runtime: { node: { req: { socket: { server } } } },
  })
  await createEntry(errorPage).fetch(request)
  expect(server.keepAliveTimeout).toBe(95_000)
})
