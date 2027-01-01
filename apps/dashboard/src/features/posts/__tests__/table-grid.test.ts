import { expect, test } from "vite-plus/test"

import { spreadCells } from "../table-grid"

const cell = (name: string, colSpan = 1, rowSpan = 1) => ({
  name,
  colSpan,
  rowSpan,
})
const spread = (...rows: ReturnType<typeof cell>[][]) =>
  spreadCells(rows, 6).map((row) => row.map((place) => place?.name ?? ""))

test("a plain table keeps its rows and columns", () => {
  expect(spread([cell("a"), cell("b")], [cell("c"), cell("d")])).toEqual([
    ["a", "b"],
    ["c", "d"],
  ])
})

test("a merged cell stands in its first place, and its neighbours do not move", () => {
  expect(
    spread(
      [cell("a", 2), cell("b")],
      [cell("c", 1, 2), cell("d"), cell("e")],
      [cell("f"), cell("g")]
    )
  ).toEqual([
    ["a", "", "b"],
    ["c", "d", "e"],
    ["", "f", "g"],
  ])
})

test("a short row is filled, and what only merged cells made is gone", () => {
  expect(spread([cell("a"), cell("b")], [cell("c")], [])).toEqual([
    ["a", "b"],
    ["c", ""],
  ])
  expect(spread([cell("a", 2), cell("b")], [cell("c", 2), cell("d")])).toEqual([
    ["a", "b"],
    ["c", "d"],
  ])
  expect(spread([cell("a", 1, 0), cell("b")], [cell("c")])).toEqual([
    ["a", "b"],
    ["", "c"],
  ])
})

test("a table that is too wide is still seen as too wide", () => {
  const seven = ["a", "b", "c", "d", "e", "f", "g"].map((name) => cell(name))
  expect(spread(seven)[0]).toHaveLength(7)
  expect(spread([cell("a", 1000), cell("b")], [cell("c")])).toEqual([
    ["a", "b"],
    ["c", ""],
  ])
})
