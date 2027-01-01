import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { afterAll, beforeAll, expect, test, vi } from "vite-plus/test"

import { localPhotoStore, type PhotoStore } from "@workspace/db/photo-store"
import { servePhoto } from "../serve-photo.server"

const id = "0123456789abcdef0123456789abcdef"
const validFile = `${id}-400.webp`
const webpBytes = Buffer.from("RIFF\u0004\u0000\u0000\u0000WEBP", "latin1")

const address = `https://shop.example/anh/${validFile}`

const noDatabase = () => Promise.reject(new Error("no database"))
const inTable = () => Promise.resolve(true)

let dataDir: string
let store: PhotoStore

beforeAll(async () => {
  dataDir = await mkdtemp(join(tmpdir(), "serve-photo-"))
  store = localPhotoStore(dataDir)
  await mkdir(join(dataDir, "photos"), { recursive: true })
  await mkdir(join(dataDir, "originals"), { recursive: true })
  await writeFile(join(dataDir, "photos", validFile), webpBytes)
  await writeFile(join(dataDir, "originals", id), Buffer.from("secret-exif"))
})

afterAll(() => rm(dataDir, { recursive: true }))

test("serves a resized webp with immutable caching on GET and HEAD", async () => {
  const get = await servePhoto(store, validFile, "GET", address, inTable)
  expect(get.status).toBe(200)
  expect(get.headers.get("Content-Type")).toBe("image/webp")
  expect(get.headers.get("Cache-Control")).toBe(
    "public, max-age=31536000, immutable"
  )
  expect(get.headers.get("Content-Length")).toBe(String(webpBytes.byteLength))
  expect(Buffer.from(await get.arrayBuffer())).toEqual(webpBytes)

  const head = await servePhoto(store, validFile, "HEAD", address, inTable)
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
  expect(
    (await servePhoto(store, missing, "GET", address, inTable)).status
  ).toBe(404)
  expect(
    (await servePhoto(store, missing, "HEAD", address, inTable)).status
  ).toBe(404)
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
])("answers 404 for %j without asking the store", async (badName) => {
  const readPhoto = vi.fn<PhotoStore["readPhoto"]>()
  const statPhoto = vi.fn<PhotoStore["statPhoto"]>()
  const closed = { ...store, readPhoto, statPhoto }
  const response = await servePhoto(closed, badName, "GET", address, inTable)
  expect(
    (await servePhoto(closed, badName, "HEAD", address, inTable)).status
  ).toBe(404)
  expect(response.status).toBe(404)
  expect(response.headers.get("Cache-Control")).toBeNull()
  expect(readPhoto).not.toHaveBeenCalled()
  expect(statPhoto).not.toHaveBeenCalled()
})

test.each(["?", "?a=1", "?v=2&w=3"])(
  "answers 404 for a photo address that ends in %j, without asking the store",
  async (query) => {
    const readPhoto = vi.fn<PhotoStore["readPhoto"]>()
    const statPhoto = vi.fn<PhotoStore["statPhoto"]>()
    const closed = { ...store, readPhoto, statPhoto }
    const url = `https://shop.example/anh/${validFile}${query}`
    for (const method of ["GET", "HEAD"] as const) {
      // oxlint-disable-next-line no-await-in-loop -- one method after the other
      const response = await servePhoto(closed, validFile, method, url, inTable)
      expect(response.status).toBe(404)
      expect(response.headers.get("Cache-Control")).toBeNull()
    }
    expect(readPhoto).not.toHaveBeenCalled()
    expect(statPhoto).not.toHaveBeenCalled()
  }
)

test("a store that fails gives no answer that a browser could keep", async () => {
  const down = new Error("storage is down")
  const broken = {
    ...store,
    readPhoto: () => Promise.reject(down),
    statPhoto: () => Promise.reject(down),
  }
  await expect(
    servePhoto(broken, validFile, "GET", address, inTable)
  ).rejects.toThrow("storage is down")
  await expect(
    servePhoto(broken, validFile, "HEAD", address, inTable)
  ).rejects.toThrow("storage is down")
})

test("a photo that the table does not know is a 404 without asking the store", async () => {
  const readPhoto = vi.fn<PhotoStore["readPhoto"]>()
  const statPhoto = vi.fn<PhotoStore["statPhoto"]>()
  const closed = { ...store, readPhoto, statPhoto }
  const isKnown = vi.fn<(file: string) => Promise<boolean>>(() =>
    Promise.resolve(false)
  )
  for (const method of ["GET", "HEAD"] as const) {
    // oxlint-disable-next-line no-await-in-loop -- one method after the other
    const response = await servePhoto(
      closed,
      validFile,
      method,
      address,
      isKnown
    )
    expect(response.status).toBe(404)
    expect(response.headers.get("Cache-Control")).toBeNull()
  }
  expect(isKnown).toHaveBeenCalledWith(validFile)
  expect(readPhoto).not.toHaveBeenCalled()
  expect(statPhoto).not.toHaveBeenCalled()
})

test("a photo still comes when the table cannot be read", async () => {
  const get = await servePhoto(store, validFile, "GET", address, noDatabase)
  expect(get.status).toBe(200)
})
