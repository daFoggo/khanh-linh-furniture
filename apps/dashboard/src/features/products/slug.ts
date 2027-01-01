export { photoUploadErrorKey, toSlug } from "@/lib/slug"
export type { PhotoUploadErrorKey } from "@/lib/slug"

const tileScalePresets: Record<string, number> = {
  sofa: 90,
  ghe: 78,
  ban: 84,
  giuong: 92,
  tu: 85,
  den: 80,
  khac: 100,
}

export function defaultTileScale(categorySlug: string | undefined): number {
  return (categorySlug && tileScalePresets[categorySlug]) || 100
}

export type CutoutErrorKey =
  | "not_configured"
  | "not_found"
  | "invalid_crop"
  | "cutout_opaque"
  | "cutout_failed"
  | "busy"
  | "too_large"
  | "too_slow"
  | "signed_out"
  | "forbidden"
  | "network"
  | "unavailable"

const cutoutCodeMap: Record<string, CutoutErrorKey> = {
  not_configured: "not_configured",
  not_found: "not_found",
  invalid_crop: "invalid_crop",
  cutout_opaque: "cutout_opaque",
  cutout_failed: "cutout_failed",
  busy: "busy",
  too_large: "too_large",
  too_slow: "too_slow",
  signed_out: "signed_out",
}

export function cutoutErrorKey(status: number, code?: string): CutoutErrorKey {
  if (status === 401 || code === "signed_out") return "signed_out"
  if (status === 403) return "forbidden"
  const mapped = code ? cutoutCodeMap[code] : undefined
  if (mapped) return mapped
  if (status === 404) return "not_found"
  if (status === 400) return "invalid_crop"
  if (status === 413) return "too_large"
  if (status === 408) return "too_slow"
  if (status === 422) return "cutout_opaque"
  if (status === 502) return "cutout_failed"
  if (status === 503) return "busy"
  if (status === 0) return "network"
  return "unavailable"
}
