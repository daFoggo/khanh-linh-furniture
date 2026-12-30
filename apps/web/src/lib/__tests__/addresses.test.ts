import { expect, test } from "vite-plus/test"

import { directions, phone, product, readablePhone, room } from "../addresses"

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

test("the address of a product keeps the colour that is shown", () => {
  expect(product("ghe", 12).search).toEqual({ mau: 12 })
  expect(product("ghe", null).search).toEqual({})
  expect(product("ghe").search).toEqual({})
})

test("a room address and a map link encode their target", () => {
  expect(room("phong-khach").params).toEqual({ phong: "phong-khach" })
  expect(directions("12 Phố Huế, Hà Nội")).toMatchObject({
    to: "https://www.google.com/maps/search/?api=1&query=12%20Ph%E1%BB%91%20Hu%E1%BA%BF%2C%20H%C3%A0%20N%E1%BB%99i",
    target: "_blank",
    rel: "noopener",
  })
})
