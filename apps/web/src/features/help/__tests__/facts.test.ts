import { expect, test, vi } from "vite-plus/test"

import { storeFacts } from "../facts"

vi.mock("@workspace/core/request/site-origin", () => ({
  siteOrigin: () => "https://shop.test",
}))

const sample = { name: "Hà Nội", address: "45 Xuân Thủy, Cầu Giấy" }
const real = { name: "Huế", address: "12 Lê Lợi" }
const policy = { opensAt: "9:00", closesAt: "20:30" }
const phone = "0912 345 678"

test("a showroom with a real address and phone is a store with its hours", () => {
  const stores = storeFacts({
    seller: { phone },
    policy,
    showrooms: [sample, real, { name: "Trống", address: " " }],
  })
  expect(stores).toMatchObject([
    {
      "@type": "FurnitureStore",
      name: "Nội thất Khánh Linh, Huế",
      telephone: "+84912345678",
      address: { streetAddress: "12 Lê Lợi", addressCountry: "VN" },
      openingHoursSpecification: { opens: "09:00", closes: "20:30" },
    },
  ])
})

test("a sample phone leaves every showroom out", () => {
  const seller = { phone: "0900 000 000" }
  expect(storeFacts({ seller, policy, showrooms: [real] })).toEqual([])
})
