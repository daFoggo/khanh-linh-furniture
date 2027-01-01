import { setResponseHeader } from "@tanstack/react-start/server"
import { orUnavailable } from "@workspace/auth/unavailable"
import { ApiError } from "@workspace/core/errors/api-error"
import { db } from "@workspace/db/instance"
import { postSchema } from "@workspace/db/post"
import {
  createPost,
  listPostsAdmin,
  publishPost,
  readPostAdmin,
  readPostPhotos,
  restorePost,
  savePost,
  setPostHidden,
} from "@workspace/db/posts"
import { listPromotionProducts } from "@workspace/db/promotions"
import { listRevisions, readRevision } from "@workspace/db/revisions"
import type { User } from "@workspace/db/user"

import { tellSearchEngines } from "@/lib/index-now.server"
import type {
  PostChange,
  PostCreate,
  PostHidden,
  PostRestore,
  PostsSearch,
  PostVersion,
} from "./schemas"

const unreadable = () => new ApiError(422, { code: "unreadable" })

const refusedFields: Record<string, string> = {
  "slug-taken": "slug",
  "no-cover": "cover",
  "no-summary": "summary",
  "no-content": "content",
  "missing-photo": "content",
  "missing-product": "content",
}

function refusal(result: string) {
  if (result === "stale") return new ApiError(409, { code: "stale" })
  const field = refusedFields[result]
  if (!field) return unreadable()
  return new ApiError(result === "slug-taken" ? 409 : 422, {
    code: result,
    fields: [field],
  })
}

async function save(
  { id, version }: PostVersion,
  run: () => Promise<number | string>,
  isLeaving = false
) {
  const result = await orUnavailable(run)
  if (result === "unchanged") return { version }
  if (typeof result === "string") throw refusal(result)
  tellSearchEngines("post", id, { isLeaving })
  return { version: result }
}

export function readPosts(filter: PostsSearch) {
  setResponseHeader("Cache-Control", "private, no-store")
  return orUnavailable(() => listPostsAdmin(db, filter))
}

export function readPostProducts() {
  setResponseHeader("Cache-Control", "private, no-store")
  return orUnavailable(() => listPromotionProducts(db))
}

export async function readPostForEdit(id: number) {
  setResponseHeader("Cache-Control", "private, no-store")
  const found = await orUnavailable(() => readPostAdmin(db, id))
  if (!found) throw new ApiError(404, { code: "not_found" })
  return found
}

export function readPostHistory(id: number) {
  setResponseHeader("Cache-Control", "private, no-store")
  return orUnavailable(() => listRevisions(db, "post", id))
}

export async function readOldPost({ id, version }: PostVersion) {
  setResponseHeader("Cache-Control", "private, no-store")
  const data = await orUnavailable(() => readRevision(db, "post", id, version))
  const old = postSchema.safeParse(data)
  if (!old.success) throw unreadable()
  const photoMeta = await orUnavailable(() => readPostPhotos(db, old.data))
  return { post: old.data, photoMeta }
}

export async function addPost(user: User, { post, publish }: PostCreate) {
  const result = await orUnavailable(() =>
    createPost(db, post, { userId: user.id, publish })
  )
  if (typeof result === "string") throw refusal(result)
  tellSearchEngines("post", result)
  return { id: result }
}

export const changePost = (
  user: User,
  { id, version, post, publish }: PostChange
) =>
  save({ id, version }, () =>
    savePost(db, { id, version }, post, { userId: user.id, publish })
  )

export const publishDraftPost = (user: User, target: PostVersion) =>
  save(target, () => publishPost(db, target, user.id))

export const hidePost = (user: User, change: PostHidden) =>
  save(change, () => setPostHidden(db, change, user.id), change.isHidden)

export const bringPostBack = (user: User, change: PostRestore) =>
  save(change, () => restorePost(db, change, user.id))
