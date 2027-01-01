import { readFileSync } from "node:fs"
import { join } from "node:path"

import { expect, test } from "@playwright/test"
import { createDb } from "@workspace/db/client"
import { changeUser, listUsers } from "@workspace/db/users"

import { appUrl } from "./helpers/database"
import { newPerson } from "./helpers/people"
import { originOf } from "./helpers/ports"
import { openAs } from "./helpers/sign-in"

const samplePhoto = readFileSync(
  join(import.meta.dirname, "../../../prototype/design/img/c-ban-tra-tron.webp")
)

const immutable = "public, max-age=31536000, immutable"

test("staff uploads a real photo through web and anyone can read the resized webp, never the original", async ({
  page,
  request,
}) => {
  await openAs(page, "lan", "/dashboard/")

  const upload = await page.evaluate(async (bytes) => {
    const response = await fetch("/dashboard/api/photos", {
      method: "POST",
      body: new Uint8Array(bytes),
    })
    return {
      status: response.status,
      cache: response.headers.get("cache-control"),
      body: await response.json(),
    }
  }, Array.from(samplePhoto))

  expect(upload.status).toBe(201)
  expect(upload.cache).toBe("private, no-store")
  expect(upload.body).toEqual({
    id: expect.stringMatching(/^[0-9a-f]{32}$/),
    width: 720,
    height: 720,
    transparent: true,
    box: { x: 59, y: 283, width: 882, height: 617 },
  })
  const id: string = upload.body.id

  const signedInView = await page.evaluate(async (path) => {
    const response = await fetch(path)
    return {
      status: response.status,
      type: response.headers.get("content-type"),
      cache: response.headers.get("cache-control"),
    }
  }, `/anh/${id}-400.webp`)
  expect(signedInView).toEqual({
    status: 200,
    type: "image/webp",
    cache: immutable,
  })

  const guestGet = await request.get(`/anh/${id}-400.webp`)
  expect(guestGet.status()).toBe(200)
  expect(guestGet.headers()["content-type"]).toBe("image/webp")
  expect(guestGet.headers()["cache-control"]).toBe(immutable)
  const webp = await guestGet.body()
  expect(webp.subarray(0, 4).toString("latin1")).toBe("RIFF")
  expect(webp.subarray(8, 12).toString("latin1")).toBe("WEBP")

  const guestHead = await request.head(`/anh/${id}-400.webp`)
  expect(guestHead.status()).toBe(200)
  expect(guestHead.headers()["content-type"]).toBe("image/webp")
  expect(guestHead.headers()["cache-control"]).toBe(immutable)
  expect(Number(guestHead.headers()["content-length"])).toBe(webp.byteLength)

  for (const badPath of [
    `/anh/${id}`,
    `/anh/..%2foriginals%2f${id}`,
    `/anh/..%2F..%2Fetc%2Fpasswd`,
    `/anh/${id}-0.webp`,
    `/anh/${id}-2401.webp`,
    `/anh/${id}-1200.webp`,
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- checking each invalid path
    const response = await request.get(badPath)
    expect(response.status(), badPath).toBe(404)
  }
})

test("a guest and a locked account get 401 signed_out without a redirect", async ({
  page,
  request,
  baseURL,
}) => {
  const guest = await request.post("/dashboard/api/photos", {
    headers: { Origin: baseURL ?? "" },
    data: samplePhoto,
    maxRedirects: 0,
  })
  expect(guest.status()).toBe(401)
  expect(await guest.json()).toEqual({ code: "signed_out" })

  const name = await newPerson("staff", "photo")
  await openAs(page, name, "/dashboard/")

  const db = createDb(appUrl)
  try {
    const person = (await listUsers(db)).find(
      ({ email }) => email === `${name}@example.test`
    )
    if (!person) throw new Error("created person missing")
    await changeUser(db, person.id, { isDisabled: true })
  } finally {
    await db.$client.end()
  }

  const locked = await page.evaluate(async (bytes) => {
    const response = await fetch("/dashboard/api/photos", {
      method: "POST",
      body: new Uint8Array(bytes),
      redirect: "manual",
    })
    return { status: response.status, body: await response.json() }
  }, Array.from(samplePhoto))
  expect(locked).toEqual({ status: 401, body: { code: "signed_out" } })
})

test("another origin cannot POST a photo with a staff session cookie", async ({
  page,
  context,
  request,
}) => {
  await openAs(page, "lan", "/dashboard/")
  const cookie = (await context.cookies())
    .map(({ name, value }) => `${name}=${value}`)
    .join("; ")

  const crossOrigin = await request.post("/dashboard/api/photos", {
    headers: { Cookie: cookie, Origin: "https://evil.test" },
    data: samplePhoto,
  })
  expect(crossOrigin.status()).toBe(403)

  const crossSite = await request.post("/dashboard/api/photos", {
    headers: { Cookie: cookie, "Sec-Fetch-Site": "cross-site" },
    data: samplePhoto,
  })
  expect(crossSite.status()).toBe(403)
})

test("unusable photos get 422 with their code, and a missing database gets 503", async ({
  page,
  request,
  baseURL,
}) => {
  await openAs(page, "lan", "/dashboard/")

  const text = await page.evaluate(async () => {
    const response = await fetch("/dashboard/api/photos", {
      method: "POST",
      body: "not a photo",
    })
    return { status: response.status, body: await response.json() }
  })
  expect(text).toEqual({ status: 422, body: { code: "unsupported" } })

  const heic = await page.evaluate(async () => {
    const bytes = new TextEncoder().encode(
      "\0\0\0\u0018ftypheic\0\0\0\0mif1heic"
    )
    const response = await fetch("/dashboard/api/photos", {
      method: "POST",
      body: bytes,
    })
    return { status: response.status, body: await response.json() }
  })
  expect(heic).toEqual({ status: 422, body: { code: "heic" } })

  const down = await request.post(
    `${originOf("dashboardWithoutDatabase")}/dashboard/api/photos`,
    {
      headers: {
        Origin: baseURL ?? "",
        Cookie: "session=any-token",
      },
      data: samplePhoto,
    }
  )
  expect(down.status()).toBe(503)
  expect(await down.json()).toEqual({ code: "unavailable" })
})

test("an oversized upload through web is refused with 413 too_large", async ({
  page,
  context,
  request,
  baseURL,
}) => {
  await openAs(page, "lan", "/dashboard/")
  const cookie = (await context.cookies())
    .map(({ name, value }) => `${name}=${value}`)
    .join("; ")

  const response = await request.post("/dashboard/api/photos", {
    headers: { Cookie: cookie, Origin: baseURL ?? "" },
    data: Buffer.alloc(26 * 1024 * 1024),
  })
  expect(response.status()).toBe(413)
  expect(await response.json()).toEqual({ code: "too_large" })
})
