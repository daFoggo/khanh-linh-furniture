import type { ShownPostBlock } from "@workspace/db/post"
import { withoutAccents } from "@workspace/db/search"

import { plainText } from "./blocks"
import type { ArticleBlock } from "./blocks"

const toAnchor = (title: string) =>
  [
    "muc",
    ...(withoutAccents(title.normalize("NFC").toLowerCase()).match(
      /[a-z0-9]+/g
    ) ?? []),
  ]
    .join("-")
    .slice(0, 80)

export function addAnchors(blocks: ShownPostBlock[]): ArticleBlock[] {
  const used = new Set<string>()
  return blocks.map((block) => {
    if (block.type !== "heading" || block.attrs.level !== 2) return block
    const title = plainText(block)
    if (!title) return block
    const anchor = toAnchor(title)
    let id = anchor
    for (let count = 2; used.has(id); count += 1) id = `${anchor}-${count}`
    used.add(id)
    return { ...block, id }
  })
}
