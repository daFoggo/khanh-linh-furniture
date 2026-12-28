import { createServerFn } from "@tanstack/react-start"
import { requireStaff } from "@workspace/auth/session"
import { faqSchema } from "@workspace/db/content"

import {
  faqChangeSchema,
  faqHiddenSchema,
  faqIdSchema,
  faqMoveSchema,
  faqRestoreSchema,
  faqVersionSchema,
} from "./schemas"
import {
  addFaq,
  bringFaqBack,
  changeFaq,
  changePlace,
  hideFaq,
  readFaqHistory,
  readFaqs,
  readOldFaq,
} from "./server"

export const getFaqs = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .handler(() => readFaqs())

export const getFaqHistory = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .validator(faqIdSchema)
  .handler(({ data }) => readFaqHistory(data.id))

export const getOldFaq = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .validator(faqVersionSchema)
  .handler(({ data }) => readOldFaq(data))

export const createFaq = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(faqSchema)
  .handler(({ context, data }) => addFaq(context.user, data))

export const updateFaq = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(faqChangeSchema)
  .handler(({ context, data }) => changeFaq(context.user, data))

export const setFaqHidden = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(faqHiddenSchema)
  .handler(({ context, data }) => hideFaq(context.user, data))

export const restoreFaq = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(faqRestoreSchema)
  .handler(({ context, data }) => bringFaqBack(context.user, data))

export const moveFaq = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(faqMoveSchema)
  .handler(({ data }) => changePlace(data))
