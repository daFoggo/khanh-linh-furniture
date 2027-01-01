import { z } from "zod/mini"

import { describeError, writeLine } from "../request/log.server"
import { readBody } from "../request/read-body.server"

const MAX_BYTES = 16_000
const TIMEOUT_MS = 10_000
const MAX_PER_MINUTE = 60
const MAX_PER_DAY = 300
const text = (max: number) => z.string().check(z.maxLength(max))
const errorSchema = z.object({
  name: text(100),
  message: text(500),
  stack: text(4000),
  path: text(500).check(z.regex(/^\/[^?#]*$/)),
})

const answer = (status: number) => new Response(null, { status })

function parseJson(bytes: Uint8Array): unknown {
  if (bytes.byteLength === 0) return undefined
  try {
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return undefined
  }
}

export function createBrowserErrorHandler() {
  let minute = 0
  let count = 0
  let day = 0
  let countOfDay = 0

  function isFlooded() {
    const now = Math.floor(Date.now() / 60_000)
    if (now !== minute) {
      minute = now
      count = 0
    }
    const today = Math.floor(now / 1440)
    if (today !== day) {
      day = today
      countOfDay = 0
    }
    count += 1
    if (count > MAX_PER_MINUTE) return true
    countOfDay += 1
    return countOfDay > MAX_PER_DAY
  }

  return async function receiveBrowserError(request: Request) {
    if (request.headers.get("Sec-Fetch-Site") !== "same-origin") {
      return answer(403)
    }
    if (Number(request.headers.get("Content-Length")) > MAX_BYTES) {
      return answer(413)
    }
    if (isFlooded()) return answer(429)
    const raw = await readBody(request, MAX_BYTES, TIMEOUT_MS)
    if (raw === "too_large") return answer(413)
    if (raw === "too_slow") return answer(408)
    if (raw === "aborted") return answer(499)
    const { data } = errorSchema.safeParse(parseJson(raw))
    if (!data) return answer(400)
    writeLine({ kind: "browser", path: data.path, ...describeError(data) })
    return answer(204)
  }
}
