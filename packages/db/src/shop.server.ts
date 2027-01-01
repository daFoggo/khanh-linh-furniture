import {
  and,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  type SQL,
  type SQLWrapper,
  sql,
} from "drizzle-orm"

import type { Db } from "./client.server.ts"
import {
  postContentSchema,
  postPageSize,
  type ShownPost,
  type ShownPostBlock,
  type ShownPostSummary,
} from "./post.ts"
import { discounts, salePrice } from "./sale-price.server.ts"
import {
  category,
  colour,
  faq,
  photo,
  post,
  product,
  productPhoto,
  revision,
  room,
  roomProduct,
  showroom,
  size,
  variant,
} from "./schema.server.ts"
import { parseSearch, type Search, withoutAccents } from "./search.ts"
import { photoToShare, shareImagePath } from "./share-image.server.ts"
import {
  type Hue,
  inRange,
  mainPhoto,
  scenePhoto,
  maxCardIds,
  maxCartItems,
  pageSize,
  type PriceRange,
  priceRanges,
  type ShopCard,
  type ShopCartProduct,
  type ShopFilter,
  type ShopProduct,
  type ShopVariant,
  hues,
  productCode,
} from "./shop.ts"

export const isShown = and(
  isNotNull(product.publishedAt),
  isNull(product.hiddenAt)
)
const isSold = sql`exists (select from ${variant} where ${variant.colourId} = ${colour.id})`
export const hasSoldColour = sql`(${productPhoto.colourId} is null or exists (select from ${variant} where ${variant.colourId} = ${productPhoto.colourId}))`
const isSoldOut = sql<boolean>`${variant.stock} = 'sold-out'`

const offers = (db: Db, now: Date, where?: SQL) => {
  const discount = discounts(db, now)
  return db
    .select({
      productId: variant.productId,
      colourId: variant.colourId,
      hue: colour.hue,
      colourPosition: sql<number>`${colour.position}`.as("colour_position"),
      price: salePrice(variant.price, discount.percent).as("sale_price"),
      listPrice: variant.price,
      percent: discount.percent,
      firstHue:
        sql`first_value(${colour.hue}) over (partition by ${variant.productId} order by ${colour.position})`.as(
          "first_hue"
        ),
      isSoldOut: isSoldOut.as("is_sold_out"),
      counts:
        sql<boolean>`${variant.stock} <> 'sold-out' or bool_and(${isSoldOut}) over (partition by ${variant.productId})`.as(
          "counts"
        ),
    })
    .from(variant)
    .innerJoin(product, eq(product.id, variant.productId))
    .leftJoin(colour, eq(colour.id, variant.colourId))
    .leftJoin(discount, eq(discount.productId, variant.productId))
    .where(and(isShown, where))
    .as("offer")
}

const hasSlug = (column: SQLWrapper, slug: string) =>
  slug.includes("\0") ? sql`false` : sql`${column} = ${slug}`

const fits = (price: SQLWrapper, range: PriceRange | undefined) =>
  range &&
  and(
    sql`${price} >= ${range.from}::numeric`,
    range.to === undefined ? undefined : sql`${price} < ${range.to}::numeric`
  )

const summary = (
  offer: Record<"price" | "listPrice" | "percent" | "isSoldOut", SQLWrapper>
) => ({
  price: sql<number>`min(${offer.price})`.as("price"),
  listPrice: sql<number>`min(${offer.listPrice})`.as("list_price"),
  percent: sql<number | null>`max(${offer.percent})`.as("percent"),
  isFrom: sql<boolean>`min(${offer.price}) < max(${offer.price})`.as("is_from"),
  isSoldOut: sql<boolean>`bool_and(${offer.isSoldOut})`.as("is_sold_out"),
})

type Found = {
  id: number
  price: number
  listPrice: number
  percent: number | null
  isFrom: boolean
  isSoldOut: boolean
  colourId?: number | null
}

const lexemes = (part: number, weight: "A" | "B" | "C") =>
  sql.raw(
    `setweight(to_tsvector('simple', split_part(typed, chr(1), ${part}) || ' ' || split_part(plain, chr(1), ${part})), '${weight}')`
  )

const every = (phrases: string[][]) =>
  phrases.map((phrase) => `(${phrase.join(" & ")})`).join(" | ")

const queriesOf = ({ words, synonym }: Search) =>
  [
    { spell: (word: string) => word, starts: "AB" },
    { spell: (word: string) => word, starts: "ABC" },
    { spell: withoutAccents, starts: "AB" },
    { spell: withoutAccents, starts: "ABC" },
  ].map(({ spell, starts }, place) => {
    const phrases = [words, ...(synonym ? [synonym] : [])].map((phrase) =>
      phrase.map((word) => `'${spell(word)}'`)
    )
    const halfTyped = phrases.map((phrase) => {
      const last = phrase.at(-1) ?? ""
      return [...phrase.slice(0, -1), `(${last} | ${last}:*${starts})`]
    })
    const any = halfTyped.flat().join(" | ")
    return sql`(${place}::int, ${every(halfTyped)}::tsquery, ${every(phrases)}::tsquery, ${any}::tsquery)`
  })

const matches = (search: Search) => {
  const number = sql`lpad(${product.id}::text, greatest(4, length(${product.id}::text)), '0')`
  return sql`
      with shown as (
        select ${product.id} as id,
          'kl' || ${number} || ' ' || ${number} as code,
          regexp_replace(normalize(concat_ws(chr(1), ${product.name}, ${category.name}, ${product.material} || coalesce(' màu ' || colours.names, '')), NFC), '[[:punct:]]+', ' ', 'g') as typed
        from ${product} inner join ${category} on ${category.id} = ${product.categoryId}
        left join (
          select ${colour.productId} as product_id, string_agg(${colour.name}, ' ') as names from ${colour} where ${isSold} group by ${colour.productId}
        ) as colours on colours.product_id = ${product.id}
        where ${isShown}
        offset 0
      ),
      spelled as (select *, unaccent(typed) as plain from shown offset 0),
      item as materialized (
        select id, ${lexemes(1, "A")} || ${lexemes(2, "B")} || ${lexemes(3, "C")} || setweight(to_tsvector('simple', code), 'D') as words
        from spelled
      ),
      query (place, half_typed, whole, any_word) as (values ${sql.join(queriesOf(search), sql`, `)}),
      hit as (
        select item.id, query.place, min(query.place) over () as best,
          ts_rank('{0.001, 0.01, 0.1, 1}', item.words, query.any_word)
            + case when item.words @@ query.whole then 100 else 0 end as rank
        from item inner join query on item.words @@ query.half_typed
      )
      select id as found_id, rank from hit where place = best`
}

async function findProducts(db: Db, filter: ShopFilter, now: Date) {
  const search = filter.q === undefined ? undefined : parseSearch(filter.q)
  const hasWords = search !== undefined && search.words.length > 0
  const nothing = { items: [], total: 0, unfiltered: 0, hues: [], prices: [] }
  if (search && !hasWords && !search.price && !search.onSale) return nothing

  const found = db
    .$with("found", {
      id: sql<number>`found_id`.as("found_id"),
      rank: sql<number>`rank`.as("rank"),
    })
    .as(
      hasWords
        ? matches(search)
        : sql`select id as found_id, 0 as rank from product`
    )
  const pageNumber = Math.max(1, Math.floor(filter.page) || 1)
  const offer = offers(db, now)
  const base = db.$with("base").as(
    db
      .select({
        id: product.id,
        colourId: offer.colourId,
        hue: offer.hue,
        colourPosition: offer.colourPosition,
        price: offer.price,
        listPrice: offer.listPrice,
        percent: offer.percent,
        isSoldOut: offer.isSoldOut,
        position: product.position,
        categoryPosition: sql<number>`${category.position}`.as(
          "category_position"
        ),
        rank: found.rank,
        firstHue: offer.firstHue,
      })
      .from(offer)
      .innerJoin(product, eq(product.id, offer.productId))
      .innerJoin(category, eq(category.id, product.categoryId))
      .innerJoin(found, eq(found.id, product.id))
      .where(
        and(
          offer.counts,
          filter.category === undefined
            ? undefined
            : hasSlug(category.slug, filter.category),
          filter.bestSeller && eq(product.bestSeller, true),
          filter.onSale || search?.onSale
            ? sql`${offer.price} < ${offer.listPrice}`
            : undefined,
          fits(offer.price, search?.price)
        )
      )
  )
  const ofHue = filter.hue ? eq(base.hue, filter.hue) : sql`true`
  const inPrice = fits(base.price, filter.price) ?? sql`true`

  const order = [
    sql`bool_and(${base.isSoldOut})`,
    ...(filter.sort === "gia-giam" ? [sql`min(${base.price}) desc`] : []),
    ...(filter.sort === "giam-sau"
      ? [sql`max(${base.percent}) desc nulls last`]
      : []),
    ...(filter.sort === "gia-tang" || (!filter.sort && search?.price)
      ? [sql`min(${base.price})`]
      : []),
    sql`${base.rank} desc`,
    ...(filter.hue
      ? [sql`(${base.firstHue} is not distinct from ${filter.hue}) desc`]
      : []),
    base.categoryPosition,
    base.position,
    base.id,
  ]
  const page = db.$with("page").as(
    db
      .select({
        id: base.id,
        ...summary(base),
        colourId: (filter.hue
          ? sql`(array_agg(${base.colourId} order by ${base.colourPosition}))[1]`
          : sql`null::int`
        ).as("colour_id"),
        place: sql`row_number() over (order by ${sql.join(order, sql`, `)})`.as(
          "place"
        ),
      })
      .from(base)
      .where(and(ofHue, inPrice))
      .groupBy(
        base.id,
        base.rank,
        base.firstHue,
        base.categoryPosition,
        base.position
      )
      .orderBy(sql`place`)
      .limit(pageSize)
      .offset(Math.min((pageNumber - 1) * pageSize, 2 ** 31))
  )
  const [row] = await db
    .with(found, base, page)
    .select({
      unfiltered: sql<number>`(select count(distinct ${base.id})::int from ${base})`,
      total: sql<number>`(select count(distinct ${base.id})::int from ${base} where ${ofHue} and ${inPrice})`,
      hues: sql<Partial<
        Record<Hue, number>
      > | null>`(select json_object_agg(hue, count) from (select ${base.hue}, count(distinct ${base.id}) filter (where ${inPrice}) from ${base} where ${base.hue} is not null group by ${base.hue}) as of_hue (hue, count))`,
      lowest: sql<
        number[] | null
      >`(select json_agg(price) from (select min(${base.price}) from ${base} group by ${base.id}) as of_product (price))`,
      ofHue: sql<
        number[][] | null
      >`(select json_agg(prices) from (select array_agg(distinct ${base.price}) from ${base} where ${ofHue} group by ${base.id}) as of_product (prices))`,
      items: sql<
        Found[] | null
      >`(select json_agg(json_build_object('id', ${page.id}, 'price', ${page.price}, 'listPrice', ${page.listPrice}, 'percent', ${page.percent}, 'isFrom', ${page.isFrom}, 'isSoldOut', ${page.isSoldOut}, 'colourId', ${page.colourId}) order by ${page.place}) from ${page})`,
    })
    .from(sql`(select 1) as one`)
  if (!row) return nothing
  return {
    unfiltered: row.unfiltered,
    total: row.total,
    items: row.items ?? [],
    hues: hues.flatMap((hue) => {
      const count = row.hues?.[hue]
      return count === undefined ? [] : [{ hue, count }]
    }),
    prices: priceRanges(row.lowest ?? []).map((range) => ({
      range,
      count: (row.ofHue ?? []).filter((prices) =>
        prices.some((price) => inRange(price, range))
      ).length,
    })),
  }
}

const priceOf = ({
  price,
  listPrice,
  percent,
}: Pick<Found, "price" | "listPrice" | "percent">) => ({
  price,
  ...(percent !== null &&
    price < listPrice && { oldPrice: listPrice, percent }),
})

const toVariant = ({
  min,
  max,
  ...item
}: Pick<ShopVariant, "id" | "colourId" | "sizeId" | "stock"> &
  Parameters<typeof priceOf>[0] & {
    min: number | null
    max: number | null
  }): ShopVariant => ({
  id: item.id,
  colourId: item.colourId,
  sizeId: item.sizeId,
  stock: item.stock,
  ...priceOf(item),
  ...(min !== null && max !== null && { leadDays: { min, max } }),
})

const readPhotos = (db: Db, ids: number[]) =>
  db
    .select({
      productId: productPhoto.productId,
      photo: {
        id: photo.id,
        width: photo.width,
        height: photo.height,
        transparent: photo.transparent,
        colourId: productPhoto.colourId,
        role: productPhoto.role,
        alt: productPhoto.alt,
        focusX: productPhoto.focusX,
        focusY: productPhoto.focusY,
        box: productPhoto.box,
      },
    })
    .from(productPhoto)
    .innerJoin(photo, eq(photo.id, productPhoto.photoId))
    .where(and(inArray(productPhoto.productId, ids), hasSoldColour))
    .orderBy(productPhoto.position)

const readColours = (db: Db, ids: number[]) =>
  db
    .select({
      productId: colour.productId,
      id: colour.id,
      name: colour.name,
      hex: colour.hex,
    })
    .from(colour)
    .where(and(inArray(colour.productId, ids), isSold))
    .orderBy(colour.position)

const openingColour = sql<number | null>`(
  select ${variant.colourId} from ${variant}
  inner join ${size} on ${size.id} = ${variant.sizeId}
  left join ${colour} on ${colour.id} = ${variant.colourId}
  where ${variant.productId} = ${product.id}
  order by ${isSoldOut}, ${colour.position}, ${size.position}
  limit 1
)`

async function readCards(db: Db, found: Found[]) {
  if (found.length === 0) return []
  const ids = found.map(({ id }) => id)
  const [products, photos, allColours] = await Promise.all([
    db
      .select({
        id: product.id,
        slug: product.slug,
        name: product.name,
        material: product.material,
        category: { slug: category.slug, tint: category.tint },
        wide: product.wide,
        hanging: product.hanging,
        tileScale: product.tileScale,
        openingColourId: openingColour,
      })
      .from(product)
      .innerJoin(category, eq(category.id, product.categoryId))
      .where(and(isShown, inArray(product.id, ids))),
    readPhotos(db, ids),
    readColours(db, ids),
  ])
  const productOf = new Map(products.map((item) => [item.id, item]))
  return found.flatMap((item): ShopCard[] => {
    const details = productOf.get(item.id)
    if (!details) return []
    const own = photos.flatMap((row) =>
      row.productId === item.id ? [row.photo] : []
    )
    const colours = allColours.filter((row) => row.productId === item.id)
    const shownColour = item.colourId ?? colours[0]?.id ?? null
    const main = mainPhoto(own, shownColour)
    const scene = scenePhoto(own, main)
    return [
      {
        ...details,
        ...priceOf(item),
        isFrom: item.isFrom,
        isSoldOut: item.isSoldOut,
        photo: main ?? null,
        ...(scene && { scene }),
        colours: colours.map(({ id, name, hex }) => ({
          id,
          name,
          hex,
          photo:
            own.find((of) => of.role === "main" && of.colourId === id) ?? null,
        })),
      },
    ]
  })
}

export async function listProducts(db: Db, filter: ShopFilter, now: Date) {
  const { items, ...facts } = await findProducts(db, filter, now)
  return { ...facts, items: await readCards(db, items) }
}

const candidatesPerGroup = 6

export async function listHomeCandidates(db: Db, now: Date) {
  const offer = offers(db, now, sql`${variant.stock} <> 'sold-out'`)
  const firstSoldColour = sql`(
    select c.id from ${colour} c
    where c.product_id = ${product.id}
      and exists (select from ${variant} v where v.colour_id = c.id)
    order by c.position asc
    limit 1
  )`
  const hasCutout = sql<boolean>`coalesce((
    select ${productPhoto.box} is not null
    from ${productPhoto}
    where ${productPhoto.productId} = ${product.id}
      and ${productPhoto.role} = 'main'
      and ${hasSoldColour}
    order by case
      when ${productPhoto.colourId} = ${firstSoldColour} then 0
      when ${productPhoto.colourId} is null then 1
      else 2
    end, ${productPhoto.position} asc
    limit 1
  ), false)`
  const ranked = db
    .select({
      id: offer.productId,
      ...summary(offer),
      categoryPosition: sql<number>`${category.position}`.as(
        "category_position"
      ),
      position: product.position,
      place:
        sql<number>`row_number() over (partition by ${product.categoryId}, ${hasCutout} order by ${product.position}, ${product.id})`.as(
          "place"
        ),
    })
    .from(offer)
    .innerJoin(product, eq(product.id, offer.productId))
    .innerJoin(category, eq(category.id, product.categoryId))
    .where(eq(offer.counts, true))
    .groupBy(
      offer.productId,
      product.id,
      product.categoryId,
      category.position,
      product.position
    )
    .as("ranked")
  const rows = await db
    .select({
      id: ranked.id,
      price: ranked.price,
      listPrice: ranked.listPrice,
      percent: ranked.percent,
      isFrom: ranked.isFrom,
      isSoldOut: ranked.isSoldOut,
    })
    .from(ranked)
    .where(sql`${ranked.place} <= ${candidatesPerGroup}`)
    .orderBy(ranked.categoryPosition, ranked.position, ranked.id)
  return readCards(db, rows)
}

const realIds = (ids: number[]) =>
  [...new Set(ids)]
    .filter((id) => Number.isInteger(id) && id > 0 && id < 2 ** 31)
    .slice(0, maxCardIds)

export async function listProductsById(db: Db, ids: number[], now: Date) {
  const wanted = realIds(ids)
  if (wanted.length === 0) return []
  const offer = offers(db, now, inArray(variant.productId, wanted))
  const rows = await db
    .select({ id: offer.productId, ...summary(offer) })
    .from(offer)
    .where(eq(offer.counts, true))
    .groupBy(offer.productId)
  const found = new Map(rows.map((row) => [row.id, row]))
  return readCards(
    db,
    wanted.flatMap((id) => found.get(id) ?? [])
  )
}

const isSoldSize = sql`exists (select from ${variant} where ${variant.sizeId} = ${size.id})`

export const listSizes = (db: Db, ids: number[]) =>
  db
    .select({
      productId: size.productId,
      width: size.width,
      depth: size.depth,
      height: size.height,
    })
    .from(size)
    .innerJoin(product, eq(product.id, size.productId))
    .where(and(isShown, inArray(size.productId, realIds(ids)), isSoldSize))
    .orderBy(size.productId, size.position)

export async function listCartProducts(
  db: Db,
  ids: number[],
  now: Date
): Promise<ShopCartProduct[]> {
  const wanted = [...new Set(realIds(ids))].slice(0, maxCartItems)
  if (wanted.length === 0) return []
  const discount = discounts(db, now)
  const [products, photos, colours, sizes, variants] = await Promise.all([
    db
      .select({
        id: product.id,
        slug: product.slug,
        name: product.name,
        material: product.material,
        category: { slug: category.slug, tint: category.tint },
        hanging: product.hanging,
        tileScale: product.tileScale,
      })
      .from(product)
      .innerJoin(category, eq(category.id, product.categoryId))
      .where(and(isShown, inArray(product.id, wanted))),
    readPhotos(db, wanted),
    readColours(db, wanted),
    db
      .select({
        productId: size.productId,
        id: size.id,
        name: size.name,
        width: size.width,
        depth: size.depth,
        height: size.height,
      })
      .from(size)
      .where(and(inArray(size.productId, wanted), isSoldSize))
      .orderBy(size.productId, size.position),
    db
      .select({
        productId: variant.productId,
        id: variant.id,
        colourId: variant.colourId,
        sizeId: variant.sizeId,
        price: salePrice(variant.price, discount.percent),
        listPrice: variant.price,
        percent: discount.percent,
        stock: variant.stock,
        min: variant.leadDaysMin,
        max: variant.leadDaysMax,
      })
      .from(variant)
      .innerJoin(size, eq(size.id, variant.sizeId))
      .leftJoin(colour, eq(colour.id, variant.colourId))
      .leftJoin(discount, eq(discount.productId, variant.productId))
      .where(inArray(variant.productId, wanted))
      .orderBy(variant.productId, colour.position, size.position),
  ])
  const productOf = new Map(products.map((item) => [item.id, item]))
  return wanted.flatMap((id): ShopCartProduct[] => {
    const details = productOf.get(id)
    if (!details) return []
    return [
      {
        ...details,
        code: productCode(id),
        colours: colours
          .filter((row) => row.productId === id)
          .map(({ id: colourId, name, hex }) => ({ id: colourId, name, hex })),
        sizes: sizes
          .filter((row) => row.productId === id)
          .map(({ id: sizeId, name, width, depth, height }) => ({
            id: sizeId,
            name,
            width,
            depth,
            height,
          })),
        variants: variants
          .filter((row) => row.productId === id)
          .map(({ productId: _productId, ...row }) => toVariant(row)),
        photos: photos
          .filter((row) => row.productId === id)
          .map((row) => row.photo),
      },
    ]
  })
}

export async function findProductId(db: Db, slug: string) {
  const [row] = await db
    .select({ id: product.id })
    .from(product)
    .where(and(isShown, hasSlug(product.slug, slug)))
  return row?.id
}

export async function readShopProduct(
  db: Db,
  slug: string,
  now: Date
): Promise<ShopProduct | undefined> {
  const [row] = await db
    .select({
      id: product.id,
      description: product.description,
      specs: product.specs,
      customSize: product.customSize,
      category: category.slug,
      kindName: category.name,
      shape: category.shape,
    })
    .from(product)
    .innerJoin(category, eq(category.id, product.categoryId))
    .where(and(isShown, hasSlug(product.slug, slug)))
  if (!row) return undefined
  const { id, description, specs, customSize, kindName, shape } = row
  const discount = discounts(db, now)
  const [[card], photos, sizes, variants, others] = await Promise.all([
    listProductsById(db, [id], now),
    readPhotos(db, [id]),
    db
      .select({
        id: size.id,
        name: size.name,
        width: size.width,
        depth: size.depth,
        height: size.height,
      })
      .from(size)
      .where(and(eq(size.productId, id), isSoldSize))
      .orderBy(size.position),
    db
      .select({
        id: variant.id,
        colourId: variant.colourId,
        sizeId: variant.sizeId,
        price: salePrice(variant.price, discount.percent),
        listPrice: variant.price,
        percent: discount.percent,
        stock: variant.stock,
        min: variant.leadDaysMin,
        max: variant.leadDaysMax,
      })
      .from(variant)
      .innerJoin(size, eq(size.id, variant.sizeId))
      .leftJoin(colour, eq(colour.id, variant.colourId))
      .leftJoin(discount, eq(discount.productId, variant.productId))
      .where(eq(variant.productId, id))
      .orderBy(colour.position, size.position),
    findProducts(db, { category: row.category, page: 1 }, now).then(
      async ({ items, total }) => ({
        kindTotal: total,
        related: await readCards(
          db,
          items.filter((item) => item.id !== id).slice(0, 4)
        ),
      })
    ),
  ])
  if (!card) return undefined
  const shown = {
    colours: card.colours,
    sizes,
    photos: photos.map((item) => item.photo),
    variants: variants.map(toVariant),
  }
  const shared = photoToShare(shown)
  return {
    ...card,
    ...shown,
    code: productCode(id),
    kindName,
    description,
    specs,
    customSize,
    sharePath: shared
      ? shareImagePath({
          kind: "san-pham",
          slug,
          photo: shared,
          tint: card.category.tint,
          shape,
          hanging: card.hanging,
        })
      : null,
    ...others,
  }
}

export async function listCategories(db: Db) {
  const [rows, photos] = await Promise.all([
    db
      .select({
        slug: category.slug,
        name: category.name,
        tint: category.tint,
        shape: category.shape,
        shapeActive: category.shapeActive,
        count: sql<number>`count(${product.id})::int`,
      })
      .from(category)
      .leftJoin(product, and(eq(product.categoryId, category.id), isShown))
      .groupBy(category.id)
      .orderBy(category.position, category.id),
    db
      .selectDistinctOn([product.categoryId], {
        slug: category.slug,
        hanging: product.hanging,
        photo: {
          id: photo.id,
          width: photo.width,
          height: photo.height,
          alt: productPhoto.alt,
          box: productPhoto.box,
        },
      })
      .from(productPhoto)
      .innerJoin(product, eq(product.id, productPhoto.productId))
      .innerJoin(category, eq(category.id, product.categoryId))
      .innerJoin(photo, eq(photo.id, productPhoto.photoId))
      .leftJoin(colour, eq(colour.id, productPhoto.colourId))
      .where(
        and(
          isShown,
          eq(productPhoto.role, "main"),
          isNotNull(productPhoto.box),
          hasSoldColour
        )
      )
      .orderBy(
        product.categoryId,
        product.position,
        product.id,
        colour.position
      ),
  ])
  return rows.map(({ slug, name, tint, shape, shapeActive, count }) => {
    const found = photos.find((row) => row.slug === slug)
    const shown = found?.photo ?? null
    return {
      slug,
      name,
      tint,
      shape,
      shapeActive,
      count,
      photo: shown,
      hanging: found?.hanging ?? false,
      sharePath: found
        ? shareImagePath({ kind: "danh-muc", tint, shape, ...found })
        : null,
    }
  })
}

const roomColumns = {
  slug: room.slug,
  name: room.name,
  photo: {
    id: photo.id,
    width: photo.width,
    height: photo.height,
    alt: room.alt,
    focusX: room.focusX,
    focusY: room.focusY,
  },
}

export const listRooms = (db: Db) =>
  db
    .select({
      ...roomColumns,
      count: sql<number>`count(${product.id})::int`,
    })
    .from(room)
    .innerJoin(photo, eq(photo.id, room.photoId))
    .leftJoin(
      roomProduct,
      and(eq(roomProduct.roomId, room.id), eq(roomProduct.inPhoto, true))
    )
    .leftJoin(product, and(eq(product.id, roomProduct.productId), isShown))
    .where(isNull(room.hiddenAt))
    .groupBy(room.id, photo.id)
    .orderBy(room.position, room.id)

export async function listProductIdsInRooms(db: Db) {
  const places = await db
    .selectDistinct({ id: roomProduct.productId })
    .from(roomProduct)
    .innerJoin(room, eq(room.id, roomProduct.roomId))
    .where(and(isNull(room.hiddenAt), eq(roomProduct.inPhoto, true)))
  return places.map(({ id }) => id)
}

export async function readRoom(db: Db, slug: string | undefined, now: Date) {
  const [row] = await db
    .select({ id: room.id, ...roomColumns })
    .from(room)
    .innerJoin(photo, eq(photo.id, room.photoId))
    .where(
      and(
        isNull(room.hiddenAt),
        slug === undefined ? undefined : hasSlug(room.slug, slug)
      )
    )
    .orderBy(room.position, room.id)
    .limit(1)
  if (!row) return undefined
  const { id: roomId, ...shown } = row
  const places = await db
    .select({ id: roomProduct.productId, inPhoto: roomProduct.inPhoto })
    .from(roomProduct)
    .where(eq(roomProduct.roomId, roomId))
    .orderBy(roomProduct.position)
  const cards = await listProductsById(
    db,
    places.map(({ id }) => id),
    now
  )
  const inPhoto = new Set(
    places.filter((place) => place.inPhoto).map(({ id }) => id)
  )
  const products = cards.filter(({ id }) => inPhoto.has(id))
  const onSale = products.filter((card) => !card.isSoldOut)
  return {
    ...shown,
    sharePath: shareImagePath({ kind: "theo-phong", ...shown }),
    products,
    more: cards.filter(({ id }) => !inPhoto.has(id)),
    total:
      onSale.length > 0
        ? onSale.reduce((sum, { price }) => sum + price, 0)
        : null,
    isFrom: onSale.some(({ isFrom }) => isFrom),
  }
}

export const listShopFaqs = (db: Db) =>
  db
    .select({ id: faq.id, question: faq.question, answer: faq.answer })
    .from(faq)
    .where(isNull(faq.hiddenAt))
    .orderBy(faq.position, faq.id)

export const listShowrooms = (db: Db) =>
  db
    .select({
      id: showroom.id,
      name: showroom.name,
      address: showroom.address,
    })
    .from(showroom)
    .where(isNull(showroom.hiddenAt))
    .orderBy(showroom.position, showroom.id)

export const isShownPost = and(
  isNotNull(post.publishedAt),
  isNull(post.hiddenAt)
)

const postColumns = {
  slug: post.slug,
  title: post.title,
  summary: post.summary,
  publishedAt: sql`${post.publishedAt}`.mapWith(post.publishedAt),
  cover: {
    id: photo.id,
    width: photo.width,
    height: photo.height,
    alt: sql<string>`${post.coverAlt}`,
    focusX: post.coverFocusX,
    focusY: post.coverFocusY,
  },
}

export async function listPosts(
  db: Db,
  page: number
): Promise<{ items: ShownPostSummary[]; total: number }> {
  const pageNumber = Math.max(1, Math.floor(page) || 1)
  const [total, items] = await Promise.all([
    db.$count(post, isShownPost),
    db
      .select(postColumns)
      .from(post)
      .innerJoin(photo, eq(photo.id, post.coverPhotoId))
      .where(isShownPost)
      .orderBy(desc(post.publishedAt), desc(post.id))
      .limit(postPageSize)
      .offset(Math.min((pageNumber - 1) * postPageSize, 2 ** 31)),
  ])
  return { items, total }
}

const dayInVietnam = (time: SQLWrapper) =>
  sql`(${time} at time zone 'Asia/Ho_Chi_Minh')::date`

const contentUpdatedAt = sql<Date | null>`(
  select max(${revision.createdAt}) from ${revision}
  where ${revision.entity} = 'post' and ${revision.entityId} = ${post.id}
    and ${revision.action} in ('saved', 'restored')
    and ${dayInVietnam(revision.createdAt)} > ${dayInVietnam(post.publishedAt)}
)`.mapWith(revision.createdAt)

export async function readPost(
  db: Db,
  slug: string,
  now: Date
): Promise<ShownPost | undefined> {
  const [row] = await db
    .select({
      ...postColumns,
      id: post.id,
      updatedAt: contentUpdatedAt,
      authorName: post.authorName,
      authorNote: post.authorNote,
      content: post.content,
    })
    .from(post)
    .innerJoin(photo, eq(photo.id, post.coverPhotoId))
    .where(and(isShownPost, hasSlug(post.slug, slug)))
  if (!row) return undefined
  const { id, content: stored, ...shown } = row
  const parsed = postContentSchema.safeParse(stored)
  if (!parsed.success) {
    console.error(`[db] unreadable post ${id}`, parsed.error)
    throw new Error(`post ${id} is unreadable`)
  }
  const blocks = parsed.data.content
  const [photos, cards] = await Promise.all([
    db
      .select({ id: photo.id, width: photo.width, height: photo.height })
      .from(photo)
      .where(
        inArray(
          photo.id,
          blocks.flatMap((block) =>
            block.type === "photo" ? [block.attrs.photoId] : []
          )
        )
      ),
    listProductsById(
      db,
      blocks.flatMap((block) =>
        block.type === "productCard" ? [block.attrs.productId] : []
      ),
      now
    ),
  ])
  const photoOf = new Map(photos.map((item) => [item.id, item]))
  const cardOf = new Map(cards.map((item) => [item.id, item]))
  const content = blocks.flatMap((block): ShownPostBlock[] => {
    if (block.type === "productCard") {
      const card = cardOf.get(block.attrs.productId)
      return card ? [{ type: "productCard", product: card }] : []
    }
    if (block.type !== "photo") return [block]
    const found = photoOf.get(block.attrs.photoId)
    if (!found) throw new Error(`post ${id} has a photo that does not exist`)
    return [{ type: "photo", photo: { ...found, alt: block.attrs.alt } }]
  })
  const { slug: address, cover } = shown
  return {
    ...shown,
    sharePath: shareImagePath({
      kind: "bai-viet",
      slug: address,
      photo: cover,
    }),
    content,
  }
}
