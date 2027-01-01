import { orUnavailable } from "@workspace/auth/unavailable"
import { db } from "@workspace/db/instance"
import { fillMarks } from "@workspace/db/marks"
import { arrival, openState } from "@workspace/db/opening"
import {
  listProducts,
  listShopFaqs,
  listShowrooms,
} from "@workspace/db/shop-reader"

import { readShopSettings } from "@/lib/settings.server"
import { dayName } from "@/lib/day-name"
import { daysOff } from "./days-off"
import { describeHelp } from "./facts"
import { pickDelivered } from "./pick-delivered"

export const readHelp = () =>
  orUnavailable(async () => {
    const now = new Date()
    const [{ policy, seller, legal }, faqs, showrooms, best] =
      await Promise.all([
        readShopSettings(),
        listShopFaqs(db),
        listShowrooms(db),
        listProducts(db, { bestSeller: true, page: 1 }, now),
      ])
    const { from, to } = arrival(now, policy)
    return {
      policy,
      seller,
      legal,
      arrives: { from: dayName(from), to: dayName(to) },
      daysOff: daysOff(now, policy),
      opening: openState(now, policy),
      faqs: faqs.map(({ id, question, answer }) => ({
        id,
        question,
        answer: fillMarks(answer, policy),
      })),
      showrooms,
      page: describeHelp({ policy, seller, showrooms }),
      delivered: pickDelivered(best.items),
    }
  })
