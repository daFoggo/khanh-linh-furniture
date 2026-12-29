import { connect, createServer } from "node:net"
import type { Server, Socket } from "node:net"

import { expect, test } from "@playwright/test"

import { databasePort } from "./helpers/database"
import { originOf, ports } from "./helpers/ports"
import { signIn } from "./helpers/sign-in"

function layLine() {
  const sockets = new Set<Socket>()
  const join = (visitor: Socket) => {
    const database = connect(databasePort, "localhost")
    for (const [socket, other] of [
      [visitor, database],
      [database, visitor],
    ] as const) {
      sockets.add(socket)
      socket.on("error", () => other.destroy())
      socket.on("close", () => other.destroy())
      socket.pipe(other)
    }
  }
  let server: Server | undefined
  return {
    connect: () =>
      new Promise<void>((resolve) => {
        server = createServer(join).listen(ports.cutLine, "localhost", resolve)
      }),
    cut: () =>
      new Promise<void>((resolve) => {
        if (server) server.close(() => resolve())
        else resolve()
        for (const socket of sockets) socket.destroy()
        sockets.clear()
      }),
  }
}

const web = originOf("webOnCutLine")

test("the web rests while the database is away, and comes back by itself", async ({
  page,
}) => {
  const heading = page.getByRole("heading", { level: 1 })
  const retry = page.getByRole("button", { name: "Thử lại" })
  const line = layLine()
  await line.connect()
  try {
    expect((await page.goto(web))?.status()).toBe(200)
    await expect(heading).toHaveText("Nội thất cho nhà bạn")

    await line.cut()
    for (const path of ["/", "/danh-muc", "/missing"]) {
      // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
      const response = await page.goto(web + path)
      expect(response?.status(), path).toBe(503)
      // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
      await expect(heading).toHaveText("Web đang tạm nghỉ")
    }
    expect((await page.request.get(`${web}/sitemap.xml`)).status()).toBe(503)
    expect((await page.goto(`${web}/login`))?.status()).toBe(200)
    await page.goto(web)
    await retry.click()
    await expect(heading).toHaveText("Web đang tạm nghỉ")

    await line.connect()
    await retry.click()
    await expect(heading).toHaveText("Nội thất cho nhà bạn")
    expect((await page.reload())?.status()).toBe(200)
  } finally {
    await line.cut()
  }
})

test("before the owner fills in the settings only staff get in", async ({
  page,
}) => {
  const notOpen = originOf("webNotOpen")
  const heading = page.getByRole("heading", { level: 1 })
  const response = await page.goto(notOpen)
  expect(response?.status()).toBe(503)
  await expect(heading).toHaveText("Shop chưa mở web")
  await expect(page).toHaveTitle("Shop chưa mở web")
  await expect(page.getByRole("button", { name: "Thử lại" })).toBeEnabled()
  expect((await page.request.get(`${notOpen}/sitemap.xml`)).status()).toBe(503)

  await page.goto(`${notOpen}/login?redirect=/`)
  await signIn(page, "chu")
  await expect(page).toHaveURL(`${notOpen}/`)
  await page.goto(`${originOf("dashboardNotOpen")}/dashboard/`)
  await expect(heading).toHaveText("Chào chu")
})
