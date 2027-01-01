import { createServerFn } from "@tanstack/react-start"

import { articleSlugSchema, articlesPageSchema } from "./schemas"
import { readArticle, readArticles } from "./server"

export const getArticles = createServerFn({ method: "GET" })
  .validator(articlesPageSchema)
  .handler(({ data }) => readArticles(data))

export const getArticle = createServerFn({ method: "GET" })
  .validator(articleSlugSchema)
  .handler(({ data }) => readArticle(data))
