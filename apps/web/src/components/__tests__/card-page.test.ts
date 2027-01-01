import type { ShopPhoto } from "@workspace/db/shop"
import { expect, test } from "vite-plus/test"

import { cardPage } from "../card-page"

const photo = (colourId: number | null): ShopPhoto => ({
  id: "a",
  colourId,
  role: "main",
  alt: "",
  width: 1,
  height: 1,
  transparent: true,
  focusX: 50,
  focusY: 50,
  box: null,
})

const search = (shown: ShopPhoto | null, openingColourId: number | null) =>
  cardPage({ slug: "sofa", photo: shown, openingColourId }).search

test("a card names its colour only when the page would open another one", () => {
  expect(search(photo(1), 1)).toEqual({})
  expect(search(photo(2), 1)).toEqual({ mau: 2 })
  expect(search(photo(null), 1)).toEqual({})
  expect(search(photo(null), null)).toEqual({})
  expect(search(null, 1)).toEqual({})
})
