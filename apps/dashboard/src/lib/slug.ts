export function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replaceAll("đ", "d")
    .normalize("NFD")
    .replaceAll(/\p{Mark}/gu, "")
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-+|-+$/g, "")
}

export type PhotoUploadErrorKey =
  | "heic"
  | "too_large"
  | "too_many_pixels"
  | "too_slow"
  | "unsupported"
  | "broken"
  | "busy"
  | "unavailable"
  | "signed_out"
  | "forbidden"
  | "network"

const uploadCodeMap: Record<string, PhotoUploadErrorKey> = {
  heic: "heic",
  too_large: "too_large",
  too_many_pixels: "too_many_pixels",
  too_slow: "too_slow",
  unsupported: "unsupported",
  broken: "broken",
  busy: "busy",
  unavailable: "unavailable",
  signed_out: "signed_out",
}

export function photoUploadErrorKey(
  status: number,
  code?: string
): PhotoUploadErrorKey {
  if (status === 401 || code === "signed_out") return "signed_out"
  if (status === 403) return "forbidden"
  const mapped = code ? uploadCodeMap[code] : undefined
  if (mapped) return mapped
  if (status === 413) return "too_large"
  if (status === 408) return "too_slow"
  if (status === 503) return "busy"
  if (status === 0) return "network"
  return "unavailable"
}
