import { expect, test } from "vite-plus/test"

import { dayName } from "../day-name"

test.each([
  ["2026-12-31T00:00:00+07:00", "thứ Năm 31/12"],
  ["2027-01-04T23:59:00+07:00", "thứ Hai 4/1"],
])("%s reads %s", (time, name) => {
  expect(dayName(new Date(time))).toBe(name)
})
