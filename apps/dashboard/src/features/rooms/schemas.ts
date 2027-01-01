import { roomSchema } from "@workspace/db/content"
import type { Room } from "@workspace/db/content"
import type { PhotoMeta } from "@workspace/db/product"
import { z } from "zod/mini"

const id = z.int32().check(z.positive())

export const roomIdSchema = z.object({ id })
export const roomVersionSchema = z.object({ id, version: id })
export const roomChangeSchema = z.extend(roomSchema, roomVersionSchema.shape)
export const roomHiddenSchema = z.extend(roomVersionSchema, {
  isHidden: z.boolean(),
})
export const roomRestoreSchema = z.extend(roomVersionSchema, { from: id })
export const roomMoveSchema = z.object({
  id,
  direction: z.enum(["up", "down"]),
})

export type RoomVersion = z.infer<typeof roomVersionSchema>
export type SavedRoom = Room &
  RoomVersion & { isHidden: boolean; photo: PhotoMeta }
export type RoomProductOption = {
  id: number
  code: string
  name: string
  categoryName: string
  isPublished: boolean
  isHidden: boolean
}
export type RoomChange = z.input<typeof roomChangeSchema>
export type RoomHidden = z.input<typeof roomHiddenSchema>
export type RoomRestore = z.input<typeof roomRestoreSchema>
export type RoomMove = z.input<typeof roomMoveSchema>
