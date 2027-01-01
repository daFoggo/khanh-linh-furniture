import { IconArmchair, IconPencil, IconTrash } from "@tabler/icons-react"
import { useQuery } from "@tanstack/react-query"
import { NodeViewWrapper } from "@tiptap/react"
import type { NodeViewProps } from "@tiptap/react"
import { photoUrl } from "@workspace/db/photo-sizes"
import type { PhotoMeta } from "@workspace/db/product"
import { Button } from "@workspace/ui/components/button"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@workspace/ui/components/item"
import { Photo } from "@workspace/ui/components/photo"
import { createContext, use } from "react"

import { m } from "@/paraglide/messages"
import { readBlock } from "../content"
import { postProductsQuery } from "../queries"

export type PhotoAttrs = { photoId: string; alt: string }

export const BlocksContext = createContext<{
  photoMeta: Record<string, PhotoMeta>
  onEditPhoto: (photo: PhotoAttrs) => void
}>({ photoMeta: {}, onEditPhoto: () => undefined })

const blockLook = (selected: boolean) => ({
  className:
    "my-5 rounded-tile outline-offset-4 outline-ring data-[selected=true]:outline-2",
  "data-selected": selected,
})

export function PhotoView({
  node,
  selected,
  editor,
  getPos,
  deleteNode,
}: NodeViewProps) {
  const { photoMeta, onEditPhoto } = use(BlocksContext)
  const block = readBlock("photo", node.attrs)
  if (block?.type !== "photo") return null
  const { photoId, alt } = block.attrs
  const { width, height } = photoMeta[photoId] ?? { width: 800, height: 600 }

  return (
    <NodeViewWrapper {...blockLook(selected)}>
      <div className="flex flex-col gap-2">
        <div className="w-fit max-w-full overflow-hidden rounded-tile">
          <Photo
            className="size-auto max-h-120 max-w-full"
            src={photoUrl(photoId, Math.min(800, width))}
            alt={alt}
            width={width}
            height={height}
          />
        </div>
        <div className="flex items-center gap-1">
          <span className="min-w-0 flex-1 text-sm wrap-anywhere text-muted-foreground">
            {alt}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={m.posts_photo_edit()}
            onClick={() => {
              const at = getPos()
              if (at !== undefined) editor.commands.setNodeSelection(at)
              onEditPhoto({ photoId, alt })
            }}
          >
            <IconPencil aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={m.posts_remove_photo()}
            onClick={() => {
              deleteNode()
              editor.commands.focus()
            }}
          >
            <IconTrash aria-hidden="true" />
          </Button>
        </div>
      </div>
    </NodeViewWrapper>
  )
}

export function ProductCardView({
  node,
  selected,
  editor,
  deleteNode,
}: NodeViewProps) {
  const { data: products } = useQuery(postProductsQuery)
  const product = products?.find((item) => item.id === node.attrs["productId"])
  const problem =
    (products && !product && m.posts_product_missing()) ||
    (product?.isHidden && m.posts_product_hidden()) ||
    (product && !product.isPublished && m.posts_product_draft())

  return (
    <NodeViewWrapper {...blockLook(selected)}>
      <Item data-selected className="flex-nowrap">
        <ItemMedia variant="icon">
          <IconArmchair aria-hidden="true" />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>
            {product?.name ?? `#${node.attrs["productId"]}`}
          </ItemTitle>
          <ItemDescription>
            {[product?.code, problem].filter(Boolean).join(" · ")}
          </ItemDescription>
        </ItemContent>
        <ItemActions>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={m.posts_remove_product()}
            onClick={() => {
              deleteNode()
              editor.commands.focus()
            }}
          >
            <IconTrash aria-hidden="true" />
          </Button>
        </ItemActions>
      </Item>
    </NodeViewWrapper>
  )
}
