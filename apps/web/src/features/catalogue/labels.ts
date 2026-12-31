import type { Hue } from "@workspace/db/shop"

import { m } from "@/paraglide/messages"
import { inMillions, parsePrice } from "./price"

export const hueNames: Record<Hue, () => string> = {
  nau: m.hue_nau,
  xam: m.hue_xam,
  kem: m.hue_kem,
  den: m.hue_den,
  xanh: m.hue_xanh,
  vang: m.hue_vang,
}

export const hueColours: Record<Hue, string> = {
  nau: "#7a4a2c",
  xam: "#a9aaac",
  kem: "#ece5d6",
  den: "#1c1d1f",
  xanh: "#3f5f8f",
  vang: "#d9a021",
}

export function priceName(param: string) {
  const { from, to } = parsePrice(param) ?? { from: 0 }
  if (to === undefined) return m.price_above({ from: inMillions(from) })
  if (from === 0) return m.price_below({ to: inMillions(to) })
  return m.price_between({ from: inMillions(from), to: inMillions(to) })
}
