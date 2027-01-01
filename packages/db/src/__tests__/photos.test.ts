import { createHash } from "node:crypto"
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { crc32 } from "node:zlib"

import sharp from "sharp"
import { afterAll, beforeAll, expect, test } from "vite-plus/test"

import type { Db } from "../client.server.ts"
import { isKnownPhoto } from "../photo-meta.server.ts"
import {
  isPhotoFile,
  photoFile,
  photoUrl,
  photoWidths,
} from "../photo-sizes.ts"
import { localPhotoStore } from "../photo-store.server.ts"
import {
  computeAlphaBox,
  cropPhoto,
  cutoutPhoto,
  storePhoto,
} from "../photos.server.ts"
import { boxSchema } from "../product.ts"
import { photo } from "../schema.server.ts"
import { createTestDb } from "./test-db.ts"

let db: Db
let dataDir: string

beforeAll(async () => {
  const databases = await createTestDb()
  db = databases.db
  dataDir = await mkdtemp(join(tmpdir(), "photos-"))
})
afterAll(() => rm(dataDir, { recursive: true }))

const blank = (width: number, height: number, alpha = 1) =>
  sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 200, g: 90, b: 30, alpha },
    },
  })

async function store(bytes: Uint8Array) {
  const stored = await storePhoto(db, dataDir, bytes)
  if ("error" in stored) throw new Error(stored.error)
  return stored
}

const small = (id: string, width: number) =>
  readFile(join(dataDir, "photos", photoFile(id, width)))

test("widths stop at the original, which is kept up to 2400", () => {
  expect(photoWidths(300)).toEqual([300])
  expect(photoWidths(1000)).toEqual([400, 800, 1000])
  expect(photoWidths(1600)).toEqual([400, 800, 1200, 1600])
  expect(photoWidths(2400)).toEqual([400, 800, 1200, 1600, 2400])
  expect(photoWidths(6000)).toEqual([400, 800, 1200, 1600, 2400])
})

test("photoUrl builds the fixed /anh path and isPhotoFile accepts only resized webp names", () => {
  const id = "0123456789abcdef0123456789abcdef"
  expect(photoUrl(id, 400)).toBe(`/anh/${id}-400.webp`)
  expect(photoUrl(id, 2400)).toBe(`/anh/${id}-2400.webp`)
  expect(isPhotoFile(`${id}-400.webp`)).toBe(true)
  expect(isPhotoFile(`${id}-1.webp`)).toBe(true)
  expect(isPhotoFile(`${id}-2400.webp`)).toBe(true)
  expect(
    [
      id,
      `../originals/${id}`,
      `..%2foriginals%2f${id}`,
      `${id}-0.webp`,
      `${id}-0400.webp`,
      `${id}-2401.webp`,
      `${id}-400.jpg`,
      `${id.toUpperCase()}-400.webp`,
      `${id.slice(0, 31)}-400.webp`,
    ].map(isPhotoFile)
  ).toEqual(Array.from({ length: 9 }, () => false))
})

test("a phone photo stands upright and tells visitors nothing else", async () => {
  const bytes = await blank(900, 600)
    .jpeg()
    .withMetadata({ orientation: 6 })
    .withExifMerge({
      IFD0: { Artist: "Ai do" },
      IFD3: { GPSLatitudeRef: "N", GPSLatitude: "21/1 1/1 0/1" },
    })
    .toBuffer()
  expect((await sharp(bytes).metadata()).exif).toBeDefined()

  const stored = await store(bytes)
  expect(stored).toMatchObject({ width: 600, height: 900, transparent: false })
  const served = await sharp(await small(stored.id, 400)).metadata()
  expect(served).toMatchObject({ format: "webp", width: 400, height: 600 })
  expect(served.exif ?? served.xmp ?? served.icc).toBeUndefined()
  expect(served.orientation).toBeUndefined()
  expect(await readFile(join(dataDir, "originals", stored.id))).toEqual(bytes)
})

test("every stored size is WebP of quality 80", async () => {
  const noise = Buffer.from(
    Array.from({ length: 900 * 300 * 3 }, (_, index) => (index * index) % 251)
  )
  const bytes = await sharp(noise, {
    raw: { width: 900, height: 300, channels: 3 },
  })
    .png()
    .toBuffer()
  const { id } = await store(bytes)
  const at = (width: number, quality: number) =>
    sharp(bytes).resize({ width }).webp({ quality }).toBuffer()
  for (const width of [400, 800, 900]) {
    // oxlint-disable-next-line no-await-in-loop -- one photo at a time
    const [served, ...made] = await Promise.all([
      small(id, width),
      at(width, 79),
      at(width, 80),
      at(width, 81),
    ])
    expect(made.map((other) => other.equals(served))).toEqual([
      false,
      true,
      false,
    ])
  }
})

test("a cut-out photo stays transparent", async () => {
  const stored = await store(await blank(500, 500, 0).png().toBuffer())
  expect(stored.transparent).toBe(true)
  expect(stored.box).toBeNull()
  expect((await sharp(await small(stored.id, 400)).stats()).isOpaque).toBe(
    false
  )
})

async function makeRgbaPng(
  width: number,
  height: number,
  paint: (x: number, y: number) => [number, number, number, number]
) {
  const raw = Buffer.alloc(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4
      const [r, g, b, a] = paint(x, y)
      raw[offset] = r
      raw[offset + 1] = g
      raw[offset + 2] = b
      raw[offset + 3] = a
    }
  }
  return sharp(raw, { raw: { width, height, channels: 4 } })
    .png()
    .toBuffer()
}

test("boxSchema rejects out-of-bounds, negative and non-integer boxes", () => {
  expect(
    boxSchema.safeParse({ x: 0, y: 0, width: 1000, height: 1000 }).success
  ).toBe(true)
  expect(
    boxSchema.safeParse({ x: 500, y: 500, width: 501, height: 100 }).success
  ).toBe(false)
  expect(
    boxSchema.safeParse({ x: 100, y: 900, width: 100, height: 101 }).success
  ).toBe(false)
  expect(
    boxSchema.safeParse({ x: -1, y: 0, width: 100, height: 100 }).success
  ).toBe(false)
  expect(
    boxSchema.safeParse({ x: 1.5, y: 0, width: 100, height: 100 }).success
  ).toBe(false)
  expect(
    boxSchema.safeParse({ x: 0, y: 0, width: 0, height: 100 }).success
  ).toBe(false)
})

test("computeAlphaBox computes tight permille bounds and ignores faint fringe pixels", async () => {
  const centered = await makeRgbaPng(100, 100, (x, y) => {
    if (x === 0 && y === 0) return [255, 255, 255, 10]
    if (x >= 20 && x < 70 && y >= 30 && y < 80) return [120, 80, 40, 255]
    return [0, 0, 0, 0]
  })
  expect(await computeAlphaBox(centered)).toEqual({
    x: 200,
    y: 300,
    width: 500,
    height: 500,
  })

  const faintOnly = await makeRgbaPng(100, 100, (x, y) =>
    x >= 10 && x < 30 && y >= 40 && y < 60 ? [10, 20, 30, 8] : [0, 0, 0, 0]
  )
  expect(await computeAlphaBox(faintOnly)).toEqual({
    x: 100,
    y: 400,
    width: 200,
    height: 200,
  })

  const singlePixel = await makeRgbaPng(100, 100, (x, y) =>
    x === 99 && y === 0 ? [10, 20, 30, 255] : [0, 0, 0, 0]
  )
  expect(await computeAlphaBox(singlePixel)).toEqual({
    x: 990,
    y: 0,
    width: 10,
    height: 10,
  })

  const opaque = await makeRgbaPng(50, 50, () => [80, 90, 100, 255])
  expect(await computeAlphaBox(opaque)).toBeNull()

  const noisyOpaque = await makeRgbaPng(50, 50, (x, y) =>
    x === 0 && y === 0 ? [80, 90, 100, 254] : [80, 90, 100, 255]
  )
  expect(await computeAlphaBox(noisyOpaque)).toBeNull()

  const empty = await makeRgbaPng(50, 50, () => [0, 0, 0, 0])
  expect(await computeAlphaBox(empty)).toBeNull()
})

test("computeAlphaBox respects EXIF orientation", async () => {
  const raw = await makeRgbaPng(100, 50, (x, y) =>
    x >= 20 && x < 40 && y >= 10 && y < 40 ? [120, 80, 40, 255] : [0, 0, 0, 0]
  )
  const rotated = await sharp(raw)
    .webp()
    .withMetadata({ orientation: 6 })
    .toBuffer()
  const meta = await sharp(rotated).metadata()
  expect(meta.autoOrient).toMatchObject({ width: 50, height: 100 })
  expect(await computeAlphaBox(rotated)).toEqual({
    x: 200,
    y: 200,
    width: 600,
    height: 200,
  })
})

test("storePhoto returns box for new and duplicate transparent uploads, and null for opaque", async () => {
  const cutoutBytes = await makeRgbaPng(100, 100, (x, y) =>
    x >= 10 && x < 60 && y >= 25 && y < 85 ? [140, 90, 50, 255] : [0, 0, 0, 0]
  )
  const first = await store(cutoutBytes)
  const second = await store(cutoutBytes)
  expect(first.box).toEqual({ x: 100, y: 250, width: 500, height: 600 })
  expect(second).toEqual(first)

  const opaque = await store(await blank(120, 80).png().toBuffer())
  expect(opaque.box).toBeNull()
})

test("a photo whose files were not all stored leaves no row", async () => {
  const before = await db.select().from(photo)
  const bytes = await blank(450, 70).png().toBuffer()
  const files = localPhotoStore(dataDir)
  const broken = {
    ...files,
    putPhoto: async (file: string, content: Uint8Array) => {
      if (file.endsWith("-450.webp")) throw new Error("storage is down")
      await files.putPhoto(file, content)
    },
  }
  await expect(storePhoto(db, broken, bytes)).rejects.toThrow("storage is down")
  expect(await db.select().from(photo)).toEqual(before)

  const stored = await storePhoto(db, files, bytes)
  expect(stored).toMatchObject({ width: 450 })
})

test("cropPhoto applies permille crop after EXIF orientation and clamps tiny images to 1px", async () => {
  const raw = await blank(200, 100)
    .jpeg()
    .withMetadata({ orientation: 6 })
    .toBuffer()
  const cropped = await cropPhoto(raw, {
    x: 100,
    y: 200,
    width: 500,
    height: 400,
  })
  const meta = await sharp(cropped).metadata()
  expect(meta).toMatchObject({ format: "png", width: 50, height: 80 })

  const tiny = await blank(2, 2).png().toBuffer()
  const tinyCropped = await cropPhoto(tiny, {
    x: 999,
    y: 999,
    width: 1,
    height: 1,
  })
  const tinyMeta = await sharp(tinyCropped).metadata()
  expect(tinyMeta).toMatchObject({ format: "png", width: 1, height: 1 })
})

test("cutoutPhoto crops, calls provider, validates alpha before storing, and propagates aborts", async () => {
  const src = await store(await blank(200, 200).png().toBuffer())
  const fakeCutout = await makeRgbaPng(100, 100, (x, y) =>
    x >= 20 && x < 80 && y >= 10 && y < 90 ? [200, 100, 50, 255] : [0, 0, 0, 0]
  )

  const ok = await cutoutPhoto(db, dataDir, {
    photoId: src.id,
    crop: { x: 100, y: 100, width: 500, height: 500 },
    removeBackground: async (croppedPng) => {
      const m = await sharp(croppedPng).metadata()
      expect(m).toMatchObject({ format: "png", width: 100, height: 100 })
      return fakeCutout
    },
  })
  expect(ok).toMatchObject({
    transparent: true,
    width: 100,
    height: 100,
    box: { x: 200, y: 100, width: 600, height: 800 },
  })

  expect(
    await cutoutPhoto(db, dataDir, {
      photoId: "e".repeat(32),
      crop: { x: 0, y: 0, width: 1000, height: 1000 },
      removeBackground: async () => fakeCutout,
    })
  ).toEqual({ error: "not-found" })

  const beforeOpaque = await db.select().from(photo)
  const beforeFiles = await readdir(dataDir, { recursive: true })
  const opaquePng = await makeRgbaPng(80, 80, (x, y) =>
    x === 0 && y === 0 ? [10, 20, 30, 254] : [10, 20, 30, 255]
  )
  expect(
    await cutoutPhoto(db, dataDir, {
      photoId: src.id,
      crop: { x: 0, y: 0, width: 1000, height: 1000 },
      removeBackground: async () => opaquePng,
    })
  ).toEqual({ error: "cutout-opaque" })
  expect(await db.select().from(photo)).toEqual(beforeOpaque)
  expect(await readdir(dataDir, { recursive: true })).toEqual(beforeFiles)

  expect(
    await cutoutPhoto(db, dataDir, {
      photoId: src.id,
      crop: { x: 0, y: 0, width: 1000, height: 1000 },
      removeBackground: async () => Buffer.alloc(25 * 1024 * 1024 + 1, 1),
    })
  ).toEqual({ error: "cutout-failed" })

  expect(
    await cutoutPhoto(db, dataDir, {
      photoId: src.id,
      crop: { x: 0, y: 0, width: 1000, height: 1000 },
      removeBackground: async () => Buffer.from("not an image"),
    })
  ).toEqual({ error: "cutout-failed" })

  const duringController = new AbortController()
  await expect(
    cutoutPhoto(db, dataDir, {
      photoId: src.id,
      crop: { x: 0, y: 0, width: 1000, height: 1000 },
      signal: duringController.signal,
      removeBackground: async (_png, signal) => {
        duringController.abort()
        if (signal?.aborted) throw new DOMException("aborted", "AbortError")
        return fakeCutout
      },
    })
  ).rejects.toMatchObject({ name: "AbortError" })
  expect(await db.select().from(photo)).toEqual(beforeOpaque)

  let releaseProviders: (() => void) | undefined
  const gate = new Promise<void>((resolve) => {
    releaseProviders = resolve
  })
  let entered = 0
  let markBothEntered: (() => void) | undefined
  const bothEntered = new Promise<void>((resolve) => {
    markBothEntered = resolve
  })
  const waitInProvider = async () => {
    entered += 1
    if (entered === 2) markBothEntered?.()
    await gate
    return fakeCutout
  }
  const firstCutout = cutoutPhoto(db, dataDir, {
    photoId: src.id,
    crop: { x: 0, y: 0, width: 1000, height: 1000 },
    removeBackground: waitInProvider,
  })
  const secondCutout = cutoutPhoto(db, dataDir, {
    photoId: src.id,
    crop: { x: 0, y: 0, width: 1000, height: 1000 },
    removeBackground: waitInProvider,
  })
  await bothEntered
  const concurrentStore = await store(await blank(110, 90).png().toBuffer())
  expect(concurrentStore.width).toBe(110)
  releaseProviders?.()
  expect(await firstCutout).toMatchObject({ transparent: true })
  expect(await secondCutout).toMatchObject({ transparent: true })

  const controller = new AbortController()
  controller.abort()
  await expect(
    cutoutPhoto(db, dataDir, {
      photoId: src.id,
      crop: { x: 0, y: 0, width: 1000, height: 1000 },
      signal: controller.signal,
      removeBackground: async () => fakeCutout,
    })
  ).rejects.toMatchObject({ name: "AbortError" })
})

test.each(["jpeg", "png", "webp", "avif"] as const)(
  "%s is accepted",
  async (format) => {
    const bytes = await blank(200, 100).toFormat(format).toBuffer()
    expect(await store(bytes)).toMatchObject({ width: 200, height: 100 })
  }
)

test("the same file twice is one photo", async () => {
  const bytes = await blank(450, 450).png().toBuffer()
  const [first, second] = await Promise.all([store(bytes), store(bytes)])
  expect(second).toEqual(first)
  expect(await store(bytes)).toEqual(first)
  const rows = await db.select().from(photo)
  expect(rows.filter(({ id }) => id === first.id)).toHaveLength(1)
})

test("photos sent twice at the same moment are all stored", async () => {
  const sizes = Array.from({ length: 12 }, (_, index) => 460 + index)
  const files = await Promise.all(
    sizes.map((size) => blank(size, size).png().toBuffer())
  )
  const stored = await Promise.all(
    files.flatMap((bytes) => [store(bytes), store(bytes)])
  )
  expect(new Set(stored.map(({ id }) => id)).size).toBe(sizes.length)
})

function claimSize(png: Buffer, width: number, height: number) {
  const bytes = Buffer.from(png)
  bytes.writeUInt32BE(width, 16)
  bytes.writeUInt32BE(height, 20)
  bytes.writeUInt32BE(crc32(bytes.subarray(12, 29)), 29)
  return bytes
}

test("a file that is no good photo leaves nothing", async () => {
  const rows = await db.select().from(photo)
  const files = await readdir(dataDir, { recursive: true })
  const png = await blank(300, 300).png().toBuffer()
  const jpeg = await sharp({
    create: {
      width: 800,
      height: 800,
      channels: 3,
      background: "red",
      noise: { type: "gaussian", mean: 128, sigma: 30 },
    },
  })
    .jpeg()
    .toBuffer()
  const heic = Buffer.from("\0\0\0\u0018ftypheic\0\0\0\0mif1heic", "latin1")
  const heicWithAvif = Buffer.from(
    "\0\0\0\u001cftypheic\0\0\0\0mif1heicavif",
    "latin1"
  )
  const mif1WithHeicAndAvif = Buffer.from(
    "\0\0\0\u001cftypmif1\0\0\0\0mif1heicavif",
    "latin1"
  )
  const mp4TrailingAvif = Buffer.from(
    "\0\0\0\u0018ftypisom\0\0\0\0isommp42mdatavif",
    "latin1"
  )
  const mp4SplitAvif = Buffer.from(
    "\0\0\0\u0018ftypisom\0\0\0\0xxavifyy",
    "latin1"
  )
  const answers = await Promise.all(
    [
      Buffer.from("một tệp chữ đổi đuôi thành .jpg"),
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
      Buffer.alloc(0),
      heic,
      heicWithAvif,
      mif1WithHeicAndAvif,
      Buffer.from("\0\0\0\u0018ftypisom\0\0\0\0isommp42", "latin1"),
      mp4TrailingAvif,
      mp4SplitAvif,
      jpeg.subarray(0, jpeg.length / 2),
      Buffer.alloc(25 * 1024 * 1024 + 1, png),
      claimSize(png, 10_001, 10_000),
    ].map((bytes) => storePhoto(db, dataDir, bytes))
  )
  expect(answers).toEqual([
    { error: "unsupported" },
    { error: "unsupported" },
    { error: "unsupported" },
    { error: "heic" },
    { error: "heic" },
    { error: "heic" },
    { error: "unsupported" },
    { error: "unsupported" },
    { error: "unsupported" },
    { error: "broken" },
    { error: "too-large" },
    { error: "too-many-pixels" },
  ])
  expect(await db.select().from(photo)).toEqual(rows)
  expect(await readdir(dataDir, { recursive: true })).toEqual(files)
})

test("uploads accept 8192x6144, reject over 52 MP, and stored larger originals still crop and cut out", async () => {
  const fiftyMp = await blank(8192, 6144)
    .png({ compressionLevel: 1 })
    .toBuffer()
  expect(await store(fiftyMp)).toMatchObject({ width: 8192, height: 6144 })

  const smallPng = await blank(300, 300).png().toBuffer()
  expect(
    await storePhoto(db, dataDir, claimSize(smallPng, 8000, 6501))
  ).toEqual({ error: "too-many-pixels" })

  const storedLarge = await blank(7500, 7000)
    .png({ compressionLevel: 1 })
    .toBuffer()
  expect(await storePhoto(db, dataDir, storedLarge)).toEqual({
    error: "too-many-pixels",
  })

  const cropped = await cropPhoto(storedLarge, {
    x: 100,
    y: 100,
    width: 200,
    height: 200,
  })
  expect(await sharp(cropped).metadata()).toMatchObject({
    format: "png",
    width: 1500,
    height: 1400,
  })

  const existingId = createHash("sha256")
    .update(storedLarge)
    .digest("hex")
    .slice(0, 32)
  await localPhotoStore(dataDir).putOriginal(existingId, storedLarge)
  await db
    .insert(photo)
    .values({
      id: existingId,
      width: 7500,
      height: 7000,
      transparent: false,
    })
    .onConflictDoNothing()
  const fakeCutout = await makeRgbaPng(100, 100, (x, y) =>
    x >= 20 && x < 80 && y >= 10 && y < 90 ? [200, 100, 50, 255] : [0, 0, 0, 0]
  )
  const cutout = await cutoutPhoto(db, dataDir, {
    photoId: existingId,
    crop: { x: 100, y: 100, width: 200, height: 200 },
    removeBackground: async () => fakeCutout,
  })
  expect(cutout).toMatchObject({
    transparent: true,
    width: 100,
    height: 100,
    box: { x: 200, y: 100, width: 600, height: 800 },
  })
}, 60_000)

test("a photo file is known only in a width that its photo was stored in", async () => {
  const id = "c".repeat(32)
  await db
    .insert(photo)
    .values({ id, width: 1000, height: 600, transparent: false })
  const known = (width: number, photoId = id) =>
    isKnownPhoto(db, photoFile(photoId, width))
  expect(await known(400)).toBe(true)
  expect(await known(1000)).toBe(true)
  expect(await known(1200)).toBe(false)
  expect(await known(401)).toBe(false)
  expect(await known(400, "d".repeat(32))).toBe(false)
})
