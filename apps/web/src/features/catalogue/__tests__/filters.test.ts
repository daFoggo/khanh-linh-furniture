import { expect, test } from "vite-plus/test"

import {
  canonicalPath,
  choicesOf,
  lastPage,
  pagesAround,
  toFilter,
} from "../filters"
import { parsePrice, priceParam } from "../price"
import { readListSearch, readSearchPage } from "../address"

const million = 1_000_000
const parse = (search: object) => readListSearch(Object(search))

test("strange values in the address are dropped, one by one", () => {
  expect(parse({})).toEqual({ trang: 1 })
  expect(parse({ mau: "xyz", gia: "abc", xep: "", trang: 0 })).toEqual({
    trang: 1,
  })
  expect(parse({ mau: "den", gia: "10-5", trang: 99_999_999_999 })).toEqual({
    mau: "den",
    trang: 99_999_999_999,
  })
  for (const trang of [-1, 1.5, "hai", null, 1e30])
    expect(parse({ trang }).trang).toBe(1)
})

test("a search for a number is still a text", () => {
  expect(readSearchPage(Object({ q: 2027 })).q).toBe(2027)
  expect(toFilter({ q: 2027, trang: 1 }).q).toBe("2027")
  expect(readSearchPage(Object({ q: ["a"] })).q).toBe("")
})

test("a price in the address is millions, with an open end", () => {
  expect(parsePrice("5-10")).toEqual({ from: 5 * million, to: 10 * million })
  expect(parsePrice("0-1.1")).toEqual({ from: 0, to: 1_100_000 })
  expect(parsePrice("20-")).toEqual({ from: 20 * million })
  const wrong = ["", "-", "0-", "10-5", "5-5", "a-b", "5", "1e3-", "-5"]
  expect(wrong.filter((text) => parsePrice(text))).toEqual([])
  for (const text of ["5-10", "0-1.1", "20-", "0.013-0.5"])
    expect(priceParam(parsePrice(text) ?? { from: 0 })).toBe(text)
})

const result = {
  total: 6,
  unfiltered: 9,
  hues: [
    { hue: "den" as const, count: 6 },
    { hue: "kem" as const, count: 0 },
  ],
  prices: [
    { range: { from: 0, to: 5 * million }, count: 4 },
    { range: { from: 5 * million }, count: 2 },
  ],
}

test("a choice that leads to nothing is locked, but never the chosen one", () => {
  expect(choicesOf({ mau: "kem", trang: 1 }, result).hues).toEqual([
    { value: "den", isChosen: false, isLocked: false },
    { value: "kem", isChosen: true, isLocked: false },
  ])
  expect(choicesOf({ trang: 1 }, result).hues[1]).toEqual({
    value: "kem",
    isChosen: false,
    isLocked: true,
  })
})

test("a price that is no longer in the list stands there to be taken off", () => {
  const { prices } = choicesOf({ gia: "3-7", trang: 1 }, result)
  expect(prices.map(({ value }) => value)).toEqual(["0-5", "3-7", "5-"])
  expect(prices[1]).toMatchObject({ isChosen: true, isLocked: false })
})

test("a list of fewer than five shows only what is chosen", () => {
  const few = { ...result, unfiltered: 4 }
  expect(choicesOf({ trang: 1 }, few)).toEqual({ hues: [], prices: [] })
  expect(choicesOf({ mau: "xanh", trang: 1 }, few)).toEqual({
    hues: [{ value: "xanh", isChosen: true, isLocked: false }],
    prices: [],
  })
})

test("one color alone is no choice", () => {
  const one = { ...result, hues: result.hues.slice(0, 1) }
  expect(choicesOf({ trang: 1 }, one).hues).toEqual([])
})

test("only a page without a filter stands for itself", () => {
  const path = "/danh-muc/sofa"
  expect(canonicalPath(path, { trang: 1 })).toBe(path)
  expect(canonicalPath(path, { trang: 3 })).toBe(`${path}?trang=3`)
  expect(canonicalPath(path, { trang: 3, mau: "den" })).toBe(path)
  expect(canonicalPath(path, { trang: 3, xep: "gia-tang" })).toBe(path)
})

test("the last page is at least the first", () => {
  expect([0, 1, 24, 25, 49].map(lastPage)).toEqual([1, 1, 1, 2, 3])
})

test("the pages around the open one, with gaps", () => {
  expect(pagesAround(1, 3)).toEqual([1, 2, 3])
  expect(pagesAround(6, 12)).toEqual([1, null, 5, 6, 7, null, 12])
  expect(pagesAround(3, 5)).toEqual([1, 2, 3, 4, 5])
})
