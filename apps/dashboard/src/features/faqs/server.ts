import { setResponseHeader } from "@tanstack/react-start/server"
import { orUnavailable } from "@workspace/auth/unavailable"
import { ApiError } from "@workspace/core/errors/api-error"
import { faqSchema } from "@workspace/db/content"
import type { Faq } from "@workspace/db/content"
import {
  createFaq,
  listFaqs,
  moveFaq,
  restoreFaq,
  saveFaq,
  setFaqHidden,
} from "@workspace/db/faqs"
import { db } from "@workspace/db/instance"
import { listRevisions, readRevision } from "@workspace/db/revisions"
import type { User } from "@workspace/db/user"
import type { z } from "zod/mini"

import type {
  faqChangeSchema,
  faqHiddenSchema,
  FaqMove,
  FaqRestore,
  FaqVersion,
} from "./schemas"

const unreadable = () => new ApiError(422, { code: "unreadable" })

export function readFaqs() {
  setResponseHeader("Cache-Control", "private, no-store")
  return orUnavailable(() => listFaqs(db))
}

export function readFaqHistory(id: number) {
  setResponseHeader("Cache-Control", "private, no-store")
  return orUnavailable(() => listRevisions(db, "faq", id))
}

export async function readOldFaq({ id, version }: FaqVersion) {
  setResponseHeader("Cache-Control", "private, no-store")
  const data = await orUnavailable(() => readRevision(db, "faq", id, version))
  const old = faqSchema.safeParse(data)
  if (!old.success) throw unreadable()
  return old.data
}

export async function addFaq(user: User, values: Faq) {
  await orUnavailable(() => createFaq(db, values, user.id))
}

async function save(
  run: () => Promise<number | "stale" | "unreadable" | "unchanged">
): Promise<void> {
  const result = await orUnavailable(run)
  if (result === "stale") throw new ApiError(409, { code: "stale" })
  if (result === "unreadable") throw unreadable()
}

export const changeFaq = (
  user: User,
  { id, version, ...values }: z.output<typeof faqChangeSchema>
) => save(() => saveFaq(db, { id, version }, values, user.id))

export const hideFaq = (user: User, change: z.output<typeof faqHiddenSchema>) =>
  save(() => setFaqHidden(db, change, user.id))

export const bringFaqBack = (user: User, change: FaqRestore) =>
  save(() => restoreFaq(db, change, user.id))

export async function changePlace({ id, direction }: FaqMove) {
  await orUnavailable(() => moveFaq(db, id, direction))
}
