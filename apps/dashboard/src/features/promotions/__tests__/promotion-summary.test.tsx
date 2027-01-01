import { renderToStaticMarkup } from "react-dom/server"
import { expect, test } from "vite-plus/test"

import { PromotionSummary } from "../components/promotion-summary"

test("every product of a sale is named", () => {
  const html = renderToStaticMarkup(
    <PromotionSummary
      promotion={{
        name: "Tết",
        percent: 10,
        startsOn: "2027-01-01",
        endsOn: "2027-01-02",
        productIds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      }}
      products={[]}
    />
  )
  expect(html).toContain("#1, #2, #3, #4, #5, #6, #7, #8, #9, #10<")
})
