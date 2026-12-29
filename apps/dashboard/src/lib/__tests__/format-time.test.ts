import { expect, test } from "vite-plus/test"

import { formatTime } from "../format-time"

test("a time is short, in Vietnam, with a year of four digits", () => {
  expect(formatTime(new Date("2026-12-29T17:05:00Z"))).toBe("00:05 30/12/2026")
})
