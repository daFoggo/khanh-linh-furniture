import { readFileSync } from "node:fs"
import { DatabaseSync } from "node:sqlite"

import { expect, test, vi } from "vite-plus/test"

import { check } from "../worker"
import type { Env, World } from "../worker"

const messages: Record<string, string> = JSON.parse(
  readFileSync("apps/web/messages/vi.json", "utf8")
)
const site = "https://shop.example.test/?a&b"
const token = "123:SECRET"
const start = Date.UTC(2027, 0, 1, 7, 32)

type Page = { status: number; body: string } | "no answer"

const home: Page = { status: 200, body: `<h1>${messages.home_heading}</h1>` }
const notOpen: Page = {
  status: 503,
  body: `<title>${messages.not_open_title}</title>`,
}
const tunnelError: Page = { status: 530, body: "error code: 1033" }

function setup() {
  const sqlite = new DatabaseSync(":memory:")
  sqlite.exec(readFileSync("deploy/watch/schema.sql", "utf8"))
  const statement = (sql: string, values: (number | null)[] = []) => ({
    bind: (...next: (number | null)[]) => statement(sql, next),
    first: async () => sqlite.prepare(sql).get(...values) ?? null,
    run: async () => ({
      meta: { changes: Number(sqlite.prepare(sql).run(...values).changes) },
    }),
  })
  const env: Env = {
    DB: { prepare: (sql) => statement(sql) },
    WATCH_URL: site,
    TELEGRAM_BOT_TOKEN: token,
    TELEGRAM_CHAT_ID: "42",
  }
  let time = start
  const web = { pages: [home], tries: 0, telegram: 200, sent: [""] }
  web.sent = []
  const world: World = {
    now: () => time,
    sleep: async (milliseconds) => {
      time += milliseconds
    },
    fetch: async (url, init) => {
      if (url === site) {
        web.tries += 1
        const page = web.pages.length > 1 ? web.pages.shift() : web.pages[0]
        if (page === undefined || page === "no answer") throw new Error(url)
        return new Response(page.body, { status: page.status })
      }
      expect(url).toBe(`https://api.telegram.org/bot${token}/sendMessage`)
      if (web.telegram === 0) throw new Error(url)
      if (web.telegram === 200)
        web.sent.push(typeof init.body === "string" ? init.body : "")
      return new Response("{}", { status: web.telegram })
    },
  }
  const minute = async (...pages: Page[]) => {
    time += 60_000
    web.pages = pages
    web.tries = 0
    await check(env, world)
  }
  return { env, world, web, minute }
}

const texts = (sent: string[]) =>
  sent.map((body) => String(JSON.parse(body).text))

test("the home page and the page of a closed shop are up", async () => {
  const { web, minute } = setup()
  await minute(home)
  expect(web.tries).toBe(1)
  await minute(notOpen)
  expect(web.tries).toBe(1)
  expect(web.sent).toEqual([])
})

test("one good try of three is up", async () => {
  const { web, minute } = setup()
  await minute(tunnelError, "no answer", home)
  expect(web.tries).toBe(3)
  expect(web.sent).toEqual([])
})

test.each([
  ["a tunnel error", tunnelError],
  ["no answer", "no answer" as const],
  ["another page", { status: 200, body: "<h1>Domain for sale</h1>" }],
  ["the resting page", { status: 503, body: "<h1>Web đang tạm nghỉ</h1>" }],
])("%s three times is down, told once", async (_, page) => {
  const { web, minute } = setup()
  await minute(page)
  await minute(page)
  expect(web.sent).toHaveLength(1)
  expect(JSON.parse(web.sent[0] ?? "")).toMatchObject({
    chat_id: "42",
    parse_mode: "HTML",
  })
  expect(texts(web.sent)[0]).toContain("?a&amp;b")
})

test("the way back is told once, with how long it was down", async () => {
  const { web, minute } = setup()
  await minute(tunnelError)
  await minute(tunnelError)
  await minute(home)
  await minute(home)
  expect(texts(web.sent)).toEqual([
    expect.stringContaining("Từ 14:33"),
    expect.stringContaining("Hỏng trong 2 phút 20 giây."),
  ])
})

test("a message that Telegram did not take is sent in the next minute", async () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {})
  const { web, minute } = setup()
  web.telegram = 429
  await minute(tunnelError)
  web.telegram = 0
  await minute(tunnelError)
  web.telegram = 200
  await minute(tunnelError)
  web.telegram = 500
  await minute(home)
  web.telegram = 200
  await minute(home)
  expect(texts(web.sent)).toEqual([
    expect.stringContaining("Từ 14:33"),
    expect.stringContaining("Hỏng trong 4 phút"),
  ])
  expect(error).toHaveBeenCalled()
  expect(JSON.stringify(error.mock.calls)).not.toContain("SECRET")
  error.mockRestore()
})

test("a short fault that was never told leaves nothing behind", async () => {
  vi.spyOn(console, "error").mockImplementationOnce(() => {})
  const { web, minute } = setup()
  web.telegram = 500
  await minute(tunnelError)
  web.telegram = 200
  await minute(home)
  await minute(tunnelError)
  expect(texts(web.sent)).toEqual([expect.stringContaining("Từ 14:35")])
})

test("two runs at once send one message", async () => {
  const { env, world, web } = setup()
  web.pages = [tunnelError]
  await Promise.all([check(env, world), check(env, world)])
  expect(web.sent).toHaveLength(1)
})

test("three tries that never answer are over within 40 seconds", async () => {
  vi.spyOn(console, "error").mockImplementationOnce(() => {})
  const limits = vi.spyOn(AbortSignal, "timeout")
  const { env, world, web } = setup()
  web.pages = ["no answer"]
  web.telegram = 500
  await check(env, world)
  const [first = 0, second = 0, third = 0] = limits.mock.calls.map(([ms]) => ms)
  expect(web.tries).toBe(3)
  expect(world.now() - start + first + second + third).toBeLessThanOrEqual(
    40_000
  )
  limits.mockRestore()
})
