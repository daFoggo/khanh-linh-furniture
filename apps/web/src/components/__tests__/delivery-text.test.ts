import { money } from "@workspace/db/marks"
import { expect, test } from "vite-plus/test"

import { deliveryText } from "../delivery-text"

const policy = { freeShippingFrom: 5_000_000, shippingFee: 200_000 }
const free = "Miễn phí giao và lắp trong nội thành."

test("delivery is free from the amount of the settings, and below it says the fee", () => {
  expect(deliveryText(5_000_000, policy)).toBe(free)
  expect(deliveryText(4_999_999, policy)).toContain(money(200_000))
})

test("a shop without a fee says free, never a fee of nothing", () => {
  expect(deliveryText(1, { ...policy, shippingFee: 0 })).toBe(free)
})
