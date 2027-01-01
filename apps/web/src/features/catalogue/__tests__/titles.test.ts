import { expect, test, vi } from "vite-plus/test"

import { catalogueHead, describeCatalogue } from "../titles"

vi.mock("@workspace/core/request/site-origin", () => ({
  siteOrigin: () => "https://shop.test",
}))

const wordsOf = (loai?: string, kindName?: string, trang = 1) => {
  const page = describeCatalogue({ loai, trang }, { total: 44, kindName })
  return { title: page?.title, description: page?.description }
}

test.each([
  [undefined, undefined, "Tất cả nội thất: sofa, bàn ghế, giường, tủ, đèn"],
  ["sofa", "Sofa", "Sofa phòng khách, căn hộ nhỏ và nhà phố"],
  ["khac", "Khác", "Đồ nội thất khác"],
  ["ban-chay", undefined, "Nội thất bán chạy"],
  ["dang-giam", undefined, "Nội thất đang giảm giá"],
  ["tham", "Thảm", "Thảm"],
])("the title of %s says what is there", (loai, kindName, title) => {
  expect(wordsOf(loai, kindName).title).toBe(`${title} | Khánh Linh`)
  expect(wordsOf(loai, kindName).description).toMatch(/^44 /)
})

test("the next pages say which page they are, without the list of kinds", () => {
  expect(wordsOf(undefined, undefined, 2)).toEqual({
    title: "Tất cả nội thất, trang 2 | Khánh Linh",
    description:
      "44 mẫu nội thất có ảnh, giá và kích thước. Lọc theo màu, theo giá, rồi hỏi shop qua Zalo. Trang 2.",
  })
})

test("an empty list stays out of search engines and keeps a short title", () => {
  const page = describeCatalogue(
    { loai: "sofa", trang: 1 },
    { total: 0, kindName: "Sofa" }
  )
  expect(page).toBeNull()
  const found = { page, kindName: "Sofa" }
  expect(catalogueHead({ loai: "sofa", trang: 1, found })).toEqual({
    meta: [{ title: "Sofa" }],
  })
  expect(catalogueHead({ loai: "sofa", trang: 2, found })).toEqual({
    meta: [{ title: "Sofa, trang 2" }],
  })
})
