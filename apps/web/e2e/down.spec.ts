import { connect, createServer } from "node:net"
import type { Server, Socket } from "node:net"

import { expect, test } from "@playwright/test"

import { databaseHost, databasePort } from "./helpers/database"
import { notOpenLog, originOf, ports } from "./helpers/ports"
import { readLog } from "./helpers/server-log"
import { breakSettingOfClosedShop } from "./helpers/shop"
import { signIn } from "./helpers/sign-in"

function layLine() {
  const sockets = new Set<Socket>()
  const join = (visitor: Socket) => {
    const database = connect(databasePort, databaseHost)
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
        server = createServer(join).listen(ports.cutLine, "127.0.0.1", resolve)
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
  const retry = page.getByRole("link", { name: "Thử lại" })
  const line = layLine()
  await line.connect()
  try {
    expect((await page.goto(web))?.status()).toBe(200)
    await expect(heading).toHaveText("Nội thất có sẵn, giao và lắp tận nhà")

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
    await expect(heading).toHaveText("Nội thất có sẵn, giao và lắp tận nhà")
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
  await expect(page.getByRole("link", { name: "Thử lại" })).toBeVisible()
  expect((await page.request.get(`${notOpen}/sitemap.xml`)).status()).toBe(503)

  await page.goto(`${notOpen}/login?redirect=/`)
  await signIn(page, "chu")
  await expect(page).toHaveURL(`${notOpen}/`)
  await page.goto(`${originOf("dashboardNotOpen")}/dashboard/`)
  await expect(heading).toHaveText("Chào chu")
})

test("a setting that is stored wrong closes the shop, and the log names it", async ({
  page,
}) => {
  const wrong = "not an address"
  const restore = await breakSettingOfClosedShop("seller", { email: wrong })
  try {
    const response = await page.goto(originOf("webNotOpen"))
    expect(response?.status()).toBe(503)
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Shop chưa mở web"
    )
    const id = response?.headers()["x-request-id"]
    const lines = async () =>
      (await readLog(notOpenLog)).filter(({ requestId }) => requestId === id)
    await expect.poll(lines).toMatchObject([
      {
        status: 503,
        cause: "Error: Settings missing or not valid: seller",
      },
    ])
    expect(JSON.stringify(await lines())).not.toContain(wrong)
  } finally {
    await restore()
  }
})

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  test("a shop that rests can be tried again at the same address", async ({
    page,
  }) => {
    const heading = page.getByRole("heading", { level: 1 })
    const address = `${originOf("webWithoutDatabase")}/danh-muc?mau=den`
    expect((await page.goto(address))?.status()).toBe(503)
    await expect(heading).toHaveText("Web đang tạm nghỉ")
    await expect(page).toHaveTitle("Web đang tạm nghỉ")
    const again = page.waitForResponse(address)
    await page.getByRole("link", { name: "Thử lại" }).click()
    expect((await again).status()).toBe(503)
    await expect(page).toHaveURL(address)
    await expect(heading).toHaveText("Web đang tạm nghỉ")
  })
})
