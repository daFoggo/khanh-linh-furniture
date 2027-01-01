import { eq } from "drizzle-orm"

import type { Db } from "../client.server.ts"
import type { Post } from "../post.ts"
import type { Product } from "../product.ts"
import { category, photo } from "../schema.server.ts"

const photoId = "a".repeat(32)

export async function prepareSample(admin: Db) {
  const [row] = await admin
    .select({ id: category.id })
    .from(category)
    .where(eq(category.slug, "sofa"))
  if (!row) throw new Error("no category")
  await admin
    .insert(photo)
    .values({ id: photoId, width: 100, height: 100, transparent: true })
  return row.id
}

export const sampleProduct = (categoryId: number): Product => ({
  slug: "sofa-an",
  name: "Sofa An",
  categoryId,
  material: "Vải bố",
  description: "Ngồi êm.",
  specs: [{ label: "Bảo hành", value: "2 năm" }],
  customSize: true,
  bestSeller: false,
  wide: true,
  hanging: false,
  tileScale: 80,
  colours: [
    { name: "Nâu", hex: "#6b4a2f", hue: "nau" },
    { name: "Kem", hex: "#efe6d5", hue: "kem" },
  ],
  sizes: [
    { name: "1m6", width: 160, depth: 80, height: 75 },
    { name: "1m8", width: 180, depth: 80, height: 75 },
  ],
  variants: [
    {
      colour: "Nâu",
      size: "1m6",
      price: 5_000_000,
      stock: { state: "in-stock" },
    },
    {
      colour: "Kem",
      size: "1m6",
      price: 5_000_000,
      stock: { state: "sold-out" },
    },
    {
      colour: "Nâu",
      size: "1m8",
      price: 6_000_000,
      stock: { state: "made-to-order", minDays: 10, maxDays: 15 },
    },
  ],
  photos: [
    {
      photoId,
      colour: "Nâu",
      role: "main",
      alt: "Sofa An màu nâu",
      focusX: 40,
      focusY: 60,
      box: { x: 10, y: 20, width: 500, height: 600 },
    },
    {
      photoId,
      colour: null,
      role: "extra",
      alt: "Mặt sau",
      focusX: 50,
      focusY: 50,
      box: null,
    },
  ],
})

export const samplePost: Post = {
  slug: "chon-sofa",
  title: "Chọn sofa cho phòng nhỏ",
  summary: "Ba điều cần đo trước khi mua.",
  cover: { photoId, alt: "Phòng khách nhỏ", focusX: 40, focusY: 60 },
  content: {
    type: "doc",
    content: [
      {
        type: "heading",
        attrs: { level: 2 },
        content: [{ type: "text", text: "Đo phòng trước" }],
      },
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Xem " },
          {
            type: "text",
            text: "các mẫu sofa",
            marks: [{ type: "link", attrs: { href: "/san-pham" } }],
          },
        ],
      },
    ],
  },
}
