import { expect, test } from "vite-plus/test"

import { sharedPhoto } from "../photo"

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
