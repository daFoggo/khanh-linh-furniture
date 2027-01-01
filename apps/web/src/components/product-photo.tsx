import type { ShopCard } from "@workspace/db/shop"
import { Cutout } from "@workspace/ui/components/cutout"
import { Photo } from "@workspace/ui/components/photo"

import { photoSource } from "@/lib/photo"

export function ProductPhoto({
  photo,
  tileScale,
  sizes,
  loading = "lazy",
  fetchPriority,
  variant,
}: {
  photo: ShopCard["photo"]
  tileScale?: number
  sizes: string
  loading?: "lazy" | "eager"
  fetchPriority?: "high"
  variant?: "outline" | "plain"
}) {
  if (!photo) return null
  const source = photoSource(photo, sizes)
  return photo.box ? (
    <Cutout
      {...source}
      loading={loading}
      fetchPriority={fetchPriority}
      frame={photo.box}
      scale={tileScale}
    />
  ) : (
    <Photo
      {...source}
      loading={loading}
      fetchPriority={fetchPriority}
      focusX={photo.focusX}
      focusY={photo.focusY}
      variant={variant}
    />
  )
}
