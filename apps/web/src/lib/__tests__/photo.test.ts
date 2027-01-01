import { expect, test } from "vite-plus/test"

import { photoSource, shareImage, sharedPhoto } from "../photo"

test("a shared photo caps width at 1200 and keeps its aspect ratio", () => {
  expect(
    sharedPhoto({
      id: "abc",
      width: 2400,
      height: 1600,
      alt: "Sofa",
    })
  ).toEqual({
    path: "/anh/abc-1200.webp",
    width: 1200,
    height: 800,
    alt: "Sofa",
  })

  expect(
    sharedPhoto({
      id: "def",
      width: 800,
      height: 600,
      alt: "Ghế",
    })
  ).toEqual({
    path: "/anh/def-800.webp",
    width: 800,
    height: 600,
    alt: "Ghế",
  })
})

test("no photo address that we write has a query, which the server refuses", () => {
  const photo = { id: "abc", width: 2400, height: 1600, alt: "Sofa" }
  const { src, srcSet } = photoSource(photo, "100vw")
  expect([src, srcSet, sharedPhoto(photo).path].join(" ")).not.toContain("?")
})

test("a share image has the size that Facebook asks for", () => {
  const path = "/anh/chia-se/san-pham/sofa-may-0123abcd.jpg"
  expect(shareImage(path, "Sofa Mây")).toEqual({
    path,
    width: 1200,
    height: 630,
    alt: "Sofa Mây",
  })
})
