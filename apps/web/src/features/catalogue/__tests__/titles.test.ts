import { expect, test, vi } from "vite-plus/test"

import { catalogueHead } from "../titles"

vi.mock("@workspace/core/request/site-origin", () => ({
  siteOrigin: () => "https://shop.test",
}))

function wordsOf(loai: string | undefined, kindName?: string, trang = 1) {
  const { meta } = catalogueHead({
    loai,
    search: { trang },
    found: { total: 44, kindName, sharePath: null },
  })
  const text = JSON.stringify(meta)
  return {
    title: meta.find((tag) => tag.title)?.title,
    description: /"description","content":"([^"]*)"/.exec(text)?.[1],
  }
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
  const head = catalogueHead({
    loai: "sofa",
    search: { trang: 1 },
    found: { total: 0, kindName: "Sofa", sharePath: null },
  })
  expect(head).toEqual({ meta: [{ title: "Sofa" }] })
})
