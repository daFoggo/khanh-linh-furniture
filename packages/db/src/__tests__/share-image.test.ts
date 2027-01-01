import { expect, test } from "vite-plus/test"

import { shareImagePath } from "../share-image.server.ts"

const box = { x: 1, y: 2, width: 3, height: 4 }
const photo = { id: "a".repeat(32), box, focusX: 50, focusY: 50 }
const sofa = {
  kind: "san-pham",
  slug: "sofa-may",
  photo,
  tint: "sky",
  shape: "circle",
} as const

test("the address of a share image names its page and its version", () => {
  expect(shareImagePath(sofa)).toMatch(
    /^\/anh\/chia-se\/san-pham\/sofa-may-[0-9a-f]{8}\.jpg$/
  )
  expect(shareImagePath({ ...sofa, kind: "danh-muc", slug: "sofa" })).toMatch(
    /^\/anh\/chia-se\/danh-muc\/sofa-[0-9a-f]{8}\.jpg$/
  )
})

test("everything that is drawn changes the address, the order of the box does not", () => {
  const all = [
    sofa,
    { ...sofa, photo: { ...photo, id: "b".repeat(32) } },
    { ...sofa, photo: { ...photo, box: null } },
    { ...sofa, photo: { ...photo, box: { ...box, x: 9 } } },
    { ...sofa, photo: { ...photo, focusX: 9 } },
    { ...sofa, photo: { ...photo, focusY: 9 } },
    { ...sofa, tint: "leaf" },
    { ...sofa, tint: null },
    { ...sofa, shape: "gem" },
    { ...sofa, hanging: true },
  ].map(shareImagePath)
  expect(new Set(all).size).toBe(all.length)
  const turned = { height: 4, width: 3, y: 2, x: 1 }
  expect(shareImagePath({ ...sofa, photo: { ...photo, box: turned } })).toBe(
    all[0]
  )
})

test("a photo of a room has no box, no tint and no shape", () => {
  const room = { kind: "theo-phong", slug: "phong-khach" } as const
  const { box: _box, ...seen } = photo
  expect(shareImagePath({ ...room, photo: seen })).toBe(
    shareImagePath({
      ...room,
      photo: { ...photo, box: null },
      tint: null,
      shape: null,
    })
  )
})
