import { expect, test } from "vite-plus/test"

import { arrival, openState } from "../opening.ts"

const policy = {
  cityDays: [2, 4] satisfies [number, number],
  cutoffHour: 16,
  holidays: ["1/1", "30/4", "01/05", "5/2/2027", "6/2/2027", "8/2/2027"],
  opensAt: "9:00",
  closesAt: "20:30",
}
const vietnam = (text: string) => new Date(`${text}+07:00`)
const day = (text: string) => vietnam(`${text}T00:00:00`)

test.each([
  ["before the cutoff", "2026-12-14T15:59:59", "2026-12-16", "2026-12-18"],
  ["at the cutoff", "2026-12-14T16:00:00", "2026-12-17", "2026-12-19"],
  ["just after midnight", "2026-12-15T00:10:00", "2026-12-17", "2026-12-19"],
  ["over a Sunday", "2026-12-18T10:00:00", "2026-12-21", "2026-12-23"],
  ["Saturday evening", "2026-12-19T18:00:00", "2026-12-23", "2026-12-25"],
  ["on a Sunday", "2026-12-20T10:00:00", "2026-12-23", "2026-12-25"],
  ["over New Year", "2026-12-30T10:00:00", "2027-01-02", "2027-01-05"],
  [
    "a yearly day with a zero",
    "2027-04-29T10:00:00",
    "2027-05-04",
    "2027-05-06",
  ],
  ["over Tet", "2027-02-04T10:00:00", "2027-02-10", "2027-02-12"],
  ["Tet of another year", "2028-02-04T10:00:00", "2028-02-07", "2028-02-09"],
])("goods arrive on working days: %s", (_name, now, from, to) => {
  expect(arrival(vietnam(now), policy)).toEqual({
    from: day(from),
    to: day(to),
  })
})

test("a shop may deliver on the same day", () => {
  expect(
    arrival(vietnam("2026-12-14T10:00:00"), { ...policy, cityDays: [0, 1] })
  ).toEqual({ from: day("2026-12-14"), to: day("2026-12-15") })
})

test.each([
  ["2026-12-14T08:59:59", "closed"],
  ["2026-12-14T09:00:00", "open"],
  ["2026-12-14T20:29:59", "open"],
  ["2026-12-14T20:30:00", "closed"],
  ["2026-12-20T10:00:00", "open"],
  ["2027-05-01T10:00:00", "holiday"],
  ["2027-02-05T22:00:00", "holiday"],
  ["2028-02-05T10:00:00", "open"],
])("at %s the showroom is %s", (now, state) => {
  expect(openState(vietnam(now), policy)).toBe(state)
})
