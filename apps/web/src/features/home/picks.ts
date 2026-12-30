import type { ShopCard } from "@workspace/db/shop"

type Card = Pick<ShopCard, "id" | "isSoldOut" | "wide"> & {
  category: Pick<ShopCard["category"], "slug">
  photo: Pick<NonNullable<ShopCard["photo"]>, "box" | "width" | "height"> | null
}

export function pickLead<Good extends Card>(
  goods: Good[],
  inRooms: Set<number>
) {
  const scenes = goods.filter(
    ({ photo, isSoldOut }) => photo && !photo.box && !isSoldOut
  )
  const others = scenes.filter(({ id }) => !inRooms.has(id))
  return others.find(({ wide }) => !wide) ?? others[0] ?? scenes[0]
}

const heroes = 3

const isUpright = ({ photo }: Card) =>
  photo?.box
    ? photo.box.height * photo.height >= photo.box.width * photo.width
    : false

export function pickHeroes<Good extends Card>(goods: Good[]) {
  const cutOut = goods.filter(
    ({ photo, isSoldOut }) => photo?.box && !isSoldOut
  )
  const picked = new Map<string, Good>()
  for (const card of [
    ...cutOut.filter(isUpright),
    ...cutOut.filter((one) => !isUpright(one)),
  ])
    if (!picked.has(card.category.slug)) picked.set(card.category.slug, card)
  return [...picked.values()].slice(0, heroes)
}

function takeTurns<Good extends Pick<Card, "category">>(goods: Good[]) {
  const seen = new Map<string, number>()
  return goods
    .map((card) => {
      const turn = seen.get(card.category.slug) ?? 0
      seen.set(card.category.slug, turn + 1)
      return { card, turn }
    })
    .toSorted((a, b) => a.turn - b.turn)
    .map(({ card }) => card)
}

const wideFirst = [true, false, false, true, true, false, false, true]
const mostWide = wideFirst.filter(Boolean).length

export function pickBest<Good extends Pick<Card, "category" | "wide">>(
  best: Good[]
) {
  const wide = takeTurns(best.filter((card) => card.wide))
  const narrow = takeTurns(best.filter((card) => !card.wide))
  const extra = wide.splice(mostWide)
  narrow.push(...extra)
  return wideFirst.flatMap((isWide) => {
    const card = isWide
      ? (wide.shift() ?? narrow.shift())
      : (narrow.shift() ?? wide.shift())
    return card ?? []
  })
}
