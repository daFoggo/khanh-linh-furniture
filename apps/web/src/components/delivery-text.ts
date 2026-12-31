import { money } from "@workspace/db/marks"
import type { Settings } from "@workspace/db/settings"

import { m } from "@/paraglide/messages"

export const deliveryText = (
  price: number,
  {
    freeShippingFrom,
    shippingFee,
  }: Pick<Settings["policy"], "freeShippingFrom" | "shippingFee">
) =>
  price >= freeShippingFrom || shippingFee === 0
    ? m.product_delivery_free()
    : m.product_delivery_fee({ amount: money(shippingFee) })
