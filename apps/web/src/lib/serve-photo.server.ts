import { readFile, stat } from "node:fs/promises"
import { join } from "node:path"

import { isPhotoFile } from "@workspace/db/photo-sizes"

const cacheControl = "public, max-age=31536000, immutable"

type Disk = {
  readFile: (path: string) => Promise<Uint8Array>
  stat: (path: string) => Promise<{ isFile: () => boolean; size: number }>
}

const defaultDisk: Disk = { readFile, stat }

const isMissing = (error: unknown) =>
  error instanceof Error &&
  "code" in error &&
  (error.code === "ENOENT" ||
    error.code === "ENOTDIR" ||
    error.code === "EISDIR")

export async function servePhoto(
  dataDir: string,
  file: string,
  method: "GET" | "HEAD",
  disk: Disk = defaultDisk
) {
  if (!isPhotoFile(file)) return new Response(null, { status: 404 })
  const path = join(dataDir, "photos", file)
  try {
    if (method === "HEAD") {
      const info = await disk.stat(path)
      if (!info.isFile()) return new Response(null, { status: 404 })
      return new Response(null, {
        status: 200,
        headers: {
          "Content-Type": "image/webp",
          "Content-Length": String(info.size),
          "Cache-Control": cacheControl,
        },
      })
    }
    const bytes = await disk.readFile(path)
    return new Response(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": "image/webp",
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": cacheControl,
      },
    })
  } catch (error) {
    if (isMissing(error)) return new Response(null, { status: 404 })
    throw error
  }
}
