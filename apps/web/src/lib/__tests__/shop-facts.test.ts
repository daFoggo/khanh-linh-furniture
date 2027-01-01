import { expect, test, vi } from "vite-plus/test"

import { realPhone, shopFacts } from "../shop-facts"

vi.mock("@workspace/core/request/site-origin", () => ({
  siteOrigin: () => "https://shop.test",
}))

test.each([
  ["0912 345 678", "+84912345678"],
  ["+84 912.345.678", "+84912345678"],
  ["1900 1234", "+8419001234"],
  ["0900 000 000", undefined],
  ["0900000000", undefined],
  ["", undefined],
  ["hỏi shop", undefined],
])("the phone %j is %j for a machine", (phone, real) => {
  expect(realPhone(phone)).toBe(real)
})

test("the shop names its phone only when it is a real one", () => {
  const [site, shop] = shopFacts("0912345678")
  expect(site).toMatchObject({
    "@type": "WebSite",
    name: "Nội thất Khánh Linh",
    alternateName: "Khánh Linh",
    url: "https://shop.test/",
  })
  expect(shop).toMatchObject({
    "@type": "Organization",
    logo: "https://shop.test/icon-512.png",
    telephone: "+84912345678",
  })
  expect(JSON.stringify(shopFacts("0900 000 000"))).not.toContain("telephone")
})
