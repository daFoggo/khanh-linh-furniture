import { mutationOptions, queryOptions } from "@tanstack/react-query"

import { readAgain } from "@/lib/read-again"
import {
  createPost,
  getOldPost,
  getPost,
  getPostHistory,
  getPostProducts,
  getPosts,
  publishPost,
  restorePost,
  setPostHidden,
  updatePost,
} from "./functions"
import type {
  PostChange,
  PostCreate,
  PostHidden,
  PostRestore,
  PostsSearch,
  PostVersion,
} from "./schemas"

export type PostRow = Awaited<ReturnType<typeof getPosts>>["items"][number]
export type PostDetail = Awaited<ReturnType<typeof getPost>>

export const postsQuery = (filter: PostsSearch) =>
  queryOptions({
    queryKey: ["posts", filter],
    queryFn: () => getPosts({ data: filter }),
  })

export const postProductsQuery = queryOptions({
  queryKey: ["posts", "products"],
  queryFn: () => getPostProducts(),
})

export const postDetailQuery = (id: number) =>
  queryOptions({
    queryKey: ["posts", id],
    queryFn: () => getPost({ data: { id } }),
  })

export const postHistoryQuery = (id: number) =>
  queryOptions({
    queryKey: ["posts", id, "history"],
    queryFn: () => getPostHistory({ data: { id } }),
    staleTime: 0,
  })

export const oldPostQuery = ({ id, version }: PostVersion) =>
  queryOptions({
    queryKey: ["posts", id, "history", version],
    queryFn: () => getOldPost({ data: { id, version } }),
  })

export const createPostMutation = mutationOptions({
  mutationFn: (data: PostCreate) => createPost({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const updatePostMutation = mutationOptions({
  mutationFn: (data: PostChange) => updatePost({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const publishPostMutation = mutationOptions({
  mutationFn: (data: PostVersion) => publishPost({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const hidePostMutation = mutationOptions({
  mutationFn: (data: PostHidden) => setPostHidden({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const restorePostMutation = mutationOptions({
  mutationFn: (data: PostRestore) => restorePost({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})
