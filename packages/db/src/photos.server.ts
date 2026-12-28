import { createHash, randomUUID } from "node:crypto"
import { existsSync } from "node:fs"
import { mkdir, rename, rm, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"

import { eq } from "drizzle-orm"
import sharp from "sharp"

import type { Db } from "./client.server.ts"
import { maxPhotoBytes, photoFile, photoWidths } from "./photo-sizes.ts"
import { photo } from "./schema.server.ts"

const maxPixels = 100_000_000
const maxRunning = 2

sharp.concurrency(maxRunning)

let running = 0
const waiting: (() => void)[] = []

async function inTurn<T>(run: () => Promise<T>) {
  if (running < maxRunning) running += 1
  else await new Promise<void>((resolve) => waiting.push(resolve))
  try {
    return await run()
  } finally {
    const next = waiting.shift()
    if (next) next()
    else running -= 1
  }
}

const heicBrands = new Set([
  "heic",
  "heix",
  "hevc",
  "hevx",
  "heim",
  "heis",
  "hevm",
  "hevs",
])
const avifBrands = new Set(["avif", "avis"])
const heifFallbackBrands = new Set(["mif1", "msf1"])

function isobmffType(bytes: Uint8Array) {
  if (bytes.length < 16) return undefined
  const boxSize =
    ((bytes[0] ?? 0) * 0x1_00_00_00 +
      ((bytes[1] ?? 0) << 16) +
      ((bytes[2] ?? 0) << 8) +
      (bytes[3] ?? 0)) >>>
    0
  if (boxSize < 16 || boxSize > bytes.length) return undefined
  const box = Buffer.from(bytes.subarray(0, boxSize)).toString("latin1")
  if (!box.startsWith("ftyp", 4)) return undefined
  const major = box.slice(8, 12)
  if (heicBrands.has(major)) return "heic"
  if (avifBrands.has(major)) return "avif"
  const compatible: string[] = []
  for (let offset = 16; offset + 4 <= boxSize; offset += 4) {
    compatible.push(box.slice(offset, offset + 4))
  }
  if (compatible.some((brand) => heicBrands.has(brand))) return "heic"
  if (compatible.some((brand) => avifBrands.has(brand))) return "avif"
  if (
    heifFallbackBrands.has(major) ||
    compatible.some((brand) => heifFallbackBrands.has(brand))
  ) {
    return "heic"
  }
  return undefined
}

function typeOf(bytes: Uint8Array) {
  const head = Buffer.from(bytes.subarray(0, 12)).toString("latin1")
  if (head.startsWith("\u00FF\u00D8\u00FF")) return "jpeg"
  if (head.startsWith("\u0089PNG\r\n\u001A\n")) return "png"
  if (head.startsWith("RIFF") && head.startsWith("WEBP", 8)) return "webp"
  return isobmffType(bytes)
}

async function writeWhole(file: string, bytes: Uint8Array) {
  const partial = `${file}.${randomUUID()}`
  try {
    await writeFile(partial, bytes)
    await rename(partial, file)
  } catch (error) {
    const isTaken =
      error instanceof Error && "code" in error && error.code === "EPERM"
    if (!isTaken || !existsSync(file)) throw error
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
    if (width * height > maxPixels) return "too-many-pixels" as const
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
    return "broken" as const
  }
}

export async function storePhoto(db: Db, dataDir: string, bytes: Uint8Array) {
  if (bytes.length > maxPhotoBytes) return { error: "too-large" as const }
  const type = typeOf(bytes)
  if (!type) return { error: "unsupported" as const }
  if (type === "heic") return { error: "heic" as const }

  const id = createHash("sha256").update(bytes).digest("hex").slice(0, 32)
  const [known] = await db.select().from(photo).where(eq(photo.id, id))
  if (known) return known

  const values = await inTurn(async () => {
    const resized = await resize(bytes)
    if (typeof resized === "string") return resized
    const { files, ...meta } = resized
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
    return meta
  })
  if (typeof values === "string") return { error: values }
  await db
    .insert(photo)
    .values({ id, ...values })
    .onConflictDoNothing()
  const [stored] = await db.select().from(photo).where(eq(photo.id, id))
  if (!stored) throw new Error(`photo ${id} was not stored`)
  return stored
}
