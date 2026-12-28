import { logError } from "@workspace/core/request/log"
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

async function readBody(
  request: Request,
  maxBytes: number,
  timeoutMs: number
): Promise<Uint8Array | "too_large" | "too_slow" | "aborted"> {
  if (Number(request.headers.get("Content-Length")) > maxBytes) {
    return "too_large"
  }
  if (!request.body) return new Uint8Array()

  const timedOut = AbortSignal.timeout(timeoutMs)
  const stopped = AbortSignal.any([request.signal, timedOut])
  const reader = request.body.getReader()
  const stop = () => void reader.cancel().catch(() => {})
  stopped.addEventListener("abort", stop, { once: true })
  if (stopped.aborted) stop()

  const chunks: Uint8Array[] = []
  let total = 0
  try {
    let step = await reader.read()
    while (!step.done) {
      total += step.value.byteLength
      if (total > maxBytes) {
        stop()
        return "too_large"
      }
      chunks.push(step.value)
      // oxlint-disable-next-line no-await-in-loop -- stream chunks arrive in order
      step = await reader.read()
    }
  } catch {
    return timedOut.aborted ? "too_slow" : "aborted"
  } finally {
    stopped.removeEventListener("abort", stop)
  }
  if (timedOut.aborted) return "too_slow"
  if (request.signal.aborted) return "aborted"
  return Buffer.concat(chunks, total)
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
      const { id, width, height, transparent } = stored
      return json({ id, width, height, transparent }, 201)
    } finally {
      inFlight -= 1
    }
  }
}
