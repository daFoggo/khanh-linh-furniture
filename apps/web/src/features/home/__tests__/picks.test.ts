import { expect, test } from "vite-plus/test"

import { pickBest, pickHeroes, pickLead } from "../picks"

type Options = {
  photo?: "scene" | "tall" | "flat" | "none"
  wide?: boolean
  isSoldOut?: boolean
}
let id = 0
const card = (
  slug: string,
  kind: string,
  { photo = "tall", wide = false, isSoldOut = false }: Options = {}
) => ({
  id: (id += 1),
  slug,
  category: { slug: kind },
  wide,
  isSoldOut,
  photo:
    photo === "none"
      ? null
      : {
          width: 2000,
          height: 1000,
          box:
            photo === "scene"
              ? null
              : {
                  x: 0,
                  y: 0,
                  width: photo === "tall" ? 400 : 900,
                  height: 800,
                },
        },
})
const names = (cards: { slug: string }[]) => cards.map(({ slug }) => slug)

test("the large picture is a product in its room, for sale, not one that a room shows again below", () => {
  const inRoom = card("trong-phong", "ghe", { photo: "scene" })
  const goods = [
    card("cat-nen", "sofa"),
    card("het", "ghe", { photo: "scene", isSoldOut: true }),
    inRoom,
    card("sofa-rong", "sofa", { photo: "scene", wide: true }),
    card("ghe-banh", "ghe", { photo: "scene" }),
    card("ghe-sau", "ghe", { photo: "scene" }),
  ]
  expect(pickLead(goods, new Set([inRoom.id]))?.slug).toBe("ghe-banh")
  expect(pickLead(goods.slice(0, 4), new Set([inRoom.id]))?.slug).toBe(
    "sofa-rong"
  )
  expect(pickLead(goods.slice(0, 3), new Set([inRoom.id]))?.slug).toBe(
    "trong-phong"
  )
  expect(pickLead(goods.slice(0, 2), new Set())).toBeUndefined()
})

test("the tiles beside it are goods of three kinds, the upright ones first", () => {
  const ofKinds = (goods: ReturnType<typeof card>[]) => names(pickHeroes(goods))
  const goods = [
    card("sofa", "sofa", { photo: "flat" }),
    card("ghe", "ghe"),
    card("ghe-2", "ghe"),
    card("tu-het", "tu", { isSoldOut: true }),
    card("tu-phong", "tu", { photo: "scene" }),
    card("tu-chua-anh", "tu", { photo: "none" }),
    card("tu", "tu"),
    card("den", "den"),
    card("ban", "ban"),
  ]
  expect(ofKinds(goods)).toEqual(["ghe", "tu", "den"])
  expect(ofKinds(goods.slice(0, 6))).toEqual(["ghe", "sofa"])
  expect(ofKinds([])).toEqual([])
})

const best = (text: string) =>
  text.split(" ").map((slug) =>
    card(slug, slug.replace(/\d$/, "").toLowerCase(), {
      wide: slug === slug.toUpperCase(),
    })
  )

test.each([
  [
    "kinds take turns, and the wide ones stand among the others",
    "SOFA SOFA2 GHE ghe1 ghe2 ghe3 ban ban2 GIUONG tu den",
    "SOFA ghe1 ban GHE GIUONG tu den SOFA2",
  ],
  [
    "fewer wide ones leave more room for the rest",
    "SOFA ghe ghe1 ghe2 ban ban2 ban3 tu den",
    "SOFA ghe ban tu den ghe1 ban2 ghe2",
  ],
  ["a short list stays whole", "SOFA ghe GHE", "SOFA ghe GHE"],
])("%s", (_name, given, wanted) => {
  expect(names(pickBest(best(given)))).toEqual(wanted.split(" "))
})
