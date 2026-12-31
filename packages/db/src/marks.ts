import type { Settings } from "./settings.ts"

type Policy = Settings["policy"]

export const money = (value: number) =>
  `${value.toLocaleString("vi-VN")}\u00A0₫`
export const days = ([from, to]: [number, number]) =>
  from === to ? String(from) : `${from} đến ${to}`

export const marks = ["coc", "ngay", "xa", "phi", "free", "tra"] as const
export type Mark = (typeof marks)[number]

const values: Record<Mark, (policy: Policy) => string> = {
  coc: ({ depositPercent }) => `${depositPercent}%`,
  ngay: ({ cityDays }) => days(cityDays),
  xa: ({ farDays }) => days(farDays),
  phi: ({ shippingFee }) => money(shippingFee),
  free: ({ freeShippingFrom }) => money(freeShippingFrom),
  tra: ({ returnDays }) => String(returnDays),
}

const known = new RegExp(`\\{(${marks.join("|")})\\}`, "g")

export const hasUnknownMark = (text: string) =>
  /[{}]/.test(text.replaceAll(known, ""))

export const fillMarks = (text: string, policy: Policy) =>
  text.replaceAll(known, (_whole, mark: Mark) => values[mark](policy))
