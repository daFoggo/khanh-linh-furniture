import { isPhotoFile } from "@workspace/db/photo-sizes"
import type { PhotoStore } from "@workspace/db/photo-store"

const notFound = () => new Response(null, { status: 404 })

const found = (size: number, body: Uint8Array<ArrayBuffer> | null) =>
  new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "image/webp",
      "Content-Length": String(size),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  })

export async function servePhoto(
  store: PhotoStore,
  file: string,
  method: "GET" | "HEAD",
  url: string,
  isKnown: (file: string) => Promise<boolean>
) {
  if (url.includes("?") || !isPhotoFile(file)) return notFound()
  if (!(await isKnown(file).catch(() => true))) return notFound()
  if (method === "HEAD") {
    const info = await store.statPhoto(file)
    return info ? found(info.size, null) : notFound()
  }
  const bytes = await store.readPhoto(file)
  return bytes ? found(bytes.byteLength, new Uint8Array(bytes)) : notFound()
}
