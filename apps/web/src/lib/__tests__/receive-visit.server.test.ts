import { createDb, type Db } from "@workspace/db/client"
import { createProduct } from "@workspace/db/products"
import { category, photo, visit } from "@workspace/db/schema"
import { createTestDb } from "@workspace/db/testing"
import { maxVisitsPerDay } from "@workspace/db/visits"
import {
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  test,
  vi,
} from "vite-plus/test"

import { createVisitHandler } from "../receive-visit.server"

const iPhone =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1"
const output = vi.spyOn(console, "error").mockReturnValue()
const view = { kind: "view", path: "/" }

let db: Db
let admin: Db
let address: string | undefined
let isSignedIn: boolean
let receive: ReturnType<typeof createVisitHandler>
const start = (on: Db = db) =>
  createVisitHandler({
    db: on,
    ownHost: "shop.test",
    readAddress: () => address,
    isSignedIn: async () => isSignedIn,
  })

beforeAll(async () => {
  ;({ db, admin } = await createTestDb())
  const photoId = "a".repeat(32)
  await admin
    .insert(photo)
    .values({ id: photoId, width: 1, height: 1, transparent: true })
  const [kind] = await admin.select().from(category).limit(1)
  for (const [slug, publish] of [
    ["sofa-an", true],
    ["mon-nhap", false],
  ] as const)
    // oxlint-disable-next-line no-await-in-loop -- the ids follow this order
    await createProduct(
      db,
      {
        slug,
        name: slug,
        categoryId: kind?.id ?? 0,
        material: "Gỗ",
        description: "",
        specs: [],
        customSize: false,
        bestSeller: false,
        wide: false,
        hanging: false,
        tileScale: 100,
        colours: [],
        sizes: [{ name: "Một cỡ", width: 1, depth: 1, height: 1 }],
        variants: [
          {
            colour: null,
            size: "Một cỡ",
            price: 1000,
            stock: { state: "in-stock" },
          },
        ],
        photos: [
          {
            photoId,
            colour: null,
            role: "main",
            alt: slug,
            focusX: 50,
            focusY: 50,
            box: { x: 0, y: 0, width: 1, height: 1 },
          },
        ],
      },
      { userId: null, publish }
    )
})
beforeEach(async () => {
  await admin.$client.query("truncate visit")
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-02T03:00:30Z") })
  address = "203.0.113.7"
  isSignedIn = false
  receive = start()
})
afterEach(() => {
  vi.useRealTimers()
  output.mockClear()
})

const send = async (body: unknown, headers: Record<string, string> = {}) => {
  const response = await receive(
    new Request("https://shop.test/api/visit", {
      method: "POST",
      headers: {
        "Sec-Fetch-Site": "same-origin",
        "User-Agent": iPhone,
        ...headers,
      },
      body: typeof body === "string" ? body : JSON.stringify(body),
    })
  )
  expect(await response.text()).toBe("")
  return response.status
}
const rows = () => db.select().from(visit)
const fill = (count: number) =>
  db.$client.query(
    `insert into visit (at, visitor, kind, path, products, device)
    select timestamptz '2027-01-02T01:00:00Z', n, 'view', '/', '{}', 'phone' from generate_series(1, $1::int) n`,
    [count]
  )

test("a page, a product, a quick look and a question become one row each", async () => {
  await send({ ...view, source: "www.facebook.com", utmSource: " zalo " })
  await send({ kind: "view", path: "/san-pham/sofa-an", source: "shop.test" })
  await send({ kind: "quick", path: "/san-pham/sofa-an", products: "9" })
  await send({ kind: "view", path: "/san-pham/mon-nhap" })
  await send({ kind: "zalo", path: "/theo-phong/a", products: "4,5,4" })
  await send({ kind: "zalo", path: "/" })
  const found = await rows()
  expect(
    found.map(({ kind, path, products }) => [kind, path, products])
  ).toEqual([
    ["view", "/", []],
    ["view", "/san-pham/sofa-an", [1]],
    ["quick", "/san-pham/sofa-an", [1]],
    ["view", "/san-pham/mon-nhap", []],
    ["zalo", "/theo-phong/a", [4, 5]],
    ["zalo", "/", []],
  ])
  expect(found[0]).toMatchObject({
    device: "phone",
    source: "www.facebook.com",
    utmSource: "zalo",
    utmCampaign: null,
  })
  expect(found[1]?.source).toBeNull()
  expect(new Set(found.map(({ visitor }) => visitor)).size).toBe(1)
})

test.each([
  ["phone", iPhone],
  [
    "phone",
    "Mozilla/5.0 (Linux; Android 14; CUBOT X70) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36 Zalo android/12120",
  ],
  [
    "tablet",
    "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36",
  ],
  [
    "desktop",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36",
  ],
])("a %s is told by its browser: %s", async (device, browser) => {
  await send(view, { "User-Agent": browser })
  expect(await rows()).toMatchObject([{ device }])
})

test.each([
  "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
  "facebookexternalhit/1.1",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/150.0.0.0 Safari/537.36",
  "curl/8.9",
  "",
])("a machine is not counted: %s", async (browser) => {
  expect(await send(view, { "User-Agent": browser })).toBe(204)
  expect(await rows()).toEqual([])
})

test("somebody signed in is not counted", async () => {
  isSignedIn = true
  expect(await send(view)).toBe(204)
  expect(await rows()).toEqual([])
})

test.each([
  [403, view, { "Sec-Fetch-Site": "cross-site" }],
  [413, { ...view, utmSource: "x".repeat(2048) }, {}],
  [400, "text", {}],
  [400, "", {}],
  [400, { ...view, kind: "buy" }, {}],
  [400, { ...view, path: "/a?q=1" }, {}],
  [400, { ...view, path: "//\0" }, {}],
  [400, { ...view, path: "https://evil.test/" }, {}],
  [400, { ...view, products: "1,x" }, {}],
  [400, { ...view, products: "9999999999" }, {}],
])("answers %d and writes nothing: %j", async (status, body, headers) => {
  expect(await send(body, headers)).toBe(status)
  expect(await rows()).toEqual([])
})

test("text from the address is cut, and a null byte does not break the row", async () => {
  await send({ ...view, utmSource: `\0${"x".repeat(150)}`, utmCampaign: "\0" })
  expect(await rows()).toMatchObject([
    { utmSource: "x".repeat(100), utmCampaign: null },
  ])
})

test("an address adds 60 rows in a minute, and IPv6 counts by /64", async () => {
  address = "2001:db8::1"
  await Promise.all(Array.from({ length: 60 }, () => send(view)))
  address = "2001:db8::2"
  expect(await send(view)).toBe(204)
  expect(await rows()).toHaveLength(60)
  address = "2001:db8:0:1::1"
  await send(view)
  expect(await rows()).toHaveLength(61)
  address = "2001:db8::2"
  vi.setSystemTime(new Date("2027-01-02T03:01:00Z"))
  await send(view)
  expect(await rows()).toHaveLength(62)
})

test("an address adds 2,000 rows in a day", async () => {
  for (let minute = 0; minute < 34; minute += 1) {
    vi.setSystemTime(Date.UTC(2027, 0, 2, 3, minute))
    // oxlint-disable-next-line no-await-in-loop -- each minute has its own limit
    await Promise.all(Array.from({ length: 60 }, () => send(view)))
  }
  expect(await rows()).toHaveLength(2000)
  vi.setSystemTime(new Date("2027-01-02T17:00:00Z"))
  await send(view)
  expect(await rows()).toHaveLength(2001)
})

test("the site stops at 50,000 rows in a day, also after a restart, and goes on the next day", async () => {
  await fill(maxVisitsPerDay - 1)
  await Promise.all([send(view), send(view), send(view)])
  expect(await rows()).toHaveLength(maxVisitsPerDay)
  receive = start()
  vi.setSystemTime(new Date("2027-01-02T03:05:00Z"))
  expect(await send(view)).toBe(204)
  expect(await rows()).toHaveLength(maxVisitsPerDay)
  vi.setSystemTime(new Date("2027-01-02T17:00:00Z"))
  await send(view)
  expect(await rows()).toHaveLength(maxVisitsPerDay + 1)
})

test("a database that is down is logged without the address, and the visitor hears nothing", async () => {
  const down = createDb("postgres://nobody@localhost:1/none")
  receive = start(down)
  expect(await send(view)).toBe(204)
  expect(output).toHaveBeenCalledOnce()
  expect(JSON.stringify(output.mock.calls)).not.toContain("203.0.113.7")
  await down.$client.end()
})
