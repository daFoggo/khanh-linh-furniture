import { sql } from "drizzle-orm"
import { afterEach, beforeAll, beforeEach, expect, test } from "vite-plus/test"

import { createDb, type Db } from "../client.server.ts"
import { createProduct } from "../products.server.ts"
import {
  category,
  post,
  room,
  visit,
  visitDay,
  visitSalt,
} from "../schema.server.ts"
import {
  addVisit,
  countVisitsToday,
  countWatching,
  maxVisitsPerDay,
  pruneVisits,
  readVisits,
} from "../visits.server.ts"
import { prepareSample, sampleProduct } from "./sample.ts"
import { createTestDb } from "./test-db.ts"

type Row = Parameters<typeof addVisit>[1]

const at = (time: string) => new Date(`${time}+07:00`)
const lan = { address: "203.0.113.7", browser: "Firefox của Lan" }
const minh = { address: "203.0.113.8", browser: "Safari của Minh" }
const add = (db: Db, time: string, row: Partial<Row> = {}) =>
  addVisit(
    db,
    { ...lan, kind: "view", path: "/", products: [], device: "phone", ...row },
    at(time)
  )

async function addAll(db: Db, rows: [string, Partial<Row>?][]) {
  for (const [time, row] of rows) await add(db, time, row) // oxlint-disable-line no-await-in-loop -- the salt of a day goes when the next one begins
}

let url = ""
let admin: Db
let db: Db

beforeAll(async () => {
  const databases = await createTestDb()
  admin = databases.admin
  const first = sampleProduct(await prepareSample(admin))
  for (const slug of ["sofa-an", "sofa-binh"])
    // oxlint-disable-next-line no-await-in-loop -- the ids follow this order
    await createProduct(
      databases.db,
      { ...first, slug, name: slug },
      { userId: null, publish: true }
    )
  url = databases.db.$client.options.connectionString ?? ""
})
beforeEach(async () => {
  await admin.$client.query("truncate visit, visit_salt, visit_day")
  db = createDb(url)
})
afterEach(() => db.$client.end())

const none = { visitors: 0, views: 0, asks: 0 }

test("no column holds the address or the browser", async () => {
  await add(db, "2027-01-02T10:00:00", {
    source: "facebook.com",
    utmSource: "zalo",
    utmCampaign: "tet",
    products: [3, 3, 4],
  })
  const [row] = await db.select().from(visit)
  expect(row).toEqual({
    at: at("2027-01-02T10:00:00"),
    visitor: expect.any(BigInt),
    kind: "view",
    path: "/",
    products: [3, 4],
    device: "phone",
    source: "facebook.com",
    utmSource: "zalo",
    utmCampaign: "tet",
  })
  await readVisits(db, "week", at("2027-01-03T10:00:00"))
  const { rows } = await admin.$client.query(
    "select visit::text as text from visit union all select visit_salt::text from visit_salt union all select visit_day::text from visit_day"
  )
  expect(rows.length).toBeGreaterThan(2)
  expect(JSON.stringify(rows)).not.toMatch(/203\.0\.113|Firefox|Lan/)
})

test("a person keeps one code for a day in Vietnam, and has another one the next day", async () => {
  await addAll(db, [
    ["2027-01-02T00:00:00"],
    ["2027-01-02T12:00:00", minh],
    ["2027-01-02T23:59:59"],
    ["2027-01-03T00:00:00"],
  ])
  const rows = await db.select().from(visit).orderBy(visit.at)
  const [first, other, last, nextDay] = rows.map(({ visitor }) => visitor)
  expect(last).toBe(first)
  expect(other).not.toBe(first)
  expect(nextDay).not.toBe(first)
  const salts = await db.select({ day: visitSalt.day }).from(visitSalt)
  expect(salts).toEqual([{ day: "2027-01-03" }])
})

test("requests at the first second of a day share one salt, in two servers too", async () => {
  await add(db, "2027-01-01T23:00:00")
  const second = createDb(url)
  await Promise.all(
    [db, second, db, second, db].map((server) =>
      add(server, "2027-01-02T00:00:00")
    )
  )
  await second.$client.end()
  const rows = await db
    .selectDistinct({ visitor: visit.visitor })
    .from(visit)
    .where(sql`${visit.at} >= ${at("2027-01-02T00:00:00")}`)
  expect(rows).toHaveLength(1)
  expect(await db.select().from(visitSalt)).toHaveLength(1)
})

test("an empty shop reads as nothing, in every range", async () => {
  const now = at("2027-01-02T09:30:00")
  const [today, week, month, year] = await Promise.all(
    (["today", "week", "month", "year"] as const).map((range) =>
      readVisits(db, range, now)
    )
  )
  expect(today).toEqual({
    total: none,
    before: undefined,
    chart: Array.from({ length: 10 }, (_, hour) => ({
      at: `2027-01-02T0${hour}:00`,
      ...none,
    })),
    pages: [],
    products: [],
    sources: [],
    devices: [],
    funnel: { visited: 0, viewed: 0, asked: 0 },
    isFull: false,
  })
  expect(week?.chart.map((slot) => slot.at)).toEqual([
    "2026-12-27",
    "2026-12-28",
    "2026-12-29",
    "2026-12-30",
    "2026-12-31",
    "2027-01-01",
    "2027-01-02",
  ])
  expect(month?.chart).toHaveLength(30)
  expect(year?.chart.map((slot) => slot.at)).toEqual([
    "2026-02",
    "2026-03",
    "2026-04",
    "2026-05",
    "2026-06",
    "2026-07",
    "2026-08",
    "2026-09",
    "2026-10",
    "2026-11",
    "2026-12",
    "2027-01",
  ])
  expect(year?.before).toBeUndefined()
  expect(await countWatching(db, now)).toBe(0)
})

test("today ends at midnight in Vietnam, and is compared with yesterday up to the same time", async () => {
  await addAll(db, [
    ["2027-01-01T00:00:00"],
    ["2027-01-01T09:29:59", { kind: "zalo" }],
    ["2027-01-01T09:30:00", minh],
    ["2027-01-01T23:59:59", minh],
    ["2027-01-02T00:00:00"],
    ["2027-01-02T09:10:00"],
    ["2027-01-02T09:20:00", minh],
  ])
  const today = await readVisits(db, "today", at("2027-01-02T09:30:00"))
  expect(today.total).toEqual({ visitors: 2, views: 3, asks: 0 })
  expect(today.before).toEqual({ visitors: 1, views: 1, asks: 1 })
  expect(today.chart).toHaveLength(10)
  expect(today.chart[0]).toMatchObject({ at: "2027-01-02T00:00", views: 1 })
  expect(today.chart[9]).toMatchObject({ visitors: 2, views: 2 })
  expect(await countVisitsToday(db, at("2027-01-02T09:30:00"))).toBe(3)
})

test("longer ranges add up the visitors of each day, and compare with the days before", async () => {
  await addAll(db, [
    ["2026-01-31T23:59:59"],
    ["2026-02-01T00:00:00"],
    ["2026-12-26T23:59:59", { kind: "zalo" }],
    ["2026-12-27T00:00:00"],
    ["2027-01-01T23:59:59"],
    ["2027-01-02T00:00:00"],
    ["2027-01-02T08:00:00", minh],
  ])
  const now = at("2027-01-02T09:00:00")
  const week = await readVisits(db, "week", now)
  expect(week.total).toEqual({ visitors: 4, views: 4, asks: 0 })
  expect(week.before).toEqual({ visitors: 1, views: 0, asks: 1 })
  expect(week.chart.map(({ visitors }) => visitors)).toEqual([
    1, 0, 0, 0, 0, 1, 2,
  ])
  const month = await readVisits(db, "month", now)
  expect(month.total).toEqual({ visitors: 5, views: 4, asks: 1 })
  expect(month.before).toEqual(none)
  const year = await readVisits(db, "year", now)
  expect(year.total).toEqual({ visitors: 6, views: 5, asks: 1 })
  expect(year.chart[0]).toEqual({
    at: "2026-02",
    visitors: 1,
    views: 1,
    asks: 0,
  })
  expect(year.chart.at(-2)).toMatchObject({ at: "2026-12", visitors: 2 })
  expect(year.chart.at(-1)).toMatchObject({ at: "2027-01", visitors: 3 })
})

test.each([
  ["today", "2027-01-01T00:00:00"],
  ["week", "2026-12-20T00:00:00"],
  ["month", "2026-11-04T00:00:00"],
] as const)(
  "%s has nothing to compare with when counting began inside the period before",
  async (range, start) => {
    const now = at("2027-01-02T09:00:00")
    await add(db, "2027-01-02T08:00:00")
    const second = (count: number) => new Date(at(start).getTime() + count)
    const begin = (time: Date) =>
      db.insert(visit).values({
        at: time,
        visitor: 1n,
        kind: "view",
        path: "/",
        products: [],
        device: "phone",
      })
    await begin(second(1000))
    expect((await readVisits(db, range, now)).before).toBeUndefined()
    await begin(second(0))
    expect((await readVisits(db, range, now)).before).toMatchObject({
      visitors: 1,
    })
  }
)

test("a page of the shop has the name of what it shows, hidden or not", async () => {
  const [sofa] = await admin
    .select({ name: category.name })
    .from(category)
    .where(sql`slug = 'sofa'`)
  await admin.insert(room).values({
    slug: "phong-khach-nho",
    name: "Phòng khách nhỏ",
    photoId: "a".repeat(32),
    alt: "",
    focusX: 50,
    focusY: 50,
    position: 99,
    hiddenAt: new Date(),
  })
  await admin.insert(post).values({
    slug: "chon-sofa",
    title: "Chọn sofa",
    summary: "",
    content: { type: "doc", content: [] },
  })
  const named = [
    ["/san-pham/sofa-an", "product", "sofa-an"],
    ["/danh-muc/sofa", "category", sofa?.name],
    ["/theo-phong/phong-khach-nho", "room", "Phòng khách nhỏ"],
    ["/bai-viet/chon-sofa", "post", "Chọn sofa"],
  ] as const
  const unknown = [
    "/san-pham/da-xoa",
    "/san-pham/sofa-an/x",
    "/danh-muc",
    "//x",
  ]
  for (const path of [...named.map(([page]) => page), ...unknown])
    await add(db, "2027-01-02T08:00:00", { path }) // oxlint-disable-line no-await-in-loop -- one salt for all
  const { pages } = await readVisits(db, "today", at("2027-01-02T09:00:00"))
  const found = new Map(pages.map(({ key, kind, name }) => [key, [kind, name]]))
  for (const [path, kind, name] of named)
    expect(found.get(path)).toEqual([kind, name])
  for (const path of unknown) expect(found.get(path)).toEqual([null, null])
})

test("a finished day is added up once, also when two people open the page", async () => {
  await addAll(db, [["2026-12-30T10:00:00"], ["2027-01-01T10:00:00"]])
  const now = at("2027-01-02T09:00:00")
  const [one, two] = await Promise.all([
    readVisits(db, "week", now),
    readVisits(db, "week", now),
  ])
  expect(one).toEqual(two)
  const days = await db
    .select()
    .from(visitDay)
    .where(sql`${visitDay.part} = 'total'`)
    .orderBy(visitDay.day)
  expect(days.map(({ day, views }) => [day, views])).toEqual([
    ["2026-12-30", 1],
    ["2026-12-31", 0],
    ["2027-01-01", 1],
  ])
  await add(db, "2026-12-30T11:00:00")
  expect((await readVisits(db, "week", now)).total.views).toBe(2)
})

test("lists count pages, products, the first source and the device, and survive a product that is gone", async () => {
  const product = { path: "/san-pham/sofa-an", products: [1] }
  const rows: [string, Partial<Row>?][] = [
    ["T08:00:00", { source: "google.com" }],
    ["T08:01:00", { ...product, source: "facebook.com" }],
    ["T08:02:00", { ...product, kind: "quick" }],
    ["T08:03:00", { kind: "zalo", products: [1, 2, 99] }],
    [
      "T08:04:00",
      { ...minh, device: "desktop", source: "m.me", utmSource: "tin-nhan" },
    ],
    ["T08:05:00", { ...minh, device: "desktop", kind: "zalo" }],
    ["T08:06:00", { address: "2001:db8::1", source: null }],
  ]
  await addAll(
    db,
    ["2027-01-01", "2027-01-02"].flatMap((day) =>
      rows.map(([time, row]): [string, Partial<Row>?] => [day + time, row])
    )
  )
  const expected = (days: number) => ({
    pages: [
      { key: "/", name: null, visitors: 3 * days, views: 3 * days },
      {
        key: product.path,
        kind: "product",
        name: "sofa-an",
        visitors: days,
        views: days,
      },
    ],
    products: [
      {
        id: 1,
        name: "sofa-an",
        slug: "sofa-an",
        visitors: days,
        views: 2 * days,
        asks: days,
      },
      {
        id: 2,
        name: "sofa-binh",
        slug: "sofa-binh",
        visitors: days,
        views: 0,
        asks: days,
      },
    ],
    sources: [
      { key: "google.com", visitors: days, views: 2 * days, asks: days },
      { key: "", visitors: days, views: days, asks: 0 },
      { key: "tin-nhan", visitors: days, views: days, asks: days },
    ],
    devices: [
      { key: "phone", visitors: 2 * days, views: 3 * days, asks: days },
      { key: "desktop", visitors: days, views: days, asks: days },
    ],
    funnel: { visited: 3 * days, viewed: days, asked: days },
  })
  const now = at("2027-01-02T09:00:00")
  expect(await readVisits(db, "today", now)).toMatchObject(expected(1))
  expect(await readVisits(db, "week", now)).toMatchObject(expected(2))
})

test("a day keeps 200 pages, and a list shows ten and what was asked about most", async () => {
  await admin.$client.query(`
    insert into product (slug, name, category_id, material, tile_scale, position)
      select 'mon-' || n, 'Món ' || n, 1, '', 80, n from generate_series(3, 20) n;
    insert into visit (at, visitor, kind, path, products, device)
      select timestamptz '2027-01-01T05:00:00Z', n, 'view', '/' || n, '{}', 'phone' from generate_series(1, 300) n
      union all select timestamptz '2027-01-01T05:00:00Z', n, 'view', '/x', array[n], 'phone' from generate_series(1, 19) n
      union all select timestamptz '2027-01-01T05:00:00Z', 1, 'zalo', '/x', '{20}', 'phone'`)
  const week = await readVisits(db, "week", at("2027-01-02T09:00:00"))
  const paths = await db
    .select()
    .from(visitDay)
    .where(sql`${visitDay.part} = 'path'`)
  expect(paths).toHaveLength(200)
  expect(week.total.visitors).toBe(300)
  expect(week.pages).toHaveLength(10)
  expect(week.pages[0]).toMatchObject({ key: "/x", views: 19 })
  expect(week.products).toHaveLength(11)
  expect(week.products.at(-1)).toMatchObject({ id: 20, asks: 1 })
})

test("only a question after a product counts in the funnel", async () => {
  const ask: Partial<Row> = { kind: "zalo", products: [1] }
  await addAll(db, [
    ["2027-01-02T08:00:00", ask],
    ["2027-01-02T08:01:00", { products: [1] }],
    ["2027-01-02T08:02:00", { ...minh, kind: "quick", products: [1] }],
    ["2027-01-02T08:03:00", { ...minh, kind: "zalo" }],
  ])
  const { funnel } = await readVisits(db, "today", at("2027-01-02T09:00:00"))
  expect(funnel).toEqual({ visited: 2, viewed: 2, asked: 1 })
})

test("watching counts people with a page in the last five minutes", async () => {
  await addAll(db, [
    ["2027-01-02T08:55:00"],
    ["2027-01-02T08:55:01", minh],
    ["2027-01-02T08:59:00", minh],
    ["2027-01-02T08:59:30", { address: "2001:db8::1", kind: "quick" }],
  ])
  expect(await countWatching(db, at("2027-01-02T09:00:00"))).toBe(1)
})

test("a full day says so", async () => {
  const fill = (count: number) =>
    db.execute(sql`insert into visit (at, visitor, kind, path, products, device)
      select timestamptz '2027-01-02T01:00:00Z', n, 'view', '/', '{}', 'phone' from generate_series(1, ${count}::int) n`)
  const now = at("2027-01-02T09:00:00")
  await fill(maxVisitsPerDay - 1)
  expect((await readVisits(db, "week", now)).isFull).toBe(false)
  await fill(1)
  expect((await readVisits(db, "week", now)).isFull).toBe(true)
})

test("pruning keeps thirteen months, and only the salt of today", async () => {
  await addAll(db, [
    ["2026-02-27T23:59:59"],
    ["2026-02-28T00:00:00"],
    ["2027-03-30T12:00:00"],
  ])
  await admin.insert(visitDay).values([
    { day: "2026-02-27", part: "total", key: "", ...none },
    { day: "2026-02-28", part: "total", key: "", ...none },
  ])
  await pruneVisits(admin, at("2027-03-31T02:00:00"))
  expect(await db.select().from(visit)).toHaveLength(2)
  expect(await db.select().from(visitDay)).toMatchObject([
    { day: "2026-02-28" },
  ])
  expect(await db.select().from(visitSalt)).toEqual([])
})
