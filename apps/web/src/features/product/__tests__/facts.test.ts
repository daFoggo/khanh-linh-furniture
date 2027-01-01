import { expect, test, vi } from "vite-plus/test"

import { describeProduct } from "../facts"
import { product } from "./sample"

vi.mock("@workspace/core/request/site-origin", () => ({
  siteOrigin: () => "https://shop.test",
}))

const spaces = (text: string) => text.replaceAll("\u00A0", " ")

const describe = (changes: Partial<typeof product> = {}) =>
  describeProduct({ ...product, ...changes }, "https://shop.test")

test("the title names the material, and no name is cut", () => {
  expect(describe().path).toBe("/san-pham/sofa-may")
  expect(describe().title).toBe("Sofa Mây, vải | Khánh Linh")
  expect(describe({ material: "MDF phủ sồi" }).title).toBe(
    "Sofa Mây, MDF phủ sồi | Khánh Linh"
  )
  const name = "Sofa góc ".repeat(12).trim()
  expect(describe({ name }).title).toContain(name)
})

test("staff's own description wins over the one made from the facts", () => {
  expect(spaces(describe().description)).toBe(
    "Sofa Mây: vải, rộng 180 × sâu 80 × cao 75 cm, 2 màu. Xem ảnh, giá từng màu và hỏi shop qua Zalo."
  )
  const plain = describe({ colours: product.colours.slice(0, 1) })
  expect(spaces(plain.description)).toBe(
    "Sofa Mây: vải, rộng 180 × sâu 80 × cao 75 cm. Xem ảnh, giá và hỏi shop qua Zalo."
  )
  expect(describe({ description: " Êm.\n\nBền. " }).description).toBe(
    "Êm. Bền."
  )
})

test("a product with choices lists each with its price, photo and address", () => {
  const [group, steps] = describe().facts
  expect(group).toMatchObject({
    "@type": "ProductGroup",
    name: "Sofa Mây",
    productGroupID: "KL-0012",
    variesBy: ["https://schema.org/color", "https://schema.org/size"],
    image: ["black", "cream", "side", "room"].map(
      (id) => `https://shop.test/anh/${id}-1200.webp`
    ),
  })
  const variants = JSON.parse(JSON.stringify(group?.hasVariant))
  expect(variants).toHaveLength(product.variants.length)
  product.variants.forEach((variant, index) => {
    expect(variants[index]).toMatchObject({
      "@type": "Product",
      sku: `KL-0012-${variant.id}`,
      image: [
        `https://shop.test/anh/${variant.colourId === 10 ? "black" : "cream"}-1200.webp`,
      ],
      offers: {
        price: variant.price,
        priceCurrency: "VND",
        url: `https://shop.test/san-pham/sofa-may?mau=${variant.colourId}&co=${variant.sizeId}`,
      },
    })
  })
  expect(steps?.itemListElement).toMatchObject([
    { name: "Trang chủ" },
    { name: "Sofa", item: "https://shop.test/danh-muc/sofa" },
    { name: "Sofa Mây", item: "https://shop.test/san-pham/sofa-may" },
  ])
})

test("a product with one choice is one offer at its own address", () => {
  const [only] = describe({ variants: product.variants.slice(0, 1) }).facts
  expect(only).toMatchObject({
    "@type": "Product",
    sku: "KL-0012",
    offers: {
      "@type": "Offer",
      price: product.variants[0]?.price,
      url: "https://shop.test/san-pham/sofa-may",
    },
  })
  expect(only?.hasVariant).toBeUndefined()
})

test("the image to share is the one that the server drew", () => {
  expect(describe().image).toBeUndefined()
  const sharePath = "/anh/chia-se/san-pham/sofa-may-0a1b2c3d.jpg"
  expect(describe({ sharePath }).image).toEqual({
    path: sharePath,
    width: 1200,
    height: 630,
    alt: "Sofa Mây",
  })
})
