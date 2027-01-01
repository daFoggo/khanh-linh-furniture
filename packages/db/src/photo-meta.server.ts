import { inArray } from "drizzle-orm"

import type { Db, Tx } from "./client.server.ts"
import { photoFile, photoWidths } from "./photo-sizes.ts"
import type { PhotoMeta } from "./product.ts"
import { photo } from "./schema.server.ts"

export async function readPhotoMeta(
  db: Db | Tx,
  photoIds: string[]
): Promise<Record<string, PhotoMeta>> {
  const rows = await db
    .select({
      id: photo.id,
      width: photo.width,
      height: photo.height,
      transparent: photo.transparent,
    })
    .from(photo)
    .where(inArray(photo.id, photoIds))
  return Object.fromEntries(rows.map(({ id, ...meta }) => [id, meta]))
}

export async function isKnownPhoto(db: Db, file: string) {
  const id = file.slice(0, 32)
  const { [id]: known } = await readPhotoMeta(db, [id])
  return (
    known !== undefined &&
    photoWidths(known.width).some((width) => photoFile(id, width) === file)
  )
}
