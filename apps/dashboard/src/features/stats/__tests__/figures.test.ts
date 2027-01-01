import { expect, test } from "vite-plus/test"

import {
  barHeight,
  changeOf,
  fillDay,
  nameOfSlot,
  percentText,
  shareOf,
} from "../figures"

test("a change is a whole percent, and there is none without numbers before", () => {
  expect(changeOf(150, 100)).toBe(50)
  expect(changeOf(1, 3)).toBe(-67)
  expect(changeOf(0, 8)).toBe(-100)
  expect(changeOf(5, 5)).toBe(0)
  expect(changeOf(5, 0)).toBeUndefined()
  expect(changeOf(0, 0)).toBeUndefined()
})

test("a share never divides by zero, and a small one is not called nothing", () => {
  expect(shareOf(1, 3)).toBeCloseTo(33.33, 1)
  expect(shareOf(0, 0)).toBe(0)
  expect(percentText(shareOf(1, 3))).toBe("33%")
  expect(percentText(shareOf(0, 3))).toBe("0%")
  expect(percentText(shareOf(1, 50_000))).toBe("<1%")
  expect(percentText(shareOf(49_999, 50_000))).toBe(">99%")
  expect(percentText(shareOf(3, 3))).toBe("100%")
})

test("one visitor beside 50,000 still has a bar, and nobody has none", () => {
  expect(barHeight(50_000, 50_000)).toBe(100)
  expect(barHeight(1, 50_000)).toBe(3)
  expect(barHeight(0, 50_000)).toBe(0)
  expect(barHeight(0, 0)).toBe(0)
})

test("the hours of today that are still to come are named but hold no number", () => {
  const counts = { visitors: 1, views: 2, asks: 0 }
  const slots = fillDay([
    { at: "2027-01-02T00:00", ...counts },
    { at: "2027-01-02T01:00", ...counts },
  ])
  expect(slots).toHaveLength(24)
  expect(slots[1]).toEqual({ at: "2027-01-02T01:00", counts: { ...counts } })
  expect(slots[2]).toEqual({ at: "2027-01-02T02:00", counts: undefined })
  expect(slots[23]?.at).toBe("2027-01-02T23:00")
  const days = fillDay([{ at: "2027-01-02", ...counts }])
  expect(days).toEqual([{ at: "2027-01-02", counts }])
})

test("a slot has a short name for the axis and a full one to read", () => {
  expect(nameOfSlot("2027-01-02T09:00")).toEqual({
    short: "9h",
    full: "9h đến 10h",
  })
  expect(nameOfSlot("2027-01-02T23:00").full).toBe("23h đến 24h")
  expect(nameOfSlot("2027-01-02")).toEqual({
    short: "02/01",
    weekday: "T7",
    full: "Thứ Bảy, 02/01/2027",
  })
  expect(nameOfSlot("2027-01-03").weekday).toBe("CN")
  expect(nameOfSlot("2026-12")).toEqual({
    short: "T12",
    full: "Tháng 12/2026",
  })
})
