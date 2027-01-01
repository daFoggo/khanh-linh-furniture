import { createServerFn } from "@tanstack/react-start"
import { requireStaff } from "@workspace/auth/session"

import {
  postChangeSchema,
  postCreateSchema,
  postHiddenSchema,
  postIdSchema,
  postRestoreSchema,
  postsSearchSchema,
  postVersionSchema,
} from "./schemas"
import {
  addPost,
  bringPostBack,
  changePost,
  hidePost,
  publishDraftPost,
  readOldPost,
  readPostForEdit,
  readPostHistory,
  readPostProducts,
  readPosts,
} from "./server"

export const getPosts = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .validator(postsSearchSchema)
  .handler(({ data }) => readPosts(data))

export const getPostProducts = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .handler(() => readPostProducts())

export const getPost = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .validator(postIdSchema)
  .handler(({ data }) => readPostForEdit(data.id))

export const getPostHistory = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .validator(postIdSchema)
  .handler(({ data }) => readPostHistory(data.id))

export const getOldPost = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .validator(postVersionSchema)
  .handler(({ data }) => readOldPost(data))

export const createPost = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(postCreateSchema)
  .handler(({ context, data }) => addPost(context.user, data))

export const updatePost = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(postChangeSchema)
  .handler(({ context, data }) => changePost(context.user, data))

export const publishPost = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(postVersionSchema)
  .handler(({ context, data }) => publishDraftPost(context.user, data))

export const setPostHidden = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(postHiddenSchema)
  .handler(({ context, data }) => hidePost(context.user, data))

export const restorePost = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(postRestoreSchema)
  .handler(({ context, data }) => bringPostBack(context.user, data))
