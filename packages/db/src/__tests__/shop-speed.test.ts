import { eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/node-postgres"
import { beforeAll, expect, test } from "vite-plus/test"

import type { Db } from "../client.server.ts"
import { readKindLinks, readProductLinks } from "../links.server.ts"
import { category } from "../schema.server.ts"
import {
  listHomeCandidates,
  listProducts,
  listProductsById,
  readShopProduct,
} from "../shop.server.ts"
import { asAdmin, createTestDb } from "./test-db.ts"

// oxlint-disable-next-line node/no-process-env -- a machine that also runs other work measures 110 to 240 ms for the same query, so CI is the one that judges
const limit = process.env["GITHUB_ACTIONS"] ? 100 : 400
const patient = { retry: { count: 5, delay: 2000 }, timeout: 60_000 }
const now = new Date("2027-01-11T12:00:00+07:00")

let db: Db
let statements: { text: string; values: unknown[] }[] = []

beforeAll(async () => {
  const databases = await createTestDb()
  db = drizzle({
    client: databases.db.$client,
    casing: "snake_case",
    logger: {
      logQuery: (text, values) => statements.push({ text, values }),
    },
  })
  const { rows } = await databases.db.$client.query("select current_database()")
  await asAdmin(
    `
    insert into photo (id, width, height, transparent)
      select md5(n::text), 1200, 800, true from generate_series(1, 4000) n;
    insert into product (slug, name, category_id, material, description, tile_scale, position, published_at, hidden_at)
      select 'mon-' || n,
        (array['Sofa góc', 'Ghế ăn', 'Bàn trà', 'Giường', 'Tủ thấp', 'Đèn bàn', 'Kệ'])[n % 7 + 1] || ' ' || (array['Mây', 'Đồng', 'Sông', 'Nghệ', 'Bến'])[n % 5 + 1] || ' ' || n,
        (select id from category where position = n % 7),
        (array['Vải, chân gỗ', 'Bọc da, đế gỗ sồi', 'Gỗ óc chó, chân thép đen', 'Kim loại sơn xanh'])[n % 4 + 1],
        repeat('Mô tả dài của món. ', 100), 80, n, now(), case when n % 50 = 0 then now() end
      from generate_series(1, 1050) n;
    insert into colour (product_id, name, hex, hue, position)
      select id, (array['Đen', 'Kem', 'Nâu hạt dẻ'])[place], '#000000', (array['den', 'kem', 'nau'])[place], place
      from product, generate_series(1, 3) place;
    insert into size (product_id, name, width, depth, height, position)
      select id, 'Cỡ ' || place, 100, 80, 70, place from product, generate_series(1, 2) place;
    insert into variant (product_id, colour_id, size_id, price, stock)
      select colour.product_id, colour.id, size.id,
        1000 * (1000 + (colour.product_id * 7919 + size.position * 500 + colour.position * 100) % 40000),
        case when (colour.product_id + colour.id) % 6 = 0 then 'sold-out' else 'in-stock' end
      from colour inner join size on size.product_id = colour.product_id;
    insert into product_photo (product_id, colour_id, photo_id, role, position, alt, box)
      select product_id, id, md5(id::text), 'main', position, name, '{"x":0,"y":0,"width":1000,"height":1000}' from colour;
    insert into promotion (name, percent, starts_on, ends_on)
      select 'Giảm ' || n, n * 10, '2027-01-01', '2027-01-31' from generate_series(1, 3) n;
    insert into promotion_product (promotion_id, product_id)
      select promotion.id, product.id from promotion, product where product.id % 5 = promotion.id;
    insert into post (slug, title, summary, cover_photo_id, cover_alt, content, published_at)
      select 'bai-' || n, 'Bài ' || n, 'Tóm tắt', md5(n::text), 'Ảnh', jsonb_build_object('type', 'doc', 'content', (
        select jsonb_agg(case when block % 6 = 0
          then jsonb_build_object('type', 'productCard', 'attrs', jsonb_build_object('productId', (n * 131 + block * 17) % 1050 + 1))
          else jsonb_build_object('type', 'paragraph', 'content', jsonb_build_array(jsonb_build_object('type', 'text', 'text', repeat('Chữ của bài. ', 20))))
        end) from generate_series(1, 60) block)), now()
      from generate_series(1, 300) n;
    analyze`,
    rows[0].current_database
  )
})

const cases: [string, () => Promise<unknown>][] = [
  ["every product", () => listProducts(db, { page: 1 }, now)],
  ["home candidates", () => listHomeCandidates(db, now)],
  ["the last page", () => listProducts(db, { page: 42 }, now)],
  [
    "a colour and a price",
    () =>
      listProducts(
        db,
        {
          hue: "den",
          price: { from: 5e6, to: 2e7 },
          sort: "gia-tang",
          page: 1,
        },
        now
      ),
  ],
  ["on sale", () => listProducts(db, { onSale: true, page: 1 }, now)],
  ["a search", () => listProducts(db, { q: "ghe da", page: 1 }, now)],
  [
    "a wide search with filters",
    () =>
      listProducts(
        db,
        { q: "gỗ dưới 30 triệu", hue: "nau", price: { from: 5e6 }, page: 1 },
        now
      ),
  ],
  [
    "a search without a hit",
    () => listProducts(db, { q: "xyz", page: 1 }, now),
  ],
  [
    "200 saved products",
    () =>
      listProductsById(
        db,
        Array.from({ length: 200 }, (_, index) => index + 1),
        now
      ),
  ],
  ["a product page", () => readShopProduct(db, "mon-123", now)],
  ["the links of a product", () => readProductLinks(db, 123)],
  [
    "the links of a kind",
    async () => {
      const [kind] = await db
        .select({ slug: category.slug })
        .from(category)
        .where(eq(category.position, 1))
      return readKindLinks(db, kind?.slug ?? "", now)
    },
  ],
]

const explain = async () => {
  const plans = await Array.fromAsync(statements, async ({ text, values }) => {
    const { rows } = await db.$client.query<{ "QUERY PLAN": string }>(
      `explain (analyze, buffers) ${text}`,
      values
    )
    return rows.map((row) => row["QUERY PLAN"]).join("\n")
  })
  return plans.join("\n\n")
}

test("1,000 products are on show", async () => {
  expect((await listProducts(db, { page: 1 }, now)).total).toBe(1029)
})

test.each(cases)(
  `%s answers within ${limit} ms`,
  patient,
  async (name, read) => {
    const times: number[] = []
    for (let run = 0; run < 7; run += 1) {
      statements = []
      const start = performance.now()
      // oxlint-disable-next-line no-await-in-loop -- one at a time, or they measure each other
      await read()
      times.push(performance.now() - start)
    }
    const middle = times.toSorted((a, b) => a - b)[3] ?? Infinity
    process.stdout.write(
      `${name}: ${middle.toFixed(1)} ms (${times.map((time) => time.toFixed(0)).join(", ")})\n`
    )
    if (middle >= limit) throw new Error(`${middle} ms\n${await explain()}`)
    expect(middle).toBeLessThan(limit)
  }
)
