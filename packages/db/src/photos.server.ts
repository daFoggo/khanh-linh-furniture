import { createHash, randomUUID } from "node:crypto"
import { mkdir, rename, rm, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"

import { eq } from "drizzle-orm"
import sharp from "sharp"

import type { Db } from "./client.server.ts"
import { photoFile, photoWidths } from "./photo-sizes.ts"
import { photo } from "./schema.server.ts"

const maxBytes = 25 * 1024 * 1024
const maxPixels = 100_000_000

function typeOf(bytes: Uint8Array) {
  const head = Buffer.from(bytes.subarray(0, 64)).toString("latin1")
  if (head.startsWith("\u00FF\u00D8\u00FF")) return "jpeg"
  if (head.startsWith("\u0089PNG\r\n\u001A\n")) return "png"
  if (head.startsWith("RIFF") && head.startsWith("WEBP", 8)) return "webp"
  if (!head.startsWith("ftyp", 4)) return undefined
  if (/avi[fs]/.test(head)) return "avif"
  return /hei[cfmsx]|hev[cmsx]|mif1|msf1/.test(head) ? "heic" : undefined
}

async function writeWhole(file: string, bytes: Uint8Array) {
  const partial = `${file}.${randomUUID()}`
  try {
    await writeFile(partial, bytes)
    await rename(partial, file)
  } finally {
    await rm(partial, { force: true })
  }
}

async function resize(bytes: Uint8Array) {
  try {
    const open = () =>
      sharp(bytes, { failOn: "error", limitInputPixels: maxPixels })
    const { autoOrient, width, height } = await sharp(bytes, {
      limitInputPixels: false,
    }).metadata()
    if (width * height > maxPixels) return "too-many-pixels"
    const { isOpaque } = await open().stats()
    const files = await Array.fromAsync(
      photoWidths(autoOrient.width),
      async (to) => ({
        width: to,
        bytes: await open()
          .autoOrient()
          .resize({ width: to })
          .webp({ quality: 80 })
          .toBuffer(),
      })
    )
    return { ...autoOrient, transparent: !isOpaque, files }
  } catch (error) {
    console.error("[db] unreadable photo", error)
    return "broken"
  }
}

export async function storePhoto(db: Db, dataDir: string, bytes: Uint8Array) {
  if (bytes.length > maxBytes) return { error: "too-large" as const }
  const type = typeOf(bytes)
  if (!type) return { error: "unsupported" as const }
  if (type === "heic") return { error: "heic" as const }

  const id = createHash("sha256").update(bytes).digest("hex").slice(0, 32)
  const [known] = await db.select().from(photo).where(eq(photo.id, id))
  if (known) return known

  const resized = await resize(bytes)
  if (typeof resized === "string") return { error: resized }
  const { files, ...values } = resized
  const original = join(dataDir, "originals", id)
  const served = files.map((file) => ({
    path: join(dataDir, "photos", photoFile(id, file.width)),
    bytes: file.bytes,
  }))
  await Promise.all(
    [{ path: original, bytes }, ...served].map(async (file) => {
      await mkdir(dirname(file.path), { recursive: true })
      await writeWhole(file.path, file.bytes)
    })
  )
  await db
    .insert(photo)
    .values({ id, ...values })
    .onConflictDoNothing()
  const [stored] = await db.select().from(photo).where(eq(photo.id, id))
  if (!stored) throw new Error(`photo ${id} was not stored`)
  return stored
}
