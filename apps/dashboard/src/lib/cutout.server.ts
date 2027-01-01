import { logError } from "@workspace/core/request/log"
import { readBody } from "@workspace/core/request/read-body"
import { maxPhotoBytes } from "@workspace/db/photo-sizes"
import type { CutoutPhotoOutput } from "@workspace/db/photos"
import { type Box, boxSchema } from "@workspace/db/product"
import { z } from "zod/mini"

export type CutoutPhotoResult = CutoutPhotoOutput

const cutoutRequestSchema = z.object({
  photoId: z.string().check(z.regex(/^[0-9a-f]{32}$/)),
  crop: boxSchema,
})

const MAX_JSON_BYTES = 16 * 1024
const BODY_TIMEOUT_MS = 10_000
const PROVIDER_TIMEOUT_MS = 45_000
const MAX_IN_FLIGHT = 2
const noStore = { "Cache-Control": "private, no-store" }

const json = (body: object, status: number) =>
  Response.json(body, { status, headers: noStore })

const isAbortError = (error: unknown) =>
  error instanceof Error && error.name === "AbortError"

async function readStreamLimited(
  response: Response,
  maxBytes: number
): Promise<Uint8Array> {
  const lengthHeader = response.headers.get("Content-Length")
  if (lengthHeader !== null) {
    const declared = Number(lengthHeader)
    if (Number.isFinite(declared) && declared > maxBytes) {
      throw new Error("cutout response exceeded maxBytes")
    }
  }
  const reader = response.body?.getReader()
  if (!reader) return new Uint8Array(0)
  const chunks: Uint8Array[] = []
  let total = 0
  let overflowed = false
  try {
    while (true) {
      // oxlint-disable-next-line no-await-in-loop -- streaming chunks sequentially
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > maxBytes) {
        overflowed = true
        break
      }
      chunks.push(value)
    }
    if (overflowed) {
      await reader.cancel()
      throw new Error("cutout response exceeded maxBytes")
    }
  } finally {
    reader.releaseLock()
  }
  const out = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.byteLength
  }
  return out
}

export function createHttpCutoutRemover({
  url,
  token,
  timeoutMs = PROVIDER_TIMEOUT_MS,
  maxBytes = maxPhotoBytes,
  fetchFn = fetch,
}: {
  url: string
  token?: string
  timeoutMs?: number
  maxBytes?: number
  fetchFn?: typeof fetch
}) {
  return async function removeBackground(
    pngBytes: Uint8Array,
    signal?: AbortSignal
  ): Promise<Uint8Array> {
    const headers: Record<string, string> = { "Content-Type": "image/png" }
    if (token) headers.Authorization = `Bearer ${token}`
    const timeoutSignal = AbortSignal.timeout(timeoutMs)
    const combinedSignal = signal
      ? AbortSignal.any([signal, timeoutSignal])
      : timeoutSignal
    const response = await fetchFn(url, {
      method: "POST",
      headers,
      body: new Blob([Uint8Array.from(pngBytes)], { type: "image/png" }),
      redirect: "error",
      signal: combinedSignal,
    })
    if (!response.ok) {
      await response.body?.cancel()
      throw new Error(`cutout provider returned ${response.status}`)
    }
    return readStreamLimited(response, maxBytes)
  }
}

export function createCutoutHandler({
  configured,
  cutout,
  maxInFlight = MAX_IN_FLIGHT,
  bodyTimeoutMs = BODY_TIMEOUT_MS,
}: {
  configured: boolean
  cutout: (params: {
    photoId: string
    crop: Box
    signal?: AbortSignal
  }) => Promise<CutoutPhotoOutput>
  maxInFlight?: number
  bodyTimeoutMs?: number
}) {
  let inFlight = 0

  return async function handleCutout(request: Request) {
    if (!configured) return json({ code: "not_configured" }, 503)
    if (inFlight >= maxInFlight) return json({ code: "busy" }, 503)
    inFlight += 1
    try {
      const body = await readBody(request, MAX_JSON_BYTES, bodyTimeoutMs)
      if (body === "too_large") return json({ code: "too_large" }, 413)
      if (body === "too_slow") return json({ code: "too_slow" }, 408)
      if (body === "aborted") {
        return new Response(null, { status: 499, headers: noStore })
      }
      let raw: unknown
      try {
        raw = JSON.parse(new TextDecoder().decode(body))
      } catch {
        return json({ code: "invalid_crop" }, 400)
      }
      const parsed = cutoutRequestSchema.safeParse(raw)
      if (!parsed.success) return json({ code: "invalid_crop" }, 400)

      let result: CutoutPhotoOutput
      try {
        result = await cutout({
          photoId: parsed.data.photoId,
          crop: parsed.data.crop,
          signal: request.signal,
        })
      } catch (error) {
        if (isAbortError(error) || request.signal.aborted) {
          return new Response(null, { status: 499, headers: noStore })
        }
        logError("route", request, error)
        return json({ code: "cutout_failed" }, 502)
      }

      if ("error" in result) {
        switch (result.error) {
          case "not-found":
            return json({ code: "not_found" }, 404)
          case "cutout-opaque":
            return json({ code: "cutout_opaque" }, 422)
          case "cutout-failed":
            return json({ code: "cutout_failed" }, 502)
        }
      }
      return json(result, 200)
    } finally {
      inFlight -= 1
    }
  }
}
