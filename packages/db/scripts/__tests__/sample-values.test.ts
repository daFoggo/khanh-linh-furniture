import { expect, test } from "vite-plus/test"

import { isSampleValue } from "../../src/sample-values.ts"
import { readPrototype } from "../prototype.ts"

test("every address of a showroom in the prototype is a sample", async () => {
  const { showrooms } = await readPrototype()
  const addresses = showrooms.map(([, address]) => address)
  expect(addresses).toHaveLength(2)
  for (const address of addresses) {
    expect(isSampleValue(address)).toBe(true)
    expect(isSampleValue(address.replaceAll(" ", "\u00A0"))).toBe(true)
    expect(isSampleValue(` ${address.replaceAll(" ", "  ")}\n`)).toBe(true)
  }
})

test.each([
  "0900000000",
  "0900 000 000",
  "0900.000.000",
  "chao@khanhlinh.example",
  "Bản mẫu, phải thay trước khi mở web.",
])("%s is a sample", (value) => {
  expect(isSampleValue(value)).toBe(true)
})

test.each([
  "",
  "0912345678",
  "09000000001",
  "chao@khanhlinh.vn",
  "example@khanhlinh.vn",
  "Khánh Linh",
  "12 Nguyễn Trãi, Thanh Xuân, Hà Nội",
])("%j is not a sample", (value) => {
  expect(isSampleValue(value)).toBe(false)
})
