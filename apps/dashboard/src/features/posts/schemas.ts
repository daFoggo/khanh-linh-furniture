import { type AdminFilter, adminFilterSchema } from "@workspace/db/admin-list"
import { postSchema } from "@workspace/db/post"
import { z } from "zod/mini"

const id = z.int32().check(z.positive())

export const postsSearchSchema = adminFilterSchema
export type PostsSearch = AdminFilter

export const postIdSchema = z.object({ id })
export const postVersionSchema = z.object({ id, version: id })
export const postCreateSchema = z.object({
  post: postSchema,
  publish: z.boolean(),
})
export const postChangeSchema = z.extend(
  postVersionSchema,
  postCreateSchema.shape
)
export const postHiddenSchema = z.extend(postVersionSchema, {
  isHidden: z.boolean(),
})
export const postRestoreSchema = z.extend(postVersionSchema, { from: id })

export type PostVersion = z.infer<typeof postVersionSchema>
export type PostCreate = z.input<typeof postCreateSchema>
export type PostChange = z.input<typeof postChangeSchema>
export type PostHidden = z.input<typeof postHiddenSchema>
export type PostRestore = z.input<typeof postRestoreSchema>
