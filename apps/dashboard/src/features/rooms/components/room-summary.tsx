import type { Room } from "@workspace/db/content"
import type { PhotoMeta } from "@workspace/db/product"
import { PlainText } from "@workspace/ui/components/plain-text"

import { m } from "@/paraglide/messages"
import type { RoomProductOption } from "../schemas"

export function RoomSummary({
  room,
  photo,
  products,
}: {
  room: Room
  photo?: Pick<PhotoMeta, "width" | "height"> | null
  products: RoomProductOption[]
}) {
  const byId = new Map(products.map((item) => [item.id, item]))
  const inPhoto = room.products.filter((item) => item.inPhoto).length
  const suggested = room.products.length - inPhoto
  const labels = room.products.slice(0, 6).map((item) => {
    const found = byId.get(item.productId)
    return found ? `${found.code} ${found.name}` : `#${item.productId}`
  })
  const extra = room.products.length - labels.length
  const slugText = `/theo-phong/${room.slug}`
  const photoText = photo ? ` · ${photo.width} × ${photo.height} px` : ""
  const metaText = `${m.rooms_count({ inPhoto, suggested })} · ${room.focusX}% / ${room.focusY}%${photoText}`

  return (
    <div className="flex flex-col gap-1">
      <PlainText weight="medium">{room.name}</PlainText>
      <PlainText>{slugText}</PlainText>
      <PlainText>{metaText}</PlainText>
      {labels.length > 0 && (
        <PlainText>
          {extra > 0 ? `${labels.join(", ")} (+${extra})` : labels.join(", ")}
        </PlainText>
      )}
    </div>
  )
}
