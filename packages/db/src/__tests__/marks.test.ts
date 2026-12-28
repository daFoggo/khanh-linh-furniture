import { expect, test } from "vite-plus/test"

import { fillMarks, marks } from "../marks.ts"

const policy = {
  depositPercent: 30,
  freeShippingFrom: 10_000_000,
  shippingFee: 300_000,
  cityDays: [2, 4] satisfies [number, number],
  farDays: [5, 5] satisfies [number, number],
  cutoffHour: 15,
  holidays: [],
  frameWarrantyMonths: 24,
  otherWarrantyMonths: 12,
  returnDays: 7,
  opensAt: "8:30",
  closesAt: "20:00",
}

test("each mark takes its number from the settings", () => {
  const text = marks.map((mark) => `{${mark}}`).join("|")
  expect(fillMarks(text, policy)).toBe(
    "30%|2 đến 4|5|300.000\u00A0₫|10.000.000\u00A0₫|7"
  )
})

test("what is no mark stays as it is", () => {
  expect(fillMarks("{la} {toString} { {coc}", policy)).toBe(
    "{la} {toString} { 30%"
  )
})
