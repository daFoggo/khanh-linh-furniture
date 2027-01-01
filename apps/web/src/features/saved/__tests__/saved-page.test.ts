import type { ShopCard } from "@workspace/db/shop"
import { expect, test } from "vite-plus/test"

import { savedCard } from "../saved-card"

const mainPhoto = {
  id: "a".repeat(32),
  width: 800,
  height: 600,
  transparent: true,
  colourId: 1,
  role: "main" as const,
  alt: "Vàng",
  focusX: 50,
  focusY: 50,
  box: { x: 0, y: 0, width: 1000, height: 1000 },
}

const card: ShopCard = {
  id: 1,
  slug: "sofa-thu",
  name: "Sofa Thử",
  material: "Vải",
  category: { slug: "sofa", tint: "sky" },
  wide: false,
  hanging: false,
  tileScale: 80,
  price: 5_000_000,
  openingColourId: 1,
  isFrom: false,
  isSoldOut: false,
  photo: mainPhoto,
  colours: [
    { id: 1, name: "Vàng", hex: "#e0a526", photo: mainPhoto },
    { id: 2, name: "Xanh", hex: "#2b5c8a", photo: null },
  ],
}

test("savedCard keeps the saved colourId when that colour has no photo of its own", () => {
  expect(savedCard(card, 2).photo?.colourId).toBe(2)
  expect(savedCard(card, 999).photo?.colourId).toBe(1)
})
