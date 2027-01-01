import { showroomSchema } from "@workspace/db/content"
import type { Showroom } from "@workspace/db/content"
import { z } from "zod/mini"

const id = z.int32().check(z.positive())

export const showroomIdSchema = z.object({ id })
export const showroomVersionSchema = z.object({ id, version: id })
export const showroomChangeSchema = z.extend(
  showroomSchema,
  showroomVersionSchema.shape
)
export const showroomHiddenSchema = z.extend(showroomVersionSchema, {
  isHidden: z.boolean(),
})
export const showroomRestoreSchema = z.extend(showroomVersionSchema, {
  from: id,
})
export const showroomMoveSchema = z.object({
  id,
  direction: z.enum(["up", "down"]),
})

export type ShowroomVersion = z.infer<typeof showroomVersionSchema>
export type SavedShowroom = Showroom & ShowroomVersion & { isHidden: boolean }
export type ShowroomChange = z.input<typeof showroomChangeSchema>
export type ShowroomHidden = z.input<typeof showroomHiddenSchema>
export type ShowroomRestore = z.input<typeof showroomRestoreSchema>
export type ShowroomMove = z.input<typeof showroomMoveSchema>
