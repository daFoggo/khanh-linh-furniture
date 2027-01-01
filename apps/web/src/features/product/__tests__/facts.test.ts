import { expect, test } from "vite-plus/test"

import { describeProduct } from "../facts"
import { product } from "./sample"

test("search engines read the price and the stock that the address shows", () => {
  const { path, title, description, facts, image } = describeProduct(
    product,
    "https://shop.test"
  )
  expect(path).toBe("/san-pham/sofa-may")
  expect(title).toBe("Sofa Mây | Khánh Linh")
  expect(description).toContain("Sofa Mây, Vải.")
  expect(facts).toMatchObject([
    {
      "@type": "Product",
      name: "Sofa Mây",
      sku: "KL-0012",
      image: ["https://shop.test/anh/black-1200.webp"],
      offers: {
        price: 6_000_000,
        priceCurrency: "VND",
        availability: "https://schema.org/MadeToOrder",
        url: "https://shop.test/san-pham/sofa-may",
      },
    },
  ])
  expect(image).toEqual({
    path: "/anh/black-1200.webp",
    width: 1200,
    height: 900,
    alt: "black",
  })
  expect(
    describeProduct({ ...product, photos: [] }, "https://shop.test").image
  ).toBeUndefined()
})
