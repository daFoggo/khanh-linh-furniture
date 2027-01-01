import { z } from "zod/mini"

export const articlesPageSchema = z.int().check(z.positive())
export const articleSlugSchema = z.string()
