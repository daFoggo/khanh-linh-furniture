import type { Hue } from "@workspace/db/shop"

import { m } from "@/paraglide/messages"

export const hueLabels: Record<Hue, () => string> = {
  nau: m.products_hue_nau,
  xam: m.products_hue_xam,
  kem: m.products_hue_kem,
  den: m.products_hue_den,
  xanh: m.products_hue_xanh,
  vang: m.products_hue_vang,
}
