import { z } from "zod/mini"

import { line, multiline, optionalLine } from "./text.ts"

const text = line()
const long = multiline(1, 20_000)
const later = optionalLine()
const money = z.int().check(z.gte(0), z.maximum(2_000_000_000))
const count = z.int().check(z.gte(0), z.maximum(365))
const clock = z.string().check(z.regex(/^([01]?\d|2[0-3]):[0-5]\d$/))
const range = z.tuple([count, count]).check(
  z.refine(([from, to]) => from <= to, {
    params: { code: "days-out-of-order" },
  })
)

const daysInMonth = [0, 31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

const isRealHoliday = (value: string) => {
  const match = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/.exec(value)
  if (!match) return false
  const day = Number(match[1])
  const month = Number(match[2])
  const year = match[3] ? Number(match[3]) : undefined
  if (month < 1 || month > 12 || day < 1) return false
  if (year === undefined) return day <= (daysInMonth[month] ?? 0)
  if (year < 1970 || year > 2200) return false
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

const toMinutes = (time: string) => {
  const [hour, minute] = time.split(":").map(Number)
  return (hour ?? 0) * 60 + (minute ?? 0)
}

export const settingKeys = ["policy", "seller", "legal"] as const
export type SettingKey = (typeof settingKeys)[number]
export const settingKeySchema = z.enum(settingKeys)

export const settingSchemas = {
  policy: z
    .object({
      depositPercent: z.int().check(z.gte(0), z.lte(100)),
      freeShippingFrom: money,
      shippingFee: money,
      cityDays: range,
      farDays: range,
      cutoffHour: z.int().check(z.gte(0), z.lte(23)),
      holidays: z.array(
        z.string().check(
          z.refine(isRealHoliday, {
            params: { code: "invalid-holiday" },
          })
        )
      ),
      frameWarrantyMonths: count,
      otherWarrantyMonths: count,
      returnDays: count,
      opensAt: clock,
      closesAt: clock,
    })
    .check(
      z.refine(
        ({ opensAt, closesAt }) => toMinutes(opensAt) < toMinutes(closesAt),
        {
          path: ["closesAt"],
          params: { code: "hours-out-of-order" },
        }
      )
    ),
  seller: z.object({
    name: text,
    address: later,
    taxCode: later,
    phone: z.string().check(z.trim(), z.regex(/^\d([ .]?\d){7,14}$/)),
    email: z.email(),
    zalo: z.string().check(z.regex(/^\d{9,15}$/)),
  }),
  legal: z.object({ privacy: long, complaints: long }),
}
export const settingsSchema = z.object(settingSchemas)
export type Settings = z.infer<typeof settingsSchema>
