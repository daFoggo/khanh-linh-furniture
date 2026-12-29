import { expect, test } from "vite-plus/test"

import { phone, readablePhone } from "../addresses"

test.each([
  ["0900000111", "0900 000 111", "tel:0900000111"],
  ["090.000.0111", "0900 000 111", "tel:0900000111"],
  ["09 0000 0111", "0900 000 111", "tel:0900000111"],
  ["1900 1234", "1900 1234", "tel:19001234"],
  ["024.3999.8888", "024.3999.8888", "tel:02439998888"],
])("the phone %s reads %s and dials %s", (stored, shown, address) => {
  expect(readablePhone(stored)).toBe(shown)
  expect(phone(stored).to).toBe(address)
})
