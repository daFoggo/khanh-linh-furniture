import { renderToStaticMarkup } from "react-dom/server"
import { expect, test } from "vite-plus/test"

import { RoomSummary } from "../components/room-summary"

test("every product of a room is named, and the suggested ones apart", () => {
  const ids = [1, 2, 3, 4, 5, 6, 7, 8, 9]
  const html = renderToStaticMarkup(
    <RoomSummary
      room={{
        name: "Phòng khách",
        slug: "phong-khach",
        photoId: "a".repeat(32),
        alt: "Phòng khách",
        focusX: 91,
        focusY: 7,
        products: ids.map((productId) => ({
          productId,
          inPhoto: productId < 9,
        })),
      }}
      photo={{ width: 300, height: 200 }}
      products={[]}
    />
  )
  expect(html).toContain("Có trong ảnh: #1, #2, #3, #4, #5, #6, #7, #8<")
  expect(html).toContain("Gợi ý thêm: #9<")
  expect(html).toContain("Lấy nét 91% ngang, 7% dọc")
  expect(html).toContain("-300.webp")
})
