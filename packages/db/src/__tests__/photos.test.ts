import { mkdtemp, readdir, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { crc32 } from "node:zlib"

import sharp from "sharp"
import { afterAll, beforeAll, expect, test } from "vite-plus/test"

import type { Db } from "../client.server.ts"
import {
  isPhotoFile,
  photoFile,
  photoUrl,
  photoWidths,
} from "../photo-sizes.ts"
import { storePhoto } from "../photos.server.ts"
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

test("a cut-out photo stays transparent", async () => {
  const stored = await store(await blank(500, 500, 0).png().toBuffer())
  expect(stored.transparent).toBe(true)
  expect((await sharp(await small(stored.id, 400)).stats()).isOpaque).toBe(
    false
  )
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
