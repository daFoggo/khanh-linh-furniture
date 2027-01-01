import { expect, test } from "vite-plus/test"

import { lastPage } from "../pages"
import { pagesAround } from "../pages-around"

test("the last page is at least the first", () => {
  expect([0, 1, 24, 25, 49].map((total) => lastPage(total, 24))).toEqual([
    1, 1, 1, 2, 3,
  ])
})

test("the pages around the open one, with gaps", () => {
  expect(pagesAround(1, 3)).toEqual([1, 2, 3])
  expect(pagesAround(6, 12)).toEqual([1, null, 5, 6, 7, null, 12])
  expect(pagesAround(3, 5)).toEqual([1, 2, 3, 4, 5])
})
