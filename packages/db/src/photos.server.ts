import { createHash, randomUUID } from "node:crypto"
import { existsSync } from "node:fs"
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"

import { eq } from "drizzle-orm"
import sharp from "sharp"

import type { Db } from "./client.server.ts"
import { maxPhotoBytes, photoFile, photoWidths } from "./photo-sizes.ts"
import { type Box, boxSchema } from "./product.ts"
import { photo } from "./schema.server.ts"

const maxPixels = 100_000_000
const maxRunning = 2
const maxCutoutSide = 2048
const photoIdPattern = /^[0-9a-f]{32}$/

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

function isAbortError(error: unknown) {
  return error instanceof Error && error.name === "AbortError"
}

function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) throw new DOMException("aborted", "AbortError")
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

function analyzeAlphaRaw(
  data: Buffer,
  width: number,
  height: number
): { hasTransparent: boolean; box: Box | null } {
  let hasTransparent = false
  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1
  let fMinX = width
  let fMinY = height
  let fMaxX = -1
  let fMaxY = -1

  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * width
    for (let x = 0; x < width; x += 1) {
      const alpha = data[rowOffset + x] ?? 255
      if (alpha <= 240) hasTransparent = true
      if (alpha > 15) {
        if (x < minX) minX = x
        if (y < minY) minY = y
        if (x > maxX) maxX = x
        if (y > maxY) maxY = y
      }
      if (alpha > 0) {
        if (x < fMinX) fMinX = x
        if (y < fMinY) fMinY = y
        if (x > fMaxX) fMaxX = x
        if (y > fMaxY) fMaxY = y
      }
    }
  }

  if (!hasTransparent) return { hasTransparent: false, box: null }
  if (maxX < 0) {
    if (fMaxX < 0) return { hasTransparent: true, box: null }
    minX = fMinX
    minY = fMinY
    maxX = fMaxX
    maxY = fMaxY
  }

  const x = Math.min(999, Math.max(0, Math.floor((minX * 1000) / width)))
  const y = Math.min(999, Math.max(0, Math.floor((minY * 1000) / height)))
  const x2 = Math.min(
    1000,
    Math.max(x + 1, Math.ceil(((maxX + 1) * 1000) / width))
  )
  const y2 = Math.min(
    1000,
    Math.max(y + 1, Math.ceil(((maxY + 1) * 1000) / height))
  )
  return {
    hasTransparent: true,
    box: { x, y, width: x2 - x, height: y2 - y },
  }
}

async function analyzeAlpha(bytes: Uint8Array) {
  const { data, info } = await sharp(bytes, {
    failOn: "error",
    limitInputPixels: maxPixels,
  })
    .autoOrient()
    .toColourspace("srgb")
    .ensureAlpha()
    .extractChannel("alpha")
    .raw()
    .toBuffer({ resolveWithObject: true })
  return analyzeAlphaRaw(data, info.width, info.height)
}

export async function computeAlphaBox(bytes: Uint8Array): Promise<Box | null> {
  return (await analyzeAlpha(bytes)).box
}

export async function readOriginalPhoto(
  dataDir: string,
  photoId: string
): Promise<Uint8Array | null> {
  if (!photoIdPattern.test(photoId)) return null
  try {
    return await readFile(join(dataDir, "originals", photoId))
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return null
    }
    throw error
  }
}

export async function cropPhoto(
  bytes: Uint8Array,
  crop: Box
): Promise<Uint8Array> {
  const validCrop = boxSchema.parse(crop)
  const open = () =>
    sharp(bytes, { failOn: "error", limitInputPixels: maxPixels })
  const meta = await open().metadata()
  const fullWidth = meta.autoOrient.width
  const fullHeight = meta.autoOrient.height
  const left = Math.min(
    fullWidth - 1,
    Math.max(0, Math.floor((validCrop.x * fullWidth) / 1000))
  )
  const top = Math.min(
    fullHeight - 1,
    Math.max(0, Math.floor((validCrop.y * fullHeight) / 1000))
  )
  const width = Math.min(
    fullWidth - left,
    Math.max(1, Math.round((validCrop.width * fullWidth) / 1000))
  )
  const height = Math.min(
    fullHeight - top,
    Math.max(1, Math.round((validCrop.height * fullHeight) / 1000))
  )
  return open()
    .autoOrient()
    .toColourspace("srgb")
    .extract({ left, top, width, height })
    .resize({
      width: maxCutoutSide,
      height: maxCutoutSide,
      fit: "inside",
      withoutEnlargement: true,
    })
    .png()
    .toBuffer()
}

async function resize(bytes: Uint8Array, precomputedBox?: Box | null) {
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
    const transparent = !isOpaque
    const box =
      precomputedBox !== undefined
        ? precomputedBox
        : transparent
          ? (await analyzeAlpha(bytes)).box
          : null
    return { ...autoOrient, transparent, box, files }
  } catch (error) {
    console.error("[db] unreadable photo", error)
    return "broken" as const
  }
}

export type StorePhotoOutput =
  | {
      id: string
      width: number
      height: number
      transparent: boolean
      box: Box | null
      createdAt: Date
    }
  | {
      error: "too-large" | "heic" | "unsupported" | "too-many-pixels" | "broken"
    }

async function storePhotoInternal(
  db: Db,
  dataDir: string,
  bytes: Uint8Array,
  precomputedBox?: Box | null
): Promise<StorePhotoOutput> {
  if (bytes.length > maxPhotoBytes) return { error: "too-large" }
  const type = typeOf(bytes)
  if (!type) return { error: "unsupported" }
  if (type === "heic") return { error: "heic" }

  const id = createHash("sha256").update(bytes).digest("hex").slice(0, 32)
  const [known] = await db.select().from(photo).where(eq(photo.id, id))
  if (known) {
    const box =
      precomputedBox !== undefined
        ? precomputedBox
        : known.transparent
          ? await inTurn(() => computeAlphaBox(bytes))
          : null
    return { ...known, box }
  }

  const values = await inTurn(async () => {
    const resized = await resize(bytes, precomputedBox)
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
  const { box, ...row } = values
  await db
    .insert(photo)
    .values({ id, ...row })
    .onConflictDoNothing()
  const [stored] = await db.select().from(photo).where(eq(photo.id, id))
  if (!stored) throw new Error(`photo ${id} was not stored`)
  return { ...stored, box }
}

export function storePhoto(
  db: Db,
  dataDir: string,
  bytes: Uint8Array
): Promise<StorePhotoOutput> {
  return storePhotoInternal(db, dataDir, bytes)
}

export type CutoutPhotoOutput =
  | {
      id: string
      width: number
      height: number
      transparent: true
      box: Box
    }
  | { error: "not-found" | "cutout-opaque" | "cutout-failed" }

export async function cutoutPhoto(
  db: Db,
  dataDir: string,
  {
    photoId,
    crop,
    removeBackground,
    signal,
  }: {
    photoId: string
    crop: Box
    removeBackground: (
      pngBytes: Uint8Array,
      signal?: AbortSignal
    ) => Promise<Uint8Array>
    signal?: AbortSignal
  }
): Promise<CutoutPhotoOutput> {
  if (!photoIdPattern.test(photoId)) return { error: "not-found" }
  const [known] = await db.select().from(photo).where(eq(photo.id, photoId))
  if (!known) return { error: "not-found" }
  const original = await readOriginalPhoto(dataDir, photoId)
  if (!original) return { error: "not-found" }

  throwIfAborted(signal)
  const croppedPng = await inTurn(() => cropPhoto(original, crop))

  throwIfAborted(signal)
  let resultBytes: Uint8Array
  try {
    resultBytes = await removeBackground(croppedPng, signal)
  } catch (error) {
    if (isAbortError(error) || signal?.aborted) {
      throw new DOMException("aborted", "AbortError")
    }
    console.error("[db] cutout provider failed", error)
    return { error: "cutout-failed" }
  }

  throwIfAborted(signal)
  if (resultBytes.length === 0 || resultBytes.length > maxPhotoBytes) {
    return { error: "cutout-failed" }
  }
  const type = typeOf(resultBytes)
  if (!type || type === "heic") return { error: "cutout-failed" }

  let check: { hasTransparent: boolean; box: Box | null }
  try {
    check = await inTurn(() => analyzeAlpha(resultBytes))
  } catch (error) {
    console.error("[db] cutout output unreadable", error)
    return { error: "cutout-failed" }
  }
  if (!check.hasTransparent || !check.box) return { error: "cutout-opaque" }

  throwIfAborted(signal)
  const stored = await storePhotoInternal(db, dataDir, resultBytes, check.box)
  if ("error" in stored) return { error: "cutout-failed" }
  if (!stored.transparent || !stored.box) return { error: "cutout-opaque" }
  return {
    id: stored.id,
    width: stored.width,
    height: stored.height,
    transparent: true,
    box: stored.box,
  }
}
