import { z } from "zod/mini"

import { isSafeHref } from "./href.ts"
import type { SharePath } from "./photo-sizes.ts"
import type { ShopCard } from "./shop.ts"
import { line, optionalLine } from "./text.ts"

export const postPageSize = 12
export const maxPostBlocks = 500
export const maxPostCharacters = 100_000
export const maxPostCards = 60
export const maxPostListLevels = 3
export const maxPostTableRows = 50
export const maxPostTableColumns = 6

const controlInText = /(?![\t\r\n])\p{Cc}|\p{Cs}/u
const uncountedNodes = 2 * maxPostTableColumns * maxPostBlocks
const maxPostNodes = maxPostBlocks + maxPostCharacters + uncountedNodes
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null

export function measurePost(content: unknown) {
  const size = { blocks: 0, characters: 0, cards: 0 }
  const nodes = [content]
  for (const node of nodes) {
    if (!isRecord(node) || !Array.isArray(node["content"])) continue
    const isRow = node["type"] === "tableRow"
    const isCell =
      node["type"] === "tableHeader" || node["type"] === "tableCell"
    for (const [place, child] of node["content"].entries()) {
      const { type, text } = isRecord(child) ? child : {}
      if (type === "text" && typeof text === "string" && text)
        size.characters += text.length
      else if (type === "hardBreak") size.characters += 1
      else if (!isRow && !(isCell && place === 0)) size.blocks += 1
      if (type === "productCard") size.cards += 1
      nodes.push(child)
      if (nodes.length > maxPostNodes + 1) return size
    }
  }
  return size
}

const marksSchema = z.optional(
  z
    .array(
      z.discriminatedUnion("type", [
        z.strictObject({ type: z.literal("bold") }),
        z.strictObject({ type: z.literal("italic") }),
        z.strictObject({
          type: z.literal("link"),
          attrs: z.strictObject({
            href: z
              .string()
              .check(z.refine(isSafeHref, { params: { code: "bad-link" } })),
          }),
        }),
      ])
    )
    .check(
      z.maxLength(3),
      z.refine(
        (marks) => new Set(marks.map(({ type }) => type)).size === marks.length
      )
    )
)

const inlineSchema = z.optional(
  z.array(
    z.discriminatedUnion("type", [
      z.strictObject({
        type: z.literal("text"),
        text: z.string().check(
          z.minLength(1),
          z.refine((text) => !controlInText.test(text))
        ),
        marks: marksSchema,
      }),
      z.strictObject({ type: z.literal("hardBreak"), marks: marksSchema }),
    ])
  )
)
export type PostInline = NonNullable<z.infer<typeof inlineSchema>>[number]

const paragraphSchema = z.strictObject({
  type: z.literal("paragraph"),
  content: inlineSchema,
})
export type PostParagraph = z.infer<typeof paragraphSchema>

export type PostListItem = {
  type: "listItem"
  content: (PostParagraph | PostList)[]
}
export type PostList =
  | { type: "bulletList"; content: PostListItem[] }
  | {
      type: "orderedList"
      attrs?: { start: number } | undefined
      content: PostListItem[]
    }

function listSchema(levels: number): z.ZodMiniType<PostList, PostList> {
  const items = z
    .array(
      z.strictObject({
        type: z.literal("listItem"),
        content: z
          .array(
            levels > 1
              ? z.union([paragraphSchema, listSchema(levels - 1)])
              : paragraphSchema
          )
          .check(z.minLength(1)),
      })
    )
    .check(z.minLength(1))
  return z.discriminatedUnion("type", [
    z.strictObject({ type: z.literal("bulletList"), content: items }),
    z.strictObject({
      type: z.literal("orderedList"),
      attrs: z.optional(z.strictObject({ start: z.int32() })),
      content: items,
    }),
  ])
}

const cellContent = z.array(paragraphSchema).check(z.minLength(1))
const tableSchema = z.strictObject({
  type: z.literal("table"),
  content: z
    .array(
      z.strictObject({
        type: z.literal("tableRow"),
        content: z
          .array(
            z.discriminatedUnion("type", [
              z.strictObject({
                type: z.literal("tableHeader"),
                content: cellContent,
              }),
              z.strictObject({
                type: z.literal("tableCell"),
                content: cellContent,
              }),
            ])
          )
          .check(z.minLength(1), z.maxLength(maxPostTableColumns)),
      })
    )
    .check(
      z.minLength(1),
      z.maxLength(maxPostTableRows),
      z.refine((rows) =>
        rows.every(
          ({ content }, place) =>
            content.length === rows[0]?.content.length &&
            content.every(
              ({ type }) => type === (place === 0 ? "tableHeader" : "tableCell")
            )
        )
      )
    ),
})
export type PostTable = z.infer<typeof tableSchema>

const photoIdSchema = z.string().check(z.regex(/^[0-9a-f]{32}$/))

const contentSchema = z.strictObject({
  type: z.literal("doc"),
  content: z.array(
    z.union([
      z.discriminatedUnion("type", [
        paragraphSchema,
        z.strictObject({
          type: z.literal("heading"),
          attrs: z.strictObject({ level: z.literal([2, 3]) }),
          content: inlineSchema,
        }),
        z.strictObject({
          type: z.literal("photo"),
          attrs: z.strictObject({ photoId: photoIdSchema, alt: line() }),
        }),
        z.strictObject({
          type: z.literal("productCard"),
          attrs: z.strictObject({
            productId: z.int32().check(z.positive()),
          }),
        }),
        tableSchema,
      ]),
      listSchema(maxPostListLevels),
    ])
  ),
})
export type PostContent = z.infer<typeof contentSchema>
export type PostBlock = PostContent["content"][number]

export const postContentSchema = z.pipe(
  z.custom<PostContent>().check(
    z.refine((content) => measurePost(content).blocks <= maxPostBlocks, {
      params: { code: "too-many-blocks" },
    }),
    z.refine(
      (content) => measurePost(content).characters <= maxPostCharacters,
      { params: { code: "too-many-characters" } }
    ),
    z.refine((content) => measurePost(content).cards <= maxPostCards, {
      params: { code: "too-many-cards" },
    })
  ),
  contentSchema
)

const percent = z.int().check(z.gte(0), z.lte(100))

export const postSchema = z.object({
  slug: z.string().check(z.maxLength(200), z.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)),
  title: line(),
  summary: optionalLine(500),
  cover: z.nullable(
    z.object({
      photoId: photoIdSchema,
      alt: line(),
      focusX: percent,
      focusY: percent,
    })
  ),
  authorName: z.optional(optionalLine(80)),
  authorNote: z.optional(optionalLine(300)),
  content: postContentSchema,
})
export type Post = z.infer<typeof postSchema>

type Node = {
  type?: string | undefined
  text?: string | undefined
  content?: Node[] | undefined
}
export const hasContent = ({
  type = "",
  text = "",
  content = [],
}: Node): boolean =>
  text.trim() !== "" ||
  type === "photo" ||
  type === "productCard" ||
  content.some(hasContent)

export function publishProblem({
  cover,
  summary,
  content,
}: Pick<Post, "cover" | "summary" | "content">) {
  if (!cover) return "no-cover" as const
  if (!summary.trim()) return "no-summary" as const
  if (!hasContent(content)) return "no-content" as const
  return undefined
}

export type ShownPostPhoto = {
  id: string
  width: number
  height: number
  alt: string
}
export type ShownPostCover = ShownPostPhoto & { focusX: number; focusY: number }
export type ShownPostBlock =
  | Exclude<PostBlock, { type: "photo" | "productCard" }>
  | { type: "photo"; photo: ShownPostPhoto }
  | { type: "productCard"; product: ShopCard }
export type ShownPostSummary = {
  slug: string
  title: string
  summary: string
  publishedAt: Date
  cover: ShownPostCover
}
export type ShownPost = ShownPostSummary & {
  updatedAt: Date | null
  authorName: string | null
  authorNote: string | null
  sharePath: SharePath
  content: ShownPostBlock[]
}
