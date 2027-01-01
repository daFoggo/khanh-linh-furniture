import { photoUrl } from "@workspace/db/photo-sizes"
import type { PhotoMeta } from "@workspace/db/product"
import { Photo } from "@workspace/ui/components/photo"
import type { ReactNode } from "react"

const saidBesideIt = ""

export function PhotoLine({
  photoId,
  size,
  children,
}: {
  photoId: string
  size: Pick<PhotoMeta, "width" | "height"> | null | undefined
  children: ReactNode
}) {
  const { width, height } = size ?? { width: 400, height: 400 }
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="size-12 shrink-0 overflow-hidden rounded-lg bg-tone">
        <Photo
          src={photoUrl(photoId, Math.min(400, width))}
          width={width}
          height={height}
          alt={saidBesideIt}
        />
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  )
}
