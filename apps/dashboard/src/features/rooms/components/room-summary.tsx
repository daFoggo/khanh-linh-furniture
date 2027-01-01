import type { Room } from "@workspace/db/content"
import type { PhotoMeta } from "@workspace/db/product"
import { PlainText } from "@workspace/ui/components/plain-text"

import { PhotoLine } from "@/components/photo-line"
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
  const namesOf = (isInPhoto: boolean) =>
    room.products
      .filter((item) => item.inPhoto === isInPhoto)
      .map(({ productId }) => {
        const found = byId.get(productId)
        return found ? `${found.code} ${found.name}` : `#${productId}`
      })
      .join(", ")
  const groups = [
    [m.rooms_in_photo(), namesOf(true)],
    [m.rooms_suggested(), namesOf(false)],
  ]
    .filter(([, names]) => names)
    .map((group) => group.join(": "))
  const altText = `${m.rooms_alt()}: ${room.alt}`
  const slugText = `/theo-phong/${room.slug}`
  const photoText = photo ? ` · ${photo.width} × ${photo.height} px` : ""
  const metaText = `${m.rooms_count({ inPhoto, suggested })} · ${m.photo_focus({ x: room.focusX, y: room.focusY })}${photoText}`

  return (
    <div className="flex flex-col gap-1">
      <PlainText weight="medium">{room.name}</PlainText>
      <PlainText>{slugText}</PlainText>
      <PlainText>{metaText}</PlainText>
      <PhotoLine photoId={room.photoId} size={photo}>
        <PlainText>{altText}</PlainText>
      </PhotoLine>
      {groups.map((text) => (
        <PlainText key={text}>{text}</PlainText>
      ))}
    </div>
  )
}
