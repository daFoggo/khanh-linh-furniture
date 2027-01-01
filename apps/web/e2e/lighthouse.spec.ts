import { chromium, expect, test } from "@playwright/test"

import { lighthouse } from "../../../tooling/lighthouse"
import { sofa } from "./helpers/products"
import { article } from "./helpers/shop"

for (const [name, path] of [
  ["home", "/"],
  ["catalogue", "/danh-muc"],
  ["kind", "/danh-muc/sofa"],
  ["product", `/san-pham/${sofa}`],
  ["room", "/theo-phong/phong-khach"],
  ["help", "/ho-tro"],
  ["article", `/bai-viet/${article}`],
] as const) {
  test(`Lighthouse finds no fault in the ${name} page`, async ({ baseURL }) => {
    test.setTimeout(90_000)
    const { scores, faults } = await lighthouse(
      `${baseURL}${path}`,
      chromium.executablePath()
    )
    expect(scores, faults.join("\n")).toEqual({
      accessibility: 100,
      "best-practices": 100,
      seo: 100,
    })
  })
}
