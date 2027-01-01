import { ListItem } from "@tiptap/extension-list"
import { Node, ReactNodeViewRenderer } from "@tiptap/react"
import { StarterKit } from "@tiptap/starter-kit"
import { isSafeHref } from "@workspace/db/href"

import { PhotoView, ProductCardView } from "./components/post-blocks"
import { readAttrs } from "./content"
import { ListLevels } from "./list-levels"
import { tableExtensions } from "./table"

const Photo = Node.create({
  name: "photo",
  group: "block",
  atom: true,
  addAttributes: () => ({ photoId: {}, alt: {} }),
  parseHTML: () => [
    {
      tag: "figure[data-photo]",
      getAttrs: (element) =>
        readAttrs("photo", {
          photoId: element.dataset["photo"],
          alt: element.dataset["alt"],
        }),
    },
  ],
  renderHTML: ({ node }) => [
    "figure",
    { "data-photo": node.attrs["photoId"], "data-alt": node.attrs["alt"] },
  ],
  addNodeView: () => ReactNodeViewRenderer(PhotoView),
})

const ProductCard = Node.create({
  name: "productCard",
  group: "block",
  atom: true,
  addAttributes: () => ({ productId: {} }),
  parseHTML: () => [
    {
      tag: "figure[data-product]",
      getAttrs: (element) =>
        readAttrs("productCard", {
          productId: Number(element.dataset["product"]),
        }),
    },
  ],
  renderHTML: ({ node }) => [
    "figure",
    { "data-product": node.attrs["productId"] },
  ],
  addNodeView: () => ReactNodeViewRenderer(ProductCardView),
})

export const postExtensions = [
  StarterKit.configure({
    blockquote: false,
    code: false,
    codeBlock: false,
    horizontalRule: false,
    strike: false,
    underline: false,
    listItem: false,
    heading: { levels: [2, 3] },
    link: {
      openOnClick: false,
      linkOnPaste: false,
      defaultProtocol: "https",
      isAllowedUri: isSafeHref,
    },
  }),
  ListItem.extend({
    content: "paragraph (paragraph | bulletList | orderedList)*",
  }),
  Photo,
  ProductCard,
  ...tableExtensions,
  ListLevels,
]
