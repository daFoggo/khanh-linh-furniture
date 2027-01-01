import type { ShownPostBlock } from "@workspace/db/post"
import type { ShopCard } from "@workspace/db/shop"

export type ArticlePart =
  | Exclude<ShownPostBlock, { type: "productCard" }>
  | { type: "products"; products: ShopCard[] }

export function groupProducts(blocks: ShownPostBlock[]) {
  const parts: ArticlePart[] = []
  for (const block of blocks) {
    const last = parts.at(-1)
    if (block.type !== "productCard") parts.push(block)
    else if (last?.type === "products") last.products.push(block.product)
    else parts.push({ type: "products", products: [block.product] })
  }
  return parts
}
