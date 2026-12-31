import type { PriceRange } from "@workspace/db/shop"

const million = 1_000_000
const form = /^(\d{1,4}(?:\.\d{1,6})?)-(\d{1,4}(?:\.\d{1,6})?)?$/

export function parsePrice(text: string): PriceRange | undefined {
  const [, low, high] = form.exec(text) ?? []
  if (low === undefined) return undefined
  const from = Math.round(Number(low) * million)
  if (high === undefined) return from > 0 ? { from } : undefined
  const to = Math.round(Number(high) * million)
  return from < to ? { from, to } : undefined
}

export const priceParam = ({ from, to }: PriceRange) =>
  `${from / million}-${to === undefined ? "" : to / million}`

export const inMillions = (price: number) =>
  (price / million).toLocaleString("vi-VN", { maximumFractionDigits: 6 })
