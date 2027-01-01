/* oxlint-disable react/no-array-index-key -- the parts of an article have no id, and they never move while it is open */
import { Link } from "@tanstack/react-router"
import { isSafeHref } from "@workspace/db/href"
import type {
  PostInline,
  PostList,
  PostParagraph,
  PostTable,
  ShownPostPhoto,
} from "@workspace/db/post"
import type { ShopCard } from "@workspace/db/shop"
import { Photo, PhotoFigure } from "@workspace/ui/components/photo"
import { ProductGrid } from "@workspace/ui/components/product-grid"
import { TextTable } from "@workspace/ui/components/text-table"
import { cn } from "@workspace/ui/lib/utils"
import type { ReactNode } from "react"

import { ProductCard } from "@/components/product-card"
import { photoSource } from "@/lib/photo"
import { siteUrl } from "@/lib/seo"
import { m } from "@/paraglide/messages"
import { plainText } from "../blocks"
import type { ArticlePart } from "../blocks"

type QuickView = (product: ShopCard) => ReactNode

function TextLink({ href, children }: { href: string; children: ReactNode }) {
  if (!isSafeHref(href)) return children
  const home = siteUrl("/")
  const { href: to, origin } = new URL(href, home)
  const isOutside = to.startsWith("https:") && !home.startsWith(`${origin}/`)
  return (
    <Link
      to={to}
      {...(isOutside && { target: "_blank", rel: "noopener" })}
      className="rounded-sm font-medium underline underline-offset-4 hover:decoration-2"
    >
      {children}
    </Link>
  )
}

function Inline({ part }: { part: PostInline }) {
  const marks = part.marks ?? []
  let shown: ReactNode = part.type === "text" ? part.text : <br />
  if (marks.some(({ type }) => type === "italic")) shown = <em>{shown}</em>
  if (marks.some(({ type }) => type === "bold"))
    shown = <strong className="font-semibold">{shown}</strong>
  const link = marks.find((mark) => mark.type === "link")
  return link ? <TextLink href={link.attrs.href}>{shown}</TextLink> : shown
}

const Words = ({ content }: { content?: PostInline[] | undefined }) =>
  content?.map((part, place) => <Inline key={place} part={part} />)

const Paragraph = ({ content }: PostParagraph) =>
  content?.length ? (
    <p className="text-pretty">
      <Words content={content} />
    </p>
  ) : null

function Heading({
  id,
  level,
  content,
}: {
  id?: string | undefined
  level: 2 | 3
  content?: PostInline[] | undefined
}) {
  if (!content?.length) return null
  return level === 2 ? (
    <h2
      id={id}
      className="mt-4 scroll-mt-4 text-2xl leading-tight font-semibold tracking-tight text-balance first:mt-0"
    >
      <Words content={content} />
    </h2>
  ) : (
    <h3 className="mt-1 text-xl leading-snug font-semibold text-balance first:mt-0">
      <Words content={content} />
    </h3>
  )
}

function List({ list }: { list: PostList }) {
  const items = list.content.map(({ content }, place) => (
    <li key={place}>
      <div className="flex flex-col gap-2">
        {content.map((part, inside) =>
          part.type === "paragraph" ? (
            <Paragraph key={inside} {...part} />
          ) : (
            <List key={inside} list={part} />
          )
        )}
      </div>
    </li>
  ))
  return list.type === "orderedList" ? (
    <ol
      start={list.attrs?.start}
      className="flex list-decimal flex-col gap-2 pl-6"
    >
      {items}
    </ol>
  ) : (
    <ul className="flex list-disc flex-col gap-2 pl-6">{items}</ul>
  )
}

const cellsOf = (row: PostTable["content"][number] | undefined) =>
  row?.content.map(({ content }, column) => (
    <div key={column} className="flex flex-col gap-2">
      {content.map((text, inside) => (
        <Paragraph key={inside} {...text} />
      ))}
    </div>
  )) ?? []

function ArticleTable({ rows }: { rows: PostTable["content"] }) {
  const [head, ...others] = rows
  const columns = head?.content.map(plainText).filter(Boolean) ?? []
  return (
    <div className="my-3 min-w-0">
      <TextTable
        label={[m.article_table(), ...columns].join(", ")}
        head={cellsOf(head)}
        rows={others.map(cellsOf)}
      />
    </div>
  )
}

const tallest = 4 / 5

const Picture = ({ photo }: { photo: ShownPostPhoto }) => (
  <PhotoFigure className="my-3">
    <Photo
      {...photoSource(
        photo,
        "(min-width: 64rem) 56rem, (min-width: 44rem) 42rem, 100vw"
      )}
      className={
        photo.width / photo.height < tallest ? "aspect-4/5 h-auto" : "h-auto"
      }
    />
  </PhotoFigure>
)

const Products = ({
  products,
  quickView,
}: {
  products: ShopCard[]
  quickView?: QuickView
}) => (
  <ProductGrid
    columns={products.length === 1 ? 1 : 4}
    className={cn(
      "my-3",
      products.length > 1 &&
        (products.length % 2 ? "md:grid-cols-3" : "md:grid-cols-2")
    )}
  >
    {products.map((product, place) => (
      <ProductCard
        key={place}
        product={product}
        quickView={quickView?.(product)}
      />
    ))}
  </ProductGrid>
)

function Part({
  part,
  quickView,
}: {
  part: ArticlePart
  quickView?: QuickView
}) {
  switch (part.type) {
    case "paragraph":
      return <Paragraph {...part} />
    case "heading":
      return (
        <Heading id={part.id} level={part.attrs.level} content={part.content} />
      )
    case "bulletList":
    case "orderedList":
      return <List list={part} />
    case "table":
      return <ArticleTable rows={part.content} />
    case "photo":
      return <Picture photo={part.photo} />
    case "products":
      return <Products products={part.products} quickView={quickView} />
  }
}

export const ArticleText = ({
  parts,
  quickView,
}: {
  parts: ArticlePart[]
  quickView?: QuickView
}) => (
  <div className="flex min-w-0 flex-col gap-5 text-base/relaxed wrap-anywhere md:text-lg/relaxed lg:text-xl/relaxed">
    {parts.map((part, place) => (
      <Part key={place} part={part} quickView={quickView} />
    ))}
  </div>
)
