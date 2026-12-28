import { z } from "zod/mini"

const text = z.string().check(z.trim(), z.minLength(1), z.maxLength(200))
const long = z.string().check(z.trim(), z.minLength(1), z.maxLength(20_000))
const later = z.string().check(z.trim(), z.maxLength(200))
const money = z.int().check(z.gte(0), z.maximum(2_000_000_000))
const count = z.int().check(z.gte(0), z.maximum(365))
const clock = z.string().check(z.regex(/^([01]?\d|2[0-3]):[0-5]\d$/))
const range = z
  .tuple([count, count])
  .check(z.refine(([from, to]) => from <= to, { error: "days-out-of-order" }))

export const settingSchemas = {
  policy: z.object({
    depositPercent: z.int().check(z.gte(0), z.lte(100)),
    freeShippingFrom: money,
    shippingFee: money,
    cityDays: range,
    farDays: range,
    cutoffHour: z.int().check(z.gte(0), z.lte(23)),
    holidays: z.array(
      z.string().check(z.regex(/^\d{1,2}\/\d{1,2}(\/\d{4})?$/))
    ),
    frameWarrantyMonths: count,
    otherWarrantyMonths: count,
    returnDays: count,
    opensAt: clock,
    closesAt: clock,
  }),
  seller: z.object({
    name: text,
    address: later,
    taxCode: later,
    phone: text,
    email: z.email(),
    zalo: z.string().check(z.regex(/^\d{9,15}$/)),
  }),
  legal: z.object({ privacy: long, complaints: long }),
}
export const settingsSchema = z.object(settingSchemas)
export const settingKeys = Object.keys(settingSchemas)
export type Settings = z.infer<typeof settingsSchema>
