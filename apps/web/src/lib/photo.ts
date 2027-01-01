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

export const largePhoto = ({ id, width }: Pick<ShopPhoto, "id" | "width">) =>
  photoUrl(id, Math.min(shared, width))

export const shareImage = (path: SharePath, alt: string) => ({
  path,
  ...shareSize,
  alt,
})
