import { expect, test } from "vite-plus/test"

import { largePhoto, photoSource, shareImage } from "../photo"

test("no photo address that we write has a query, which the server refuses", () => {
  const photo = { id: "abc", width: 2400, height: 1600, alt: "Sofa" }
  const { src, srcSet } = photoSource(photo, "100vw")
  expect([src, srcSet, largePhoto(photo)].join(" ")).not.toContain("?")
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
