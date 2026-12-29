import { expect, test } from "vite-plus/test"

import { pickBestPhoto } from "../best-photo"

const box = { x: 0, y: 0, width: 1000, height: 1000 }
const photo = { width: 400, height: 400, box }
const sofa = { category: { slug: "sofa" }, photo: { ...photo, id: "a" } }
const otherSofa = { category: { slug: "sofa" }, photo: { ...photo, id: "b" } }
const chair = { category: { slug: "ghe" }, photo: { ...photo, id: "c" } }
const uncut = {
  category: { slug: "ban" },
  photo: { ...photo, id: "d", box: null },
}

test("the photo of the best sellers is of another kind than the one beside it", () => {
  expect(pickBestPhoto([sofa, uncut, chair], "sofa")?.id).toBe("c")
  expect(pickBestPhoto([chair, sofa], "sofa")?.id).toBe("c")
})

test("with one kind among the best sellers it is the first of them", () => {
  expect(pickBestPhoto([sofa, otherSofa], "sofa")?.id).toBe("a")
  expect(pickBestPhoto([uncut], "sofa")).toBeUndefined()
})
