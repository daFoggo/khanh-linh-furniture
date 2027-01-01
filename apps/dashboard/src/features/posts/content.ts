import type { JSONContent } from "@tiptap/react"
import { postContentSchema } from "@workspace/db/post"
import type { PostBlock } from "@workspace/db/post"

const allowedAttrs: Record<string, string[]> = {
  heading: ["level"],
  orderedList: ["start"],
  photo: ["photoId", "alt"],
  productCard: ["productId"],
  link: ["href"],
}
const refusedCharacters = /(?![\t\r\n])\p{Cc}|\p{Cs}/gu

function attrsOf({ type = "", attrs }: Pick<JSONContent, "type" | "attrs">) {
  const names = allowedAttrs[type]
  if (!names) return {}
  const kept = Object.fromEntries(names.map((name) => [name, attrs?.[name]]))
  if (type === "orderedList" && !isStart(kept["start"])) kept["start"] = 1
  return { attrs: kept }
}

const isStart = (start: unknown) =>
  typeof start === "number" &&
  Number.isInteger(start) &&
  Math.abs(start) < 2 ** 31

const clean = ({
  type,
  text,
  marks,
  content,
  attrs,
}: JSONContent): JSONContent => ({
  ...(type && { type }),
  ...attrsOf({ ...(type && { type }), ...(attrs && { attrs }) }),
  ...(text !== undefined && { text: text.replaceAll(refusedCharacters, " ") }),
  ...(marks?.length && {
    marks: marks.map((mark) => ({ type: mark.type, ...attrsOf(mark) })),
  }),
  ...(content?.length && { content: content.map(clean) }),
})

const withHeaderRow = (table: JSONContent): JSONContent => ({
  ...table,
  content: table.content?.map((row, place) => ({
    ...row,
    content: row.content?.map((cell) => ({
      ...cell,
      type: place === 0 ? "tableHeader" : "tableCell",
    })),
  })),
})

export function toPostContent({ content = [] }: JSONContent): JSONContent {
  const last = content.findLastIndex(
    (block) => block.type !== "paragraph" || block.content?.length
  )
  return {
    type: "doc",
    content: content
      .slice(0, last + 1)
      .map(clean)
      .map((block) => (block.type === "table" ? withHeaderRow(block) : block)),
  }
}

export function readAttrs(type: "photo" | "productCard", attrs: unknown) {
  const block = readBlock(type, attrs)
  return (block && "attrs" in block && block.attrs) || false
}

export function readBlock(
  type: "photo" | "productCard",
  attrs: unknown
): PostBlock | undefined {
  const block: unknown = { type, attrs }
  return postContentSchema.safeParse({ type: "doc", content: [block] }).data
    ?.content[0]
}
