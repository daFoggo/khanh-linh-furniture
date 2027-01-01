import { expect, test } from "vite-plus/test"

import {
  cutoutErrorKey,
  defaultTileScale,
  photoUploadErrorKey,
  toSlug,
} from "../slug"

test("toSlug folds Vietnamese đ/Đ, trims outer hyphens and handles empty strings", () => {
  expect(toSlug("Sofa Đẹp (Mới!)")).toBe("sofa-dep-moi")
  expect(toSlug("  ---Bàn gỗ óc chó--- ")).toBe("ban-go-oc-cho")
  expect(toSlug("!!!")).toBe("")
})

test("defaultTileScale returns presets for every category including khac fallback", () => {
  expect(defaultTileScale("sofa")).toBe(90)
  expect(defaultTileScale("ghe")).toBe(78)
  expect(defaultTileScale("khac")).toBe(100)
  expect(defaultTileScale("unknown")).toBe(100)
  expect(defaultTileScale(undefined)).toBe(100)
})

test("photoUploadErrorKey maps all upload server responses", () => {
  expect(photoUploadErrorKey(422, "heic")).toBe("heic")
  expect(photoUploadErrorKey(422, "unsupported")).toBe("unsupported")
  expect(photoUploadErrorKey(422, "broken")).toBe("broken")
  expect(photoUploadErrorKey(422, "too_many_pixels")).toBe("too_many_pixels")
  expect(photoUploadErrorKey(413)).toBe("too_large")
  expect(photoUploadErrorKey(408)).toBe("too_slow")
  expect(photoUploadErrorKey(503)).toBe("busy")
  expect(photoUploadErrorKey(401)).toBe("signed_out")
  expect(photoUploadErrorKey(403)).toBe("forbidden")
  expect(photoUploadErrorKey(0)).toBe("network")
  expect(photoUploadErrorKey(500)).toBe("unavailable")
})

test("cutoutErrorKey maps all cutout server responses", () => {
  expect(cutoutErrorKey(503, "not_configured")).toBe("not_configured")
  expect(cutoutErrorKey(503, "busy")).toBe("busy")
  expect(cutoutErrorKey(404, "not_found")).toBe("not_found")
  expect(cutoutErrorKey(400, "invalid_crop")).toBe("invalid_crop")
  expect(cutoutErrorKey(422, "cutout_opaque")).toBe("cutout_opaque")
  expect(cutoutErrorKey(502, "cutout_failed")).toBe("cutout_failed")
  expect(cutoutErrorKey(413)).toBe("too_large")
  expect(cutoutErrorKey(408)).toBe("too_slow")
  expect(cutoutErrorKey(401)).toBe("signed_out")
  expect(cutoutErrorKey(403)).toBe("forbidden")
  expect(cutoutErrorKey(0)).toBe("network")
  expect(cutoutErrorKey(500)).toBe("unavailable")
})
