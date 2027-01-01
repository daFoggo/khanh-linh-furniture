import { queryOptions } from "@tanstack/react-query"

import { getArticle, getArticles } from "./functions"

export const articlesQuery = (page: number) =>
  queryOptions({
    queryKey: ["articles", page],
    queryFn: () => getArticles({ data: page }),
  })

export const articleQuery = (slug: string) =>
  queryOptions({
    queryKey: ["article", slug],
    queryFn: () => getArticle({ data: slug }),
  })
