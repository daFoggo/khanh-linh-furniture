import type { Settings } from "./settings.ts"

type Policy = Settings["policy"]

const money = (value: number) => `${value.toLocaleString("vi-VN")}\u00A0₫`
const days = ([from, to]: [number, number]) =>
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

const pattern = /\{([^{}]*)\}/g
const find = (name = "") => marks.find((mark) => mark === name)

export const hasUnknownMark = (text: string) =>
  text.matchAll(pattern).some(([, name]) => !find(name))

export const fillMarks = (text: string, policy: Policy) =>
  text.replaceAll(pattern, (whole, name: string) => {
    const mark = find(name)
    return mark ? values[mark](policy) : whole
  })
