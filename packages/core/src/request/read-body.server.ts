export async function readBody(
  request: Request,
  maxBytes: number,
  timeoutMs: number
): Promise<Uint8Array<ArrayBuffer> | "too_large" | "too_slow" | "aborted"> {
  if (Number(request.headers.get("Content-Length")) > maxBytes) {
    return "too_large"
  }
  if (!request.body) return new Uint8Array()

  const timedOut = AbortSignal.timeout(timeoutMs)
  const signal = AbortSignal.any([request.signal, timedOut])
  let total = 0
  const limiter = new TransformStream<Uint8Array, Uint8Array>(
    {
      transform(chunk, controller) {
        total += chunk.byteLength
        // why: a body that is not read to its end blocks the next request on the same connection, https://nodejs.org/api/http.html#class-httpincomingmessage
        if (total <= maxBytes) controller.enqueue(chunk)
      },
    },
    { highWaterMark: 1 },
    { highWaterMark: 0 }
  )

  try {
    const buffer = await new Response(
      request.body.pipeThrough(limiter, { signal })
    ).arrayBuffer()
    return total > maxBytes ? "too_large" : new Uint8Array(buffer)
  } catch {
    if (timedOut.aborted) return "too_slow"
    return "aborted"
  }
}
