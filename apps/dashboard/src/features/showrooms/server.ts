import { setResponseHeader } from "@tanstack/react-start/server"
import { orUnavailable } from "@workspace/auth/unavailable"
import { ApiError } from "@workspace/core/errors/api-error"
import { showroomSchema } from "@workspace/db/content"
import type { Showroom } from "@workspace/db/content"
import { db } from "@workspace/db/instance"
import { listRevisions, readRevision } from "@workspace/db/revisions"
import {
  createShowroom,
  listShowrooms,
  moveShowroom,
  restoreShowroom,
  saveShowroom,
  setShowroomHidden,
} from "@workspace/db/showrooms"
import type { User } from "@workspace/db/user"
import type { z } from "zod/mini"

import type {
  showroomChangeSchema,
  showroomHiddenSchema,
  ShowroomMove,
  ShowroomRestore,
  ShowroomVersion,
} from "./schemas"

const unreadable = () => new ApiError(422, { code: "unreadable" })

export function readShowrooms() {
  setResponseHeader("Cache-Control", "private, no-store")
  return orUnavailable(() => listShowrooms(db))
}

export function readShowroomHistory(id: number) {
  setResponseHeader("Cache-Control", "private, no-store")
  return orUnavailable(() => listRevisions(db, "showroom", id))
}

export async function readOldShowroom({ id, version }: ShowroomVersion) {
  setResponseHeader("Cache-Control", "private, no-store")
  const data = await orUnavailable(() =>
    readRevision(db, "showroom", id, version)
  )
  const old = showroomSchema.safeParse(data)
  if (!old.success) throw unreadable()
  return old.data
}

export async function addShowroom(user: User, values: Showroom) {
  await orUnavailable(() => createShowroom(db, values, user.id))
}

async function save(
  run: () => Promise<number | "stale" | "unreadable" | "unchanged">
): Promise<void> {
  const result = await orUnavailable(run)
  if (result === "stale") throw new ApiError(409, { code: "stale" })
  if (result === "unreadable") throw unreadable()
}

export const changeShowroom = (
  user: User,
  { id, version, ...values }: z.output<typeof showroomChangeSchema>
) => save(() => saveShowroom(db, { id, version }, values, user.id))

export const hideShowroom = (
  user: User,
  change: z.output<typeof showroomHiddenSchema>
) => save(() => setShowroomHidden(db, change, user.id))

export const bringShowroomBack = (user: User, change: ShowroomRestore) =>
  save(() => restoreShowroom(db, change, user.id))

export async function changeShowroomPlace({ id, direction }: ShowroomMove) {
  await orUnavailable(() => moveShowroom(db, id, direction))
}
