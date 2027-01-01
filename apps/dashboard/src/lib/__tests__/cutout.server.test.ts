import { expect, test, vi } from "vite-plus/test"

import { createCutoutHandler, createHttpCutoutRemover } from "../cutout.server"
import type { CutoutPhotoResult } from "../cutout.server"

const validId = "a".repeat(32)
const validCrop = { x: 50, y: 50, width: 900, height: 900 }
const okResult: CutoutPhotoResult = {
  id: "b".repeat(32),
  width: 900,
  height: 900,
  transparent: true,
  box: { x: 100, y: 120, width: 800, height: 760 },
}

function jsonRequest(
  body: unknown,
  options: { signal?: AbortSignal; headers?: HeadersInit } = {}
) {
  const headers = new Headers(options.headers)
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json")
  }
  return new Request("https://app.test/dashboard/api/photo-cutout", {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
    signal: options.signal,
  })
}

function deferred<T>() {
  let resolve: ((value: T) => void) | undefined
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve: (value: T) => resolve?.(value) }
}

test("returns 503 not_configured with no-store when cutout service is unset", async () => {
  const cutout = vi.fn<() => Promise<CutoutPhotoResult>>(async () => okResult)
  const handle = createCutoutHandler({ configured: false, cutout })

  const response = await handle(
    jsonRequest({ photoId: validId, crop: validCrop })
  )

  expect(response.status).toBe(503)
  expect(response.headers.get("Cache-Control")).toBe("private, no-store")
  expect(await response.json()).toEqual({ code: "not_configured" })
  expect(cutout).not.toHaveBeenCalled()
})

test("returns 200 with cutout metadata and no-store header", async () => {
  const cutout = vi.fn<() => Promise<CutoutPhotoResult>>(async () => okResult)
  const handle = createCutoutHandler({ configured: true, cutout })

  const response = await handle(
    jsonRequest({ photoId: validId, crop: validCrop })
  )

  expect(response.status).toBe(200)
  expect(response.headers.get("Cache-Control")).toBe("private, no-store")
  expect(await response.json()).toEqual(okResult)
  expect(cutout).toHaveBeenCalledOnce()
})

test.each([
  ["not-json", 400, "invalid_crop"],
  [{ photoId: "short", crop: validCrop }, 400, "invalid_crop"],
  [
    { photoId: validId, crop: { x: 600, y: 0, width: 500, height: 100 } },
    400,
    "invalid_crop",
  ],
  [{ photoId: validId }, 400, "invalid_crop"],
])("rejects invalid payload %j with %d %s", async (body, status, code) => {
  const handle = createCutoutHandler({
    configured: true,
    cutout: async () => okResult,
  })
  const response = await handle(jsonRequest(body))
  expect(response.status).toBe(status)
  expect(await response.json()).toEqual({ code })
})

test("rejects oversized and stalled JSON bodies", async () => {
  const handle = createCutoutHandler({
    configured: true,
    cutout: async () => okResult,
    bodyTimeoutMs: 30,
  })

  const tooBig = await handle(jsonRequest("x".repeat(20_000)))
  expect(tooBig.status).toBe(413)
  expect(await tooBig.json()).toEqual({ code: "too_large" })

  const stalled = new ReadableStream<Uint8Array>({ start() {} })
  const init: RequestInit & { duplex: "half" } = {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: stalled,
    duplex: "half",
  }
  const req = new Request("https://app.test/dashboard/api/photo-cutout", init)
  const slow = await handle(req)
  expect(slow.status).toBe(408)
  expect(await slow.json()).toEqual({ code: "too_slow" })
})

test.each([
  ["not-found", 404, "not_found"],
  ["cutout-opaque", 422, "cutout_opaque"],
  ["cutout-failed", 502, "cutout_failed"],
] as const)("maps %s to %d %s", async (error, status, code) => {
  const handle = createCutoutHandler({
    configured: true,
    cutout: async () => ({ error }),
  })
  const response = await handle(
    jsonRequest({ photoId: validId, crop: validCrop })
  )
  expect(response.status).toBe(status)
  expect(await response.json()).toEqual({ code })
})

test("limits concurrent cutouts to maxInFlight and frees slots after finish or abort", async () => {
  const gates = [deferred<CutoutPhotoResult>(), deferred<CutoutPhotoResult>()]
  let started = 0
  const handle = createCutoutHandler({
    configured: true,
    maxInFlight: 2,
    cutout: () => {
      const gate = gates[started]
      started += 1
      return gate ? gate.promise : Promise.resolve(okResult)
    },
  })

  const first = handle(jsonRequest({ photoId: validId, crop: validCrop }))
  const second = handle(jsonRequest({ photoId: validId, crop: validCrop }))
  await vi.waitFor(() => {
    expect(started).toBe(2)
  })

  const third = await handle(jsonRequest({ photoId: validId, crop: validCrop }))
  expect(third.status).toBe(503)
  expect(await third.json()).toEqual({ code: "busy" })

  gates[0]?.resolve(okResult)
  expect((await first).status).toBe(200)
  gates[1]?.resolve(okResult)
  expect((await second).status).toBe(200)

  const after = await handle(jsonRequest({ photoId: validId, crop: validCrop }))
  expect(after.status).toBe(200)
})

test("returns 499 when request is aborted during cutout", async () => {
  const controller = new AbortController()
  const handle = createCutoutHandler({
    configured: true,
    cutout: async ({ signal }) => {
      controller.abort()
      if (signal?.aborted) throw new DOMException("aborted", "AbortError")
      return okResult
    },
  })
  const response = await handle(
    jsonRequest(
      { photoId: validId, crop: validCrop },
      { signal: controller.signal }
    )
  )
  expect(response.status).toBe(499)
})

test("logs and returns 502 cutout_failed on unexpected errors", async () => {
  const errSpy = vi.spyOn(console, "error").mockReturnValue()
  try {
    const handle = createCutoutHandler({
      configured: true,
      cutout: async () => {
        throw new Error("boom")
      },
    })
    const response = await handle(
      jsonRequest({ photoId: validId, crop: validCrop })
    )
    expect(response.status).toBe(502)
    expect(await response.json()).toEqual({ code: "cutout_failed" })
    expect(errSpy).toHaveBeenCalledOnce()
  } finally {
    errSpy.mockRestore()
  }
})

test("createHttpCutoutRemover sends Bearer token, disables redirects, and caps response bytes", async () => {
  const fakeFetch = vi.fn<typeof fetch>(async (url, init) => {
    expect(url).toBe("https://cutout.example.test/remove")
    expect(init?.redirect).toBe("error")
    expect(init?.method).toBe("POST")
    const headers = new Headers(init?.headers)
    expect(headers.get("Authorization")).toBe("Bearer secret-token")
    expect(headers.get("Content-Type")).toBe("image/png")
    return new Response(new Uint8Array([1, 2, 3]), {
      status: 200,
      headers: { "Content-Type": "image/png" },
    })
  })

  const remove = createHttpCutoutRemover({
    url: "https://cutout.example.test/remove",
    token: "secret-token",
    fetchFn: fakeFetch,
  })
  expect(Array.from(await remove(new Uint8Array([9, 8])))).toEqual([1, 2, 3])

  const failFetch = vi.fn<typeof fetch>(
    async () => new Response("bad", { status: 500 })
  )
  const failing = createHttpCutoutRemover({
    url: "https://cutout.example.test/remove",
    fetchFn: failFetch,
  })
  await expect(failing(new Uint8Array([9]))).rejects.toThrow(
    "cutout provider returned 500"
  )

  const bigFetch = vi.fn<typeof fetch>(
    async () =>
      new Response(new Uint8Array(1024), {
        status: 200,
        headers: { "Content-Type": "image/png" },
      })
  )
  const capped = createHttpCutoutRemover({
    url: "https://cutout.example.test/remove",
    maxBytes: 128,
    fetchFn: bigFetch,
  })
  await expect(capped(new Uint8Array([9]))).rejects.toThrow(
    "cutout response exceeded maxBytes"
  )
})
