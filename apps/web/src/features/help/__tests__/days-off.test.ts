import { expect, test } from "vite-plus/test"

import { daysOff } from "../days-off"

const now = new Date("2026-12-29T12:00:00+07:00")

test.each([
  ["yearly days come as they are", ["1/1", "30/4"], ["1/1", "30/4"]],
  [
    "days in a row become one stretch, also over the end of a month",
    ["30/1/2027", "31/1/2027", "1/2/2027", "5/2/2027"],
    ["30/1/2027 đến 1/2/2027", "5/2/2027"],
  ],
  [
    "any order, and leading zeros",
    ["04/02/2027", "3/2/2027"],
    ["3/2/2027 đến 4/2/2027"],
  ],
  [
    "a stretch over the new year",
    ["31/12/2026", "1/1/2027"],
    ["31/12/2026 đến 1/1/2027"],
  ],
  [
    "past days are left out, today stays",
    ["28/12/2026", "29/12/2026"],
    ["29/12/2026"],
  ],
  ["none", [], []],
])("%s", (_name, holidays, wanted) => {
  expect(daysOff(now, { holidays })).toEqual(wanted)
})

test("late in the evening in UTC it is already the next day in Vietnam", () => {
  const evening = new Date("2026-12-28T18:00:00Z")
  expect(daysOff(evening, { holidays: ["28/12/2026"] })).toEqual([])
})
