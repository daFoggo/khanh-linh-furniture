import { expect, test, vi } from "vite-plus/test"

import { describeCatalogue } from "../titles"

vi.mock("@workspace/core/request/site-origin", () => ({
  siteOrigin: () => "https://shop.test",
}))

const wordsOf = (loai?: string, kindName?: string, trang = 1) =>
  describeCatalogue({ loai, trang }, { total: 44, kindName })

test.each([
  [undefined, undefined, "Tất cả nội thất: sofa, bàn ghế, giường, tủ, đèn"],
  ["sofa", "Sofa", "Sofa phòng khách, căn hộ nhỏ và nhà phố"],
  ["khac", "Khác", "Đồ nội thất khác"],
  ["ban-chay", undefined, "Nội thất bán chạy"],
  ["dang-giam", undefined, "Nội thất đang giảm giá"],
  ["tham", "Thảm", "Thảm"],
])("the title of %s says what is there", (loai, kindName, title) => {
  expect(wordsOf(loai, kindName)).toMatchObject({
    title: `${title} | Khánh Linh`,
    description: expect.stringMatching(/^44 /),
  })
})

test("the next pages say which page they are, without the list of kinds", () => {
  expect(wordsOf(undefined, undefined, 2)).toMatchObject({
    title: "Tất cả nội thất, trang 2 | Khánh Linh",
    description:
      "44 mẫu nội thất có ảnh, giá và kích thước. Lọc theo màu, theo giá, rồi hỏi shop qua Zalo. Trang 2.",
  })
})

test("an empty list stays out of search engines and keeps a short title", () => {
  const empty = { total: 0, kindName: "Sofa" }
  expect(describeCatalogue({ loai: "sofa", trang: 1 }, empty)).toEqual({
    title: "Sofa",
  })
  expect(describeCatalogue({ loai: "sofa", trang: 2 }, empty)).toEqual({
    title: "Sofa, trang 2",
  })
})
