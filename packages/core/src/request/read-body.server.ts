const TOO_LARGE = Symbol("too_large")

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
        if (total > maxBytes) {
          controller.error(TOO_LARGE)
          return
        }
        controller.enqueue(chunk)
      },
    },
    { highWaterMark: 1 },
    { highWaterMark: 0 }
  )

  try {
    const buffer = await new Response(
      request.body.pipeThrough(limiter, { signal })
    ).arrayBuffer()
    return new Uint8Array(buffer)
  } catch (error) {
    if (error === TOO_LARGE) return "too_large"
    if (timedOut.aborted) return "too_slow"
    return "aborted"
  }
}
