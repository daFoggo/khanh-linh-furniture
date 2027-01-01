import { type ShareKind, shareKinds } from "@workspace/db/share-image"
import type { ShareSource } from "@workspace/db/share-source"

const maxWaiting = 4
const filePattern = /^([a-z0-9-]+)-[0-9a-f]{8}\.jpg$/

const notKept = { "Cache-Control": "no-store" }
const notFound = () => new Response(null, { status: 404, headers: notKept })

const found = (bytes: Uint8Array | null) =>
  new Response(bytes && new Uint8Array(bytes), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=31536000, immutable",
      ...(bytes && { "Content-Length": String(bytes.byteLength) }),
    },
  })

type Drawing = Promise<Uint8Array | undefined>

export function serveShareImages<Source extends Pick<ShareSource, "path">>({
  readSource,
  draw,
}: {
  readSource: (kind: ShareKind, slug: string) => Promise<Source | undefined>
  draw: (source: Source) => Drawing
}) {
  const drawings = new Map<string, Drawing>()
  let last: Promise<unknown> = Promise.resolve()

  function drawInTurn(source: Source) {
    const same = drawings.get(source.path)
    if (same) return same
    if (drawings.size > maxWaiting) return undefined
    const drawing = last
      .then(() => draw(source))
      .finally(() => drawings.delete(source.path))
    last = drawing.catch(() => undefined)
    drawings.set(source.path, drawing)
    return drawing
  }

  return async (
    kindName: string,
    file: string,
    method: "GET" | "HEAD",
    url: string
  ) => {
    const kind = shareKinds.find((name) => name === kindName)
    const [, slug] = filePattern.exec(file) ?? []
    if (url.includes("?") || !kind || !slug) return notFound()
    const source = await readSource(kind, slug)
    if (!source) return notFound()
    if (source.path !== `/anh/chia-se/${kind}/${file}`) {
      return new Response(null, {
        status: 302,
        headers: { ...notKept, Location: source.path },
      })
    }
    if (method === "HEAD") return found(null)
    const drawing = drawInTurn(source)
    if (!drawing) {
      return new Response(null, {
        status: 503,
        headers: { ...notKept, "Retry-After": "5" },
      })
    }
    const bytes = await drawing
    return bytes ? found(bytes) : notFound()
  }
}
