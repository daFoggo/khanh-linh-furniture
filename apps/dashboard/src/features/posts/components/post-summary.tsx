import { useQuery } from "@tanstack/react-query"
import type {
  Post,
  PostBlock,
  PostInline,
  PostListItem,
} from "@workspace/db/post"
import { PlainText } from "@workspace/ui/components/plain-text"

import { m } from "@/paraglide/messages"
import { postProductsQuery } from "../queries"

const wordsOf = (inline: PostInline[] = []) =>
  inline.map((part) => (part.type === "text" ? part.text : "\n")).join("")

function linesOf(
  block: PostBlock | PostListItem,
  nameOf: (id: number) => string
): string[] {
  switch (block.type) {
    case "paragraph":
    case "heading":
      return [wordsOf(block.content)]
    case "photo":
      return [m.posts_block_photo({ alt: block.attrs.alt })]
    case "productCard":
      return [m.posts_block_product({ name: nameOf(block.attrs.productId) })]
    case "listItem":
      return block.content
        .flatMap((child) => linesOf(child, nameOf))
        .map((line, place) =>
          place === 0 ? `– ${line}` : `\u00A0\u00A0\u00A0${line}`
        )
    case "bulletList":
    case "orderedList":
    default:
      return block.content.flatMap((item) => linesOf(item, nameOf))
  }
}

export function PostSummary({ post }: { post: Post }) {
  const { data: products = [] } = useQuery(postProductsQuery)
  const nameOf = (id: number) =>
    products.find((item) => item.id === id)?.name ?? `#${id}`
  const address = `/bai-viet/${post.slug}`

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <PlainText weight="medium">{post.title}</PlainText>
      <PlainText>{address}</PlainText>
      {post.summary && <PlainText>{post.summary}</PlainText>}
      {post.cover && (
        <PlainText>{m.posts_block_photo({ alt: post.cover.alt })}</PlainText>
      )}
      {post.content.content.map((block, place) => (
        <PlainText
          // oxlint-disable-next-line react/no-array-index-key -- an old version never changes its order
          key={place}
          weight={block.type === "heading" ? "medium" : "normal"}
        >
          {linesOf(block, nameOf).join("\n")}
        </PlainText>
      ))}
    </div>
  )
}
