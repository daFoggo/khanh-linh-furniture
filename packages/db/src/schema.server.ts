import { sql } from "drizzle-orm"
import {
  bigint,
  boolean,
  char,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
} from "drizzle-orm/pg-core"

import { actions, entities } from "./history.ts"
import type { PostContent } from "./post.ts"
import type { Box, Product } from "./product.ts"
import { hues } from "./shop.ts"
import { roles } from "./user.ts"
import { visitDevices, visitKinds } from "./visit.ts"

const id = () => integer().primaryKey().generatedAlwaysAsIdentity()
const version = () => integer().notNull().default(1)
const time = () => timestamp({ withTimezone: true })
const focus = () => smallint().notNull().default(50)

export const user = pgTable(
  "user",
  {
    id: id(),
    email: text().notNull().unique(),
    name: text().notNull(),
    role: text({ enum: roles }).notNull(),
    passwordHash: text().notNull(),
    disabledAt: time(),
  },
  (t) => [
    check("user_role_known", sql`${t.role} in ('owner', 'staff')`),
    check("user_email_lowercase", sql`${t.email} = lower(${t.email})`),
  ]
)

export const session = pgTable(
  "session",
  {
    tokenHash: char({ length: 64 }).primaryKey(),
    userId: integer()
      .notNull()
      .references(() => user.id),
    expiresAt: time().notNull(),
  },
  (t) => [index().on(t.userId)]
)

export const category = pgTable("category", {
  id: id(),
  slug: text().notNull().unique(),
  name: text().notNull(),
  position: smallint().notNull(),
  tint: text(),
  shape: text(),
  shapeActive: text(),
})

export const product = pgTable(
  "product",
  {
    id: id(),
    slug: text().notNull().unique(),
    name: text().notNull(),
    categoryId: integer()
      .notNull()
      .references(() => category.id),
    material: text().notNull(),
    description: text().notNull().default(""),
    specs: jsonb().$type<Product["specs"]>().notNull().default([]),
    customSize: boolean().notNull().default(false),
    bestSeller: boolean().notNull().default(false),
    wide: boolean().notNull().default(false),
    hanging: boolean().notNull().default(false),
    tileScale: smallint().notNull(),
    position: integer().notNull(),
    publishedAt: time(),
    hiddenAt: time(),
    version: version(),
  },
  (t) => [
    index().on(t.categoryId),
    check("product_tile_scale", sql`${t.tileScale} between 10 and 100`),
  ]
)

export const colour = pgTable(
  "colour",
  {
    id: id(),
    productId: integer()
      .notNull()
      .references(() => product.id),
    name: text().notNull(),
    hex: char({ length: 7 }).notNull(),
    hue: text({ enum: hues }),
    position: smallint().notNull(),
  },
  (t) => [
    unique("colour_name_once").on(t.productId, t.name),
    unique("colour_of_product").on(t.productId, t.id),
    check("colour_hex", sql`${t.hex} ~ '^#[0-9a-f]{6}$'`),
  ]
)

export const size = pgTable(
  "size",
  {
    id: id(),
    productId: integer()
      .notNull()
      .references(() => product.id),
    name: text().notNull(),
    width: smallint().notNull(),
    depth: smallint().notNull(),
    height: smallint().notNull(),
    position: smallint().notNull(),
  },
  (t) => [
    unique("size_name_once").on(t.productId, t.name),
    unique("size_of_product").on(t.productId, t.id),
    check(
      "size_positive",
      sql`${t.width} > 0 and ${t.depth} > 0 and ${t.height} > 0`
    ),
  ]
)

export const variant = pgTable(
  "variant",
  {
    id: id(),
    productId: integer()
      .notNull()
      .references(() => product.id),
    colourId: integer(),
    sizeId: integer().notNull(),
    price: integer().notNull(),
    stock: text({ enum: ["in-stock", "made-to-order", "sold-out"] }).notNull(),
    leadDaysMin: smallint(),
    leadDaysMax: smallint(),
  },
  (t) => [
    unique("variant_pair_once")
      .on(t.productId, t.sizeId, t.colourId)
      .nullsNotDistinct(),
    index().on(t.colourId),
    index().on(t.sizeId),
    foreignKey({
      columns: [t.productId, t.colourId],
      foreignColumns: [colour.productId, colour.id],
    }),
    foreignKey({
      columns: [t.productId, t.sizeId],
      foreignColumns: [size.productId, size.id],
    }),
    check(
      "variant_price_whole_thousands",
      sql`${t.price} >= 1000 and ${t.price} % 1000 = 0`
    ),
    check(
      "variant_stock_known",
      sql`${t.stock} in ('in-stock', 'made-to-order', 'sold-out')`
    ),
    check(
      "variant_lead_days",
      sql`case when ${t.stock} = 'made-to-order' then ${t.leadDaysMin} is not null and ${t.leadDaysMax} is not null and ${t.leadDaysMin} > 0 and ${t.leadDaysMax} >= ${t.leadDaysMin} else ${t.leadDaysMin} is null and ${t.leadDaysMax} is null end`
    ),
  ]
)

export const photo = pgTable(
  "photo",
  {
    id: char({ length: 32 }).primaryKey(),
    width: integer().notNull(),
    height: integer().notNull(),
    transparent: boolean().notNull(),
    createdAt: time().notNull().defaultNow(),
  },
  (t) => [check("photo_size_positive", sql`${t.width} > 0 and ${t.height} > 0`)]
)

export const productPhoto = pgTable(
  "product_photo",
  {
    id: id(),
    productId: integer()
      .notNull()
      .references(() => product.id),
    colourId: integer(),
    photoId: char({ length: 32 })
      .notNull()
      .references(() => photo.id),
    role: text({ enum: ["main", "extra"] }).notNull(),
    position: smallint().notNull(),
    alt: text().notNull(),
    focusX: focus(),
    focusY: focus(),
    box: jsonb().$type<Box>(),
  },
  (t) => [
    index().on(t.productId),
    index().on(t.photoId),
    index().on(t.colourId),
    foreignKey({
      columns: [t.productId, t.colourId],
      foreignColumns: [colour.productId, colour.id],
    }),
    check("product_photo_role_known", sql`${t.role} in ('main', 'extra')`),
    check(
      "product_photo_focus",
      sql`${t.focusX} between 0 and 100 and ${t.focusY} between 0 and 100`
    ),
  ]
)

export const room = pgTable(
  "room",
  {
    id: id(),
    slug: text().notNull().unique(),
    name: text().notNull(),
    photoId: char({ length: 32 })
      .notNull()
      .references(() => photo.id),
    alt: text().notNull(),
    focusX: focus(),
    focusY: focus(),
    position: smallint().notNull(),
    hiddenAt: time(),
    version: version(),
  },
  (t) => [
    index().on(t.photoId),
    check(
      "room_focus",
      sql`${t.focusX} between 0 and 100 and ${t.focusY} between 0 and 100`
    ),
  ]
)

export const roomProduct = pgTable(
  "room_product",
  {
    roomId: integer()
      .notNull()
      .references(() => room.id),
    productId: integer()
      .notNull()
      .references(() => product.id),
    inPhoto: boolean().notNull(),
    position: smallint().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.roomId, t.productId] }),
    index().on(t.productId),
  ]
)

export const promotion = pgTable(
  "promotion",
  {
    id: id(),
    name: text().notNull(),
    percent: smallint().notNull(),
    startsOn: date().notNull(),
    endsOn: date().notNull(),
    hiddenAt: time(),
    version: version(),
  },
  (t) => [
    check("promotion_percent", sql`${t.percent} between 1 and 90`),
    check("promotion_dates_in_order", sql`${t.endsOn} >= ${t.startsOn}`),
  ]
)

export const promotionProduct = pgTable(
  "promotion_product",
  {
    promotionId: integer()
      .notNull()
      .references(() => promotion.id),
    productId: integer()
      .notNull()
      .references(() => product.id),
  },
  (t) => [
    primaryKey({ columns: [t.promotionId, t.productId] }),
    index().on(t.productId),
  ]
)

export const faq = pgTable("faq", {
  id: id(),
  question: text().notNull(),
  answer: text().notNull(),
  position: smallint().notNull(),
  hiddenAt: time(),
  version: version(),
})

export const showroom = pgTable("showroom", {
  id: id(),
  name: text().notNull(),
  address: text().notNull(),
  position: smallint().notNull(),
  hiddenAt: time(),
  version: version(),
})

export const setting = pgTable("setting", {
  key: text().primaryKey(),
  id: integer().generatedAlwaysAsIdentity().notNull().unique(),
  value: jsonb().notNull(),
  version: version(),
})

export const post = pgTable(
  "post",
  {
    id: id(),
    slug: text().notNull().unique(),
    title: text().notNull(),
    summary: text().notNull(),
    coverPhotoId: char({ length: 32 }).references(() => photo.id),
    coverAlt: text(),
    coverFocusX: focus(),
    coverFocusY: focus(),
    authorName: text(),
    authorNote: text(),
    content: jsonb().$type<PostContent>().notNull(),
    publishedAt: time(),
    updatedAt: time().notNull().defaultNow(),
    hiddenAt: time(),
    version: version(),
  },
  (t) => [
    index().on(t.coverPhotoId),
    check(
      "post_published_has_cover",
      sql`${t.publishedAt} is null or ${t.coverPhotoId} is not null`
    ),
    check(
      "post_cover_has_alt",
      sql`(${t.coverPhotoId} is null) = (${t.coverAlt} is null)`
    ),
    check(
      "post_cover_focus",
      sql`${t.coverFocusX} between 0 and 100 and ${t.coverFocusY} between 0 and 100`
    ),
  ]
)

export const revision = pgTable(
  "revision",
  {
    id: id(),
    entity: text({ enum: entities }).notNull(),
    entityId: integer().notNull(),
    version: integer().notNull(),
    action: text({ enum: actions }).notNull(),
    data: jsonb().notNull(),
    userId: integer().references(() => user.id),
    createdAt: time().notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex().on(t.entity, t.entityId, t.version),
    index().on(t.userId),
    check(
      "revision_entity_known",
      sql`${t.entity} in ('product', 'room', 'promotion', 'faq', 'showroom', 'setting', 'post')`
    ),
    check(
      "revision_action_known",
      sql`${t.action} in ('created', 'saved', 'hidden', 'shown', 'published', 'restored')`
    ),
  ]
)

export const visit = pgTable(
  "visit",
  {
    at: time().notNull(),
    visitor: bigint({ mode: "bigint" }).notNull(),
    kind: text({ enum: visitKinds }).notNull(),
    path: text().notNull(),
    products: integer().array().notNull(),
    device: text({ enum: visitDevices }).notNull(),
    source: text(),
    utmSource: text(),
    utmCampaign: text(),
  },
  (t) => [
    index().on(t.at),
    check("visit_kind_known", sql`${t.kind} in ('view', 'quick', 'zalo')`),
    check(
      "visit_device_known",
      sql`${t.device} in ('phone', 'tablet', 'desktop')`
    ),
  ]
)

export const visitSalt = pgTable("visit_salt", {
  day: date().primaryKey(),
  salt: text().notNull(),
})

export const visitDay = pgTable(
  "visit_day",
  {
    day: date().notNull(),
    part: text({
      enum: ["total", "path", "product", "source", "device", "funnel"],
    }).notNull(),
    key: text().notNull(),
    visitors: integer().notNull(),
    views: integer().notNull(),
    asks: integer().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.day, t.part, t.key] }),
    check(
      "visit_day_part_known",
      sql`${t.part} in ('total', 'path', 'product', 'source', 'device', 'funnel')`
    ),
  ]
)
