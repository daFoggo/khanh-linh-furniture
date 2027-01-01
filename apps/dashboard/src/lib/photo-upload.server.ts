import { logError } from "@workspace/core/request/log"
import { readBody } from "@workspace/core/request/read-body"
import { maxPhotoBytes } from "@workspace/db/photo-sizes"
import type { storePhoto } from "@workspace/db/photos"

export type StorePhotoResult = Awaited<ReturnType<typeof storePhoto>>

type Options = {
  store: (bytes: Uint8Array) => Promise<StorePhotoResult>
  maxBytes?: number
  timeoutMs?: number
  maxInFlight?: number
}

const TIMEOUT_MS = 2 * 60 * 1000
const MAX_IN_FLIGHT = 6
const noStore = { "Cache-Control": "private, no-store" }

const json = (body: object, status: number) =>
  Response.json(body, { status, headers: noStore })

const errorResponses: Record<
  Extract<StorePhotoResult, { error: string }>["error"],
  readonly [number, string]
> = {
  "too-large": [413, "too_large"],
  heic: [422, "heic"],
  unsupported: [422, "unsupported"],
  "too-many-pixels": [422, "too_many_pixels"],
  broken: [422, "broken"],
}

function storeErrorResponse(
  error: Extract<StorePhotoResult, { error: string }>["error"]
) {
  const [status, code] = errorResponses[error]
  return json({ code }, status)
}

export function createPhotoUploadHandler({
  store,
  maxBytes = maxPhotoBytes,
  timeoutMs = TIMEOUT_MS,
  maxInFlight = MAX_IN_FLIGHT,
}: Options) {
  let inFlight = 0

  return async function receivePhoto(request: Request) {
    if (inFlight >= maxInFlight) return json({ code: "busy" }, 503)
    inFlight += 1
    try {
      const body = await readBody(request, maxBytes, timeoutMs)
      if (body === "too_large") return json({ code: body }, 413)
      if (body === "too_slow") return json({ code: body }, 408)
      if (body === "aborted") {
        return new Response(null, { status: 499, headers: noStore })
      }
      let stored: StorePhotoResult
      try {
        stored = await store(body)
      } catch (error) {
        logError("route", request, error)
        return json({ code: "unavailable" }, 503)
      }
      if ("error" in stored) return storeErrorResponse(stored.error)
      const { id, width, height, transparent, box } = stored
      return json({ id, width, height, transparent, box }, 201)
    } finally {
      inFlight -= 1
    }
  }
}
