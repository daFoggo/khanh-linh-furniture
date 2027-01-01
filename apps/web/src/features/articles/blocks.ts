import type { ShownPostBlock } from "@workspace/db/post"
import type { ShopCard } from "@workspace/db/shop"

export type ArticleBlock = ShownPostBlock & { id?: string }
export type ArticlePart =
  | Exclude<ArticleBlock, { type: "productCard" }>
  | { type: "products"; products: ShopCard[] }

const leastForContents = 3

type Words = { type: string; text?: string; content?: Words[] | undefined }

const joinWords = ({ type, text, content }: Words): string =>
  text ??
  (type === "hardBreak"
    ? " "
    : (content ?? []).map(joinWords).join(type.startsWith("table") ? " " : ""))

export const plainText = (block: Words) =>
  joinWords(block).replaceAll(/\s+/g, " ").trim()

export function listContents(blocks: ArticleBlock[]) {
  const headings = blocks.flatMap((block) =>
    block.type === "heading" && block.id !== undefined
      ? [{ id: block.id, title: plainText(block) }]
      : []
  )
  return headings.length < leastForContents ? [] : headings
}

export function groupProducts(blocks: ArticleBlock[]) {
  const parts: ArticlePart[] = []
  for (const block of blocks) {
    const last = parts.at(-1)
    if (block.type !== "productCard") parts.push(block)
    else if (last?.type === "products") last.products.push(block.product)
    else parts.push({ type: "products", products: [block.product] })
  }
  return parts
}
