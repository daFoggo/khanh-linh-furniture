import { createHash } from "node:crypto"

import type { SharePath } from "./photo-sizes.ts"
import type { Box } from "./product.ts"

const layoutVersion = 1

export function shareImagePath({
  kind,
  slug,
  photo: { id, box = null, focusX = 50, focusY = 50 },
  tint = null,
  shape = null,
}: {
  kind: "san-pham" | "danh-muc" | "theo-phong" | "bai-viet"
  slug: string
  photo: { id: string; box?: Box | null; focusX?: number; focusY?: number }
  tint?: string | null
  shape?: string | null
}): SharePath {
  const edges = box && [box.x, box.y, box.width, box.height]
  const drawn = [layoutVersion, id, edges, focusX, focusY, tint, shape]
  const version = createHash("sha256")
    .update(JSON.stringify(drawn))
    .digest("hex")
    .slice(0, 8)
  return `/anh/chia-se/${kind}/${slug}-${version}.jpg`
}
