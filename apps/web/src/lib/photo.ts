import { photoUrl, photoWidths, shareSize } from "@workspace/db/photo-sizes"
import type { SharePath } from "@workspace/db/photo-sizes"
import type { ShopPhoto } from "@workspace/db/shop"

const usual = 800
const shared = 1200

export const photoSource = (
  photo: Pick<ShopPhoto, "id" | "width" | "height" | "alt">,
  sizes: string
) => ({
  src: photoUrl(photo.id, Math.min(usual, photo.width)),
  srcSet: photoWidths(photo.width)
    .map((width) => `${photoUrl(photo.id, width)} ${width}w`)
    .join(", "),
  sizes,
  alt: photo.alt,
  width: photo.width,
  height: photo.height,
})

export function sharedPhoto(
  photo: Pick<ShopPhoto, "id" | "width" | "height" | "alt">
) {
  const width = Math.min(shared, photo.width)
  return {
    path: photoUrl(photo.id, width),
    width,
    height: Math.round((photo.height * width) / photo.width),
    alt: photo.alt,
  }
}

export const shareImage = (path: SharePath, alt: string) => ({
  path,
  ...shareSize,
  alt,
})
