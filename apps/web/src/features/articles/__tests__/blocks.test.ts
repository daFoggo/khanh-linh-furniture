import type { ShownPostBlock } from "@workspace/db/post"
import type { ShopCard } from "@workspace/db/shop"
import { expect, test } from "vite-plus/test"

import { groupProducts } from "../blocks"

const card = (id: number): ShownPostBlock => ({
  type: "productCard",
  product: {
    id,
    slug: "",
    name: "",
    material: "",
    category: { slug: "", tint: null },
    wide: false,
    hanging: false,
    tileScale: 100,
    photo: null,
    colours: [],
    price: 1,
    openingColourId: null,
    isFrom: false,
    isSoldOut: false,
  } satisfies ShopCard,
})

test("cards that follow each other stand in one row, text parts them", () => {
  const text: ShownPostBlock = { type: "paragraph" }
  const parts = groupProducts([card(1), card(2), text, card(2), card(2)])
  expect(
    parts.map((part) =>
      part.type === "products" ? part.products.map(({ id }) => id) : part.type
    )
  ).toEqual([[1, 2], "paragraph", [2, 2]])
  expect(groupProducts([])).toEqual([])
})
