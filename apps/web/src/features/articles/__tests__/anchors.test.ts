import type { ShownPostBlock } from "@workspace/db/post"
import { expect, test } from "vite-plus/test"

import { addAnchors } from "../anchors"
import { listContents, plainText } from "../blocks"

const heading = (level: 2 | 3, ...texts: string[]): ShownPostBlock => ({
  type: "heading",
  attrs: { level },
  content: texts.map((text) => ({ type: "text", text })),
})
const line = (text: string) => ({
  type: "paragraph",
  content: [{ type: "text", text }, { type: "hardBreak" }],
})
const contents = (...blocks: ShownPostBlock[]) =>
  listContents(addAnchors(blocks))

test("three headings make a list, two do not", () => {
  const two = [heading(2, "Đo phòng"), heading(3, "Lối đi"), heading(2, "Màu")]
  expect(contents(...two)).toEqual([])
  expect(contents(...two, heading(2, "Ghế ", "đôn: 1m2?"))).toEqual([
    { id: "muc-do-phong", title: "Đo phòng" },
    { id: "muc-mau", title: "Màu" },
    { id: "muc-ghe-don-1m2", title: "Ghế đôn: 1m2?" },
  ])
})

test("equal, empty and odd headings each keep an address of their own", () => {
  expect(
    contents(
      heading(2, "Màu"),
      heading(2, "MÀU"),
      heading(2),
      heading(2, "  "),
      heading(2, "???"),
      heading(2, "!"),
      heading(2, "Màu 2")
    ).map(({ id }) => id)
  ).toEqual(["muc-mau", "muc-mau-2", "muc", "muc-2", "muc-mau-2-2"])
  const long = contents(...[1, 2, 3].map(() => heading(2, "dài ".repeat(60))))
  expect(new Set(long.map(({ id }) => id)).size).toBe(3)
})

test("accents that stand apart give the same address", () => {
  const [apart] = addAnchors([heading(2, "Đệm êm".normalize("NFD"))])
  expect(apart).toMatchObject({ id: "muc-dem-em" })
})

test("the words of a cell keep a space between its lines", () => {
  expect(
    plainText({ type: "tableHeader", content: [line("Số"), line("người")] })
  ).toBe("Số người")
})
