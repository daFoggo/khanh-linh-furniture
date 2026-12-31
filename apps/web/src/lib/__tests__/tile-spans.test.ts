import { expect, test } from "vite-plus/test"

import { tileSpans } from "../tile-spans"

const rowsOf = (marks: string) => {
  const spans = tileSpans(Array.from(marks, (mark) => ({ wide: mark === "w" })))
  let filled = 0
  return spans.reduce((text, span) => {
    const isStart = filled > 0 && filled % 4 === 0
    filled += span === "wide" ? 2 : 1
    return `${text}${isStart ? " " : ""}${span === "wide" ? "W" : "."}`
  }, "")
}

test.each([
  ["eight sofas mix wide and normal tiles", "wwwwwwww", "W.. ..W WW"],
  ["the best sellers of the home page", "wnnwwnnw", "W.. WW ..W"],
  ["narrow goods stay narrow", "nnnnnnnn", ".... ...."],
  ["a wide one does not leave a hole behind it", "nnnw", "...."],
  ["five", "wwwww", "W.. WW"],
  ["what cannot fill the last row is left open", "nnn", "..."],
  ["one", "w", "W"],
  ["none", "", ""],
])("%s", (_name, given, wanted) => {
  expect(rowsOf(given)).toBe(wanted)
})

const lastRowsOf = (marks: string, column = 0): number[] =>
  marks === ""
    ? [column]
    : [1, 2]
        .filter(
          (width) => width === 1 || (marks.startsWith("w") && column !== 3)
        )
        .flatMap((width) => lastRowsOf(marks.slice(1), (column + width) % 4))

test("no row has a hole when the goods can fill it, whatever the mix", () => {
  const mixes = Array.from({ length: 2 ** 8 }, (_, mix) =>
    mix.toString(2).padStart(8, "0").replaceAll("1", "w")
  )
  const holed = mixes.filter((marks) => {
    let column = 0
    const spans = tileSpans(
      Array.from(marks, (mark) => ({ wide: mark === "w" }))
    )
    for (const span of spans) {
      const width = span === "wide" ? 2 : 1
      if (column + width > 4) return true
      column = (column + width) % 4
    }
    return column !== 0 && lastRowsOf(marks).includes(0)
  })
  expect(holed).toEqual([])
})
