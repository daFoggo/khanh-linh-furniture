import { createHash } from "node:crypto"

import type { SharePath } from "./photo-sizes.ts"
import type { Box } from "./product.ts"
import { pickVariant, scenePhoto, type ShopProduct } from "./shop.ts"

const layoutVersion = 1

export const shareKinds = [
  "san-pham",
  "danh-muc",
  "theo-phong",
  "bai-viet",
] as const
export type ShareKind = (typeof shareKinds)[number]

export function photoToShare(
  product: Pick<ShopProduct, "sizes" | "variants" | "photos">
) {
  const { photos } = pickVariant({ ...product, colours: [] }, {})
  return scenePhoto(photos, photos[0]) ?? photos[0]
}

export function shareImagePath({
  kind,
  slug,
  photo: { id, box = null, focusX = 50, focusY = 50 },
  tint = null,
  shape = null,
  hanging = false,
}: {
  kind: ShareKind
  slug: string
  photo: { id: string; box?: Box | null; focusX?: number; focusY?: number }
  tint?: string | null
  shape?: string | null
  hanging?: boolean
}): SharePath {
  const edges = box && [box.x, box.y, box.width, box.height]
  const drawn = [layoutVersion, id, edges, focusX, focusY, tint, shape, hanging]
  const version = createHash("sha256")
    .update(JSON.stringify(drawn))
    .digest("hex")
    .slice(0, 8)
  return `/anh/chia-se/${kind}/${slug}-${version}.jpg`
}
