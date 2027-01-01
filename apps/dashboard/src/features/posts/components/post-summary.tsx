import { useQuery } from "@tanstack/react-query"
import type {
  Post,
  PostBlock,
  PostInline,
  PostListItem,
} from "@workspace/db/post"
import type { PhotoMeta } from "@workspace/db/product"
import { PlainText } from "@workspace/ui/components/plain-text"
import { createElement, Fragment } from "react"
import type { ReactNode } from "react"

import { env } from "@/env"
import { PhotoLine } from "@/components/photo-line"
import { m } from "@/paraglide/messages"
import { postProductsQuery } from "../queries"

type Line = ReactNode

const joined = (parts: ReactNode[]) => createElement(Fragment, null, ...parts)

const hrefOf = (part?: PostInline) =>
  part?.marks?.find((mark) => mark.type === "link")?.attrs.href

function wordOf(part: PostInline, next?: PostInline): Line {
  if (part.type !== "text") return "\n"
  const has = (type: string) => part.marks?.some((mark) => mark.type === type)
  const href = hrefOf(part)
  const isEnd = href !== hrefOf(next)
  const text = href && isEnd ? `${part.text} (${href})` : part.text
  const slanted = has("italic") ? <em>{text}</em> : text
  return has("bold") ? <strong>{slanted}</strong> : slanted
}

const wordsOf = (inline: PostInline[] = []): Line =>
  joined(inline.map((part, place) => wordOf(part, inline[place + 1])))

const marked = (item: PostListItem, mark: string, nameOf: NameOf): Line[] =>
  item.content
    .flatMap((child) => linesOf(child, nameOf))
    .map((line, place) =>
      joined([place === 0 ? `${mark} ` : "\u00A0\u00A0\u00A0", line])
    )

type NameOf = (id: number) => string

function linesOf(block: PostBlock, nameOf: NameOf): Line[] {
  switch (block.type) {
    case "heading":
      return [
        joined([
          block.attrs.level === 2 ? m.posts_heading_2() : m.posts_heading_3(),
          ": ",
          wordsOf(block.content),
        ]),
      ]
    case "table":
      return block.content.map((row) =>
        joined(
          row.content.flatMap((cell, place) => [
            place > 0 && " | ",
            ...cell.content.flatMap((text, at) => [
              at > 0 && " ",
              wordsOf(text.content),
            ]),
          ])
        )
      )
    case "photo":
      return [m.posts_block_photo({ alt: block.attrs.alt })]
    case "productCard":
      return [m.posts_block_product({ name: nameOf(block.attrs.productId) })]
    case "bulletList":
      return block.content.flatMap((item) => marked(item, "–", nameOf))
    case "orderedList":
      return block.content.flatMap((item, place) =>
        marked(item, `${(block.attrs?.start ?? 1) + place}.`, nameOf)
      )
    case "paragraph":
    default:
      return [wordsOf(block.content)]
  }
}

export function PostSummary({
  post,
  photoMeta,
}: {
  post: Post
  photoMeta: Record<string, PhotoMeta>
}) {
  const { data: products = [] } = useQuery(postProductsQuery)
  const nameOf = (id: number) =>
    products.find((item) => item.id === id)?.name ?? `#${id}`
  const address = `/bai-viet/${post.slug}`

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <PlainText weight="medium">{post.title}</PlainText>
      <PlainText>{address}</PlainText>
      {post.summary && <PlainText>{post.summary}</PlainText>}
      {(post.authorName ?? post.authorNote) && (
        <PlainText>
          {[
            m.posts_author_line({
              name: post.authorName || env.VITE_APP_TITLE,
            }),
            post.authorNote,
          ]
            .filter(Boolean)
            .join(". ")}
        </PlainText>
      )}
      {post.cover && (
        <PhotoLine
          photoId={post.cover.photoId}
          size={photoMeta[post.cover.photoId]}
        >
          <PlainText>{m.posts_block_photo({ alt: post.cover.alt })}</PlainText>
          <PlainText>
            {m.photo_focus({ x: post.cover.focusX, y: post.cover.focusY })}
          </PlainText>
        </PhotoLine>
      )}
      {post.content.content.map((block, place) => {
        const text = (
          <PlainText
            // oxlint-disable-next-line react/no-array-index-key -- an old version never changes its order
            key={place}
            weight={block.type === "heading" ? "medium" : "normal"}
          >
            {joined(
              linesOf(block, nameOf).flatMap((line, at) =>
                at > 0 ? ["\n", line] : [line]
              )
            )}
          </PlainText>
        )
        if (block.type !== "photo") return text
        const { photoId } = block.attrs
        return (
          // oxlint-disable-next-line react/no-array-index-key -- an old version never changes its order
          <PhotoLine key={place} photoId={photoId} size={photoMeta[photoId]}>
            {text}
          </PhotoLine>
        )
      })}
    </div>
  )
}
