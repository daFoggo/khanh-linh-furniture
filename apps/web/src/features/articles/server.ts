import { notFound } from "@tanstack/react-router"
import { orUnavailable } from "@workspace/auth/unavailable"
import { db } from "@workspace/db/instance"
import { postPageSize } from "@workspace/db/post"
import { listPosts, readPost } from "@workspace/db/shop-reader"

import { lastPage } from "@/lib/pages"
import { describeArticle } from "./head"

export const readArticles = (page: number) =>
  orUnavailable(async () => {
    const { items, total } = await listPosts(db, page)
    return { items, last: lastPage(total, postPageSize) }
  })

export const readArticle = (slug: string) =>
  orUnavailable(async () => {
    const article = await readPost(db, slug, new Date())
    if (!article) throw notFound()
    return { article, page: describeArticle(article) }
  })
