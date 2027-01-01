import { expect, test } from "vite-plus/test"

import { insideSentence } from "../text"

test.each([
  ["Đèn", "đèn"],
  ["Vải, chân gỗ", "vải, chân gỗ"],
  ["MDF phủ sồi", "MDF phủ sồi"],
  ["Ổ", "ổ"],
  ["", ""],
])("%j inside a sentence is %j", (words, inside) => {
  expect(insideSentence(words)).toBe(inside)
})
