import { z } from "zod/mini"

import { hasUnknownMark } from "./marks.ts"
import { line, multiline } from "./text.ts"

const text = line()
const percent = z.int().check(z.gte(0), z.lte(100))
const id = z.int32().check(z.positive())

export const faqSchema = z.object({
  question: text,
  answer: multiline(1, 5000).check(
    z.refine((answer) => !hasUnknownMark(answer), {
      params: { code: "unknown-mark" },
    })
  ),
})
export type Faq = z.infer<typeof faqSchema>

export const showroomSchema = z.object({ name: text, address: text })
export type Showroom = z.infer<typeof showroomSchema>

export const roomSchema = z.object({
  slug: z.string().check(z.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)),
  name: text,
  photoId: z.string().check(z.regex(/^[0-9a-f]{32}$/)),
  alt: text,
  focusX: percent,
  focusY: percent,
  products: z
    .array(z.object({ productId: id, inPhoto: z.boolean() }))
    .check(z.maxLength(60)),
})
export type Room = z.infer<typeof roomSchema>

export const promotionSchema = z
  .object({
    name: text,
    percent: z.int().check(z.gte(1), z.lte(90)),
    startsOn: z.iso.date(),
    endsOn: z.iso.date(),
    productIds: z.array(id).check(z.maxLength(5000)),
  })
  .check(
    z.refine(({ startsOn, endsOn }) => startsOn <= endsOn, {
      path: ["endsOn"],
      params: { code: "days-out-of-order" },
    })
  )
export type Promotion = z.infer<typeof promotionSchema>
