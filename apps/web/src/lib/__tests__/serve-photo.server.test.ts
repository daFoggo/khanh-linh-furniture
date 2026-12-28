import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { afterAll, beforeAll, expect, test, vi } from "vite-plus/test"

import { servePhoto } from "../serve-photo.server"

const id = "0123456789abcdef0123456789abcdef"
const validFile = `${id}-400.webp`
const webpBytes = Buffer.from("RIFF\u0004\u0000\u0000\u0000WEBP", "latin1")

let dataDir: string

beforeAll(async () => {
  dataDir = await mkdtemp(join(tmpdir(), "serve-photo-"))
  await mkdir(join(dataDir, "photos"), { recursive: true })
  await mkdir(join(dataDir, "originals"), { recursive: true })
  await writeFile(join(dataDir, "photos", validFile), webpBytes)
  await writeFile(join(dataDir, "originals", id), Buffer.from("secret-exif"))
})

afterAll(() => rm(dataDir, { recursive: true }))

test("serves a resized webp with immutable caching on GET and HEAD", async () => {
  const get = await servePhoto(dataDir, validFile, "GET")
  expect(get.status).toBe(200)
  expect(get.headers.get("Content-Type")).toBe("image/webp")
  expect(get.headers.get("Cache-Control")).toBe(
    "public, max-age=31536000, immutable"
  )
  expect(get.headers.get("Content-Length")).toBe(String(webpBytes.byteLength))
  expect(Buffer.from(await get.arrayBuffer())).toEqual(webpBytes)

  const head = await servePhoto(dataDir, validFile, "HEAD")
  expect(head.status).toBe(200)
  expect(head.headers.get("Content-Type")).toBe("image/webp")
  expect(head.headers.get("Cache-Control")).toBe(
    "public, max-age=31536000, immutable"
  )
  expect(head.headers.get("Content-Length")).toBe(String(webpBytes.byteLength))
  expect(await head.text()).toBe("")
})

test("answers 404 for a valid name whose file does not exist", async () => {
  const missing = `${id}-1200.webp`
  expect((await servePhoto(dataDir, missing, "GET")).status).toBe(404)
  expect((await servePhoto(dataDir, missing, "HEAD")).status).toBe(404)
})

test.each([
  id,
  `../originals/${id}`,
  `..%2foriginals%2f${id}`,
  `..%2F..%2Fetc%2Fpasswd`,
  `${id}-0.webp`,
  `${id}-0400.webp`,
  `${id}-2401.webp`,
  `${id}-400.jpg`,
  `${id}-400.webp.bak`,
  `${id.toUpperCase()}-400.webp`,
  `${id.slice(0, 31)}-400.webp`,
  "",
])("answers 404 for %j without touching the disk", async (badName) => {
  const read = vi.fn<() => never>(() => {
    throw new Error("disk should not be touched")
  })
  const response = await servePhoto(dataDir, badName, "GET", {
    readFile: read,
    stat: read,
  })
  expect(response.status).toBe(404)
  expect(response.headers.get("Cache-Control")).toBeNull()
  expect(read).not.toHaveBeenCalled()
})
