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

const sofaFirst = [{ slug: "sofa", photo: null }]

test("the photo of the best sellers is of another kind than the one beside it", () => {
  expect(pickBestPhoto([sofa, uncut, chair], sofaFirst)?.id).toBe("c")
  expect(pickBestPhoto([chair, sofa], sofaFirst)?.id).toBe("c")
})

test("a photo that a kind already shows is taken last", () => {
  const table = { category: { slug: "ban" }, photo: { ...photo, id: "e" } }
  const shown = { slug: "ghe", photo: chair.photo }
  const kinds = [{ slug: "sofa", photo: sofa.photo }, shown]
  expect(pickBestPhoto([sofa, chair, table], kinds)?.id).toBe("e")
  expect(pickBestPhoto([sofa, chair], kinds)?.id).toBe("c")
  expect(pickBestPhoto([sofa, otherSofa], kinds)?.id).toBe("b")
  expect(pickBestPhoto([sofa, chair, otherSofa], kinds)?.id).toBe("b")
})

test("with one kind among the best sellers it is the first of them", () => {
  expect(pickBestPhoto([sofa, otherSofa], sofaFirst)?.id).toBe("a")
  expect(pickBestPhoto([uncut], sofaFirst)).toBeUndefined()
})
