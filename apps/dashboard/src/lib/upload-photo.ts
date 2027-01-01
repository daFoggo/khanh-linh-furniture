import type { PhotoMeta } from "@workspace/db/product"

import { photoUploadErrorKey } from "@/lib/slug"
import type { PhotoUploadErrorKey } from "@/lib/slug"
import { m } from "@/paraglide/messages"

export type UploadedPhoto = PhotoMeta & { id: string }

export const uploadErrorMessages: Record<PhotoUploadErrorKey, () => string> = {
  heic: m.products_photo_error_heic,
  too_large: m.products_photo_error_too_large,
  too_many_pixels: m.products_photo_error_too_many_pixels,
  too_slow: m.products_photo_error_too_slow,
  unsupported: m.products_photo_error_unsupported,
  broken: m.products_photo_error_broken,
  busy: m.products_photo_error_busy,
  unavailable: m.products_photo_error_unavailable,
  signed_out: m.products_photo_error_signed_out,
  forbidden: m.products_photo_error_forbidden,
  network: m.products_photo_error_network,
}

const isUploadedPhoto = (value: unknown): value is UploadedPhoto =>
  typeof value === "object" &&
  value !== null &&
  "id" in value &&
  typeof value.id === "string" &&
  "width" in value &&
  typeof value.width === "number" &&
  "height" in value &&
  typeof value.height === "number" &&
  "transparent" in value &&
  typeof value.transparent === "boolean"

const readCode = (value: unknown): string | undefined =>
  typeof value === "object" &&
  value !== null &&
  "code" in value &&
  typeof value.code === "string"
    ? value.code
    : undefined

export async function uploadPhoto(
  file: File
): Promise<{ photo: UploadedPhoto } | { error: PhotoUploadErrorKey }> {
  try {
    const response = await fetch("/dashboard/api/photos", {
      method: "POST",
      body: file,
      credentials: "same-origin",
    })
    const payload: unknown = await response.json().catch(() => undefined)
    if (!response.ok) {
      return { error: photoUploadErrorKey(response.status, readCode(payload)) }
    }
    return isUploadedPhoto(payload)
      ? { photo: payload }
      : { error: "unavailable" }
  } catch {
    return { error: "network" }
  }
}
