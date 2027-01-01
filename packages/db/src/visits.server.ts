import { createHash, randomBytes } from "node:crypto"

import { and, asc, eq, gte, lt, lte, ne, sql, type SQL } from "drizzle-orm"

import type { Db } from "./client.server.ts"
import { vietnamToday } from "./promotions.server.ts"
import { visit, visitDay, visitSalt } from "./schema.server.ts"
import type { PageKind, VisitRange } from "./visit.ts"

export const maxVisitsPerDay = 50_000
const maxKeysPerDay = 200
const listLength = 10
const dayLength = 86_400_000
const watchingFor = 5 * 60_000

type Counts = { visitors: number; views: number; asks: number }
type Visitor = { address: string; browser: string }
type VisitRow = Omit<typeof visit.$inferInsert, "at" | "visitor">

const addDays = (day: string, count: number) =>
  new Date(Date.parse(day) + count * dayLength).toISOString().slice(0, 10)
const midnight = (day: string) => new Date(`${day}T00:00:00+07:00`)
const instant = (at: Date) => sql`${at.toISOString()}::timestamptz`
const inVietnam = (at: SQL | typeof visit.at) =>
  sql`(${at} at time zone 'Asia/Ho_Chi_Minh')`

const salts = new WeakMap<Db, { day: string; salt: string }>()

async function saltOf(db: Db, day: string) {
  const known = salts.get(db)
  if (known?.day === day) return known.salt
  const salt = await db.transaction(async (tx) => {
    await tx.delete(visitSalt).where(lt(visitSalt.day, day))
    await tx
      .insert(visitSalt)
      .values({ day, salt: randomBytes(32).toString("hex") })
      .onConflictDoNothing()
    const [row] = await tx
      .select({ salt: visitSalt.salt })
      .from(visitSalt)
      .where(eq(visitSalt.day, day))
    if (!row) throw new Error("the salt of the day is gone")
    return row.salt
  })
  salts.set(db, { day, salt })
  return salt
}

export async function addVisit(
  db: Db,
  { address, browser, ...row }: Visitor & VisitRow,
  now: Date
) {
  const salt = await saltOf(db, vietnamToday(now))
  await db.insert(visit).values({
    ...row,
    products: [...new Set(row.products)],
    at: now,
    visitor: createHash("sha256")
      .update(JSON.stringify([salt, address, browser]))
      .digest()
      .readBigInt64BE(),
  })
}

const counts = sql`
  count(distinct visitor)::int as visitors,
  (count(*) filter (where kind = 'view'))::int as views,
  (count(*) filter (where kind = 'zalo'))::int as asks`

const within = (from: Date, to: Date) =>
  sql`at >= ${instant(from)} and at < ${instant(to)}`

const summary = (from: Date, to: Date) => sql`
  with hit as materialized (
    select at, visitor, kind, path, products, device,
      coalesce(utm_source, source, '') as source
    from visit where ${within(from, to)}
  ), origin as (
    select distinct on (visitor) visitor, source from hit order by visitor, at
  ), looked as (
    select visitor, min(at) as at from hit
    where kind <> 'zalo' and products <> '{}' group by visitor
  ), part_of_visitor (part, key, visitor, views, asks) as (
    select 'path', path, visitor, count(*), 0
      from hit where kind = 'view' group by path, visitor
    union all
    select 'product', item::text, visitor,
      count(*) filter (where kind <> 'zalo'), count(*) filter (where kind = 'zalo')
      from hit, unnest(products) as item group by item, visitor
    union all
    select 'source', origin.source, visitor,
      count(*) filter (where kind = 'view'), count(*) filter (where kind = 'zalo')
      from hit join origin using (visitor) group by origin.source, visitor
    union all
    select 'device', device, visitor,
      count(*) filter (where kind = 'view'), count(*) filter (where kind = 'zalo')
      from hit group by device, visitor
    union all
    select 'funnel', 'viewed', visitor, 0, 0 from looked
    union all
    select distinct 'funnel', 'asked', visitor, 0, 0
      from hit join looked using (visitor)
      where kind = 'zalo' and hit.at >= looked.at
  ), ranked as (
    select part, key, count(*)::int as visitors,
      sum(views)::int as views, sum(asks)::int as asks,
      row_number() over (
        partition by part
        order by sum(views) + sum(asks) desc, count(*) desc, key
      ) as place
    from part_of_visitor group by part, key
  )
  select 'total' as part, '' as key, ${counts} from hit
  union all
  select part, key, visitors, views, asks from ranked
    where place <= ${maxKeysPerDay}`

async function addUpDays(db: Db, from: string, today: string) {
  const { rows } = await db.execute<{ day: string }>(sql`
    select day::date::text as day
    from generate_series(${from}::timestamp, ${addDays(today, -1)}::timestamp, '1 day') as day
    where day::date >= (select ${inVietnam(sql`min(at)`)}::date from visit)
      and not exists (
        select from visit_day
        where visit_day.day = day.day::date and part = 'total' and key = ''
      )
    order by 1`)
  for (const { day } of rows) {
    // oxlint-disable-next-line no-await-in-loop -- each day reads up to 50,000 rows, so one at a time
    await db.execute(sql`
      insert into visit_day (day, part, key, visitors, views, asks)
      select ${day}::date, part, key, visitors, views, asks
      from (${summary(midnight(day), midnight(addDays(day, 1)))}) as added
      on conflict do nothing`)
  }
}

async function readTotals(db: Db, from: Date, to: Date) {
  const { rows } = await db.execute<Counts & { rows: number }>(
    sql`select ${counts}, count(*)::int as rows from visit where ${within(from, to)}`
  )
  return rows[0] ?? { visitors: 0, views: 0, asks: 0, rows: 0 }
}

const readHours = async (db: Db, from: Date, to: Date) => {
  const { rows } = await db.execute<Counts & { at: string }>(sql`
    select to_char(${inVietnam(visit.at)}, 'YYYY-MM-DD"T"HH24:00') as at, ${counts}
    from visit where ${within(from, to)} group by 1`)
  return rows
}

type Line = Counts & {
  part: (typeof visitDay.$inferSelect)["part"]
  key: string
  name: string | null
  slug: string | null
  kind: PageKind | null
}

const readLines = async (db: Db, start: string, today: string, now: Date) => {
  const { rows } = await db.execute<Line>(sql`
    with page (kind, path, name) as (
      select 'product', '/san-pham/' || slug, name from product
      union all select 'category', '/danh-muc/' || slug, name from category
      union all select 'room', '/theo-phong/' || slug, name from room
      union all select 'post', '/bai-viet/' || slug, title from post
    ), added as (
      select part, key, sum(visitors)::int as visitors,
        sum(views)::int as views, sum(asks)::int as asks
      from (
        select part, key, visitors, views, asks from visit_day
          where day >= ${start}::date and day < ${today}::date
        union all
        (${summary(midnight(today), now)})
      ) as day
      where part <> 'total' group by part, key
    ), ranked as (
      select added.*, product.name, product.slug,
        row_number() over (
          partition by part
          order by case part when 'source' then visitors else views end desc, views desc, visitors desc, key
        ) as place,
        row_number() over (partition by part order by asks desc, views desc, key) as place_asked
      from added
      left join product on part = 'product' and product.id::text = key
      where part <> 'product' or product.id is not null
    )
    select part, key, visitors, views, asks, slug, page.kind,
      coalesce(ranked.name, page.name) as name
    from ranked
    left join page on part = 'path' and page.path = key
    where place <= ${listLength}
      or (part = 'product' and asks > 0 and place_asked <= ${listLength})
    order by part, place`)
  return rows
}

const add = (rows: Counts[]): Counts => ({
  visitors: rows.reduce((sum, row) => sum + row.visitors, 0),
  views: rows.reduce((sum, row) => sum + row.views, 0),
  asks: rows.reduce((sum, row) => sum + row.asks, 0),
})

const monthsBefore = (day: string, count: number) => {
  const [year = 0, month = 1] = day.split("-").map(Number)
  return new Date(Date.UTC(year, month - 1 - count, 1))
    .toISOString()
    .slice(0, 10)
}

const daysIn = { week: 7, month: 30 }

function firstDays(range: VisitRange, today: string) {
  if (range === "today") return { start: today, before: undefined }
  if (range === "year")
    return { start: monthsBefore(today, 11), before: undefined }
  const start = addDays(today, 1 - daysIn[range])
  return { start, before: addDays(start, -daysIn[range]) }
}

function chartSlots(range: VisitRange, start: string, now: Date) {
  const today = vietnamToday(now)
  if (range === "today") {
    const hours = Math.floor(
      (now.getTime() - midnight(today).getTime()) / 3_600_000
    )
    return Array.from(
      { length: hours + 1 },
      (_, hour) => `${today}T${String(hour).padStart(2, "0")}:00`
    )
  }
  if (range === "year")
    return Array.from({ length: 12 }, (_, index) =>
      monthsBefore(today, 11 - index).slice(0, 7)
    )
  return Array.from({ length: daysIn[range] }, (_, index) =>
    addDays(start, index)
  )
}

export async function readVisits(db: Db, range: VisitRange, now: Date) {
  const today = vietnamToday(now)
  const { start, before } = firstDays(range, today)
  const from = before ?? start
  await addUpDays(db, from, today)

  const isToday = range === "today"
  const beforeStart = isToday ? addDays(today, -1) : before
  const [
    days,
    { rows: rowsToday, ...totalToday },
    hours,
    yesterday,
    lines,
    earlier,
  ] = await Promise.all([
    db
      .select({
        at: visitDay.day,
        visitors: visitDay.visitors,
        views: visitDay.views,
        asks: visitDay.asks,
      })
      .from(visitDay)
      .where(
        and(
          eq(visitDay.part, "total"),
          gte(visitDay.day, from),
          lt(visitDay.day, today)
        )
      )
      .orderBy(asc(visitDay.day)),
    readTotals(db, midnight(today), now),
    isToday ? readHours(db, midnight(today), now) : [],
    isToday
      ? readTotals(
          db,
          midnight(addDays(today, -1)),
          new Date(now.getTime() - dayLength)
        )
      : undefined,
    readLines(db, start, today, now),
    beforeStart
      ? db
          .select({ at: visit.at })
          .from(visit)
          .where(lte(visit.at, midnight(beforeStart)))
          .limit(1)
      : [],
  ])

  const inRange = [
    ...days.filter(({ at }) => at >= start),
    { at: today, ...totalToday },
  ]
  const points = isToday ? hours : inRange
  const linesOf = (part: Line["part"]) =>
    lines
      .filter((line) => line.part === part)
      .map(({ key, visitors, views, asks }) => ({ key, visitors, views, asks }))
  const total = add(inRange)
  const stepOf = (key: string) =>
    linesOf("funnel").find((line) => line.key === key)?.visitors ?? 0

  return {
    total,
    before:
      earlier.length > 0
        ? add(yesterday ? [yesterday] : days.filter(({ at }) => at < start))
        : undefined,
    chart: chartSlots(range, start, now).map((at) =>
      Object.assign(add(points.filter((point) => point.at.startsWith(at))), {
        at,
      })
    ),
    pages: lines
      .filter(({ part }) => part === "path")
      .map(({ key, kind, name, visitors, views }) => ({
        key,
        kind,
        name,
        visitors,
        views,
      })),
    products: lines.flatMap(({ key, name, slug, visitors, views, asks }) =>
      name !== null && slug !== null
        ? [{ id: Number(key), name, slug, visitors, views, asks }]
        : []
    ),
    sources: linesOf("source"),
    devices: linesOf("device"),
    funnel: {
      visited: total.visitors,
      viewed: stepOf("viewed"),
      asked: stepOf("asked"),
    },
    isFull: rowsToday >= maxVisitsPerDay,
  }
}

export async function countVisitsToday(db: Db, now: Date) {
  const { rows } = await readTotals(db, midnight(vietnamToday(now)), now)
  return rows
}

export async function countWatching(db: Db, now: Date) {
  const { rows } = await db.execute<{ count: number }>(
    sql`select count(distinct visitor)::int as count from visit
      where kind = 'view' and at > ${instant(new Date(now.getTime() - watchingFor))}`
  )
  return rows[0]?.count ?? 0
}

export async function pruneVisits(db: Db, now: Date) {
  const today = vietnamToday(now)
  const oldest = sql`(${today}::date - interval '13 months')`
  await db
    .delete(visit)
    .where(lt(visit.at, sql`${oldest} at time zone 'Asia/Ho_Chi_Minh'`))
  await db.delete(visitDay).where(lt(visitDay.day, sql`${oldest}::date`))
  await db.delete(visitSalt).where(ne(visitSalt.day, today))
}
