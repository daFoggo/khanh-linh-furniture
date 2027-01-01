import { expect, test } from "@playwright/test"

import { firstFiles, pageWeight } from "../../../tooling/page-weight"
import { originOf } from "./helpers/ports"
import { sofa } from "./helpers/products"
import { article } from "./helpers/shop"

const LIMIT = 230_000
const TOO_SMALL_TO_COMPRESS = 1024

for (const [name, path] of [
  ["home", "/"],
  ["catalogue", "/danh-muc"],
  ["search", "/tim-kiem?q=sofa"],
  ["saved", "/da-luu"],
  ["product", `/san-pham/${sofa}`],
  ["room", "/theo-phong/phong-khach"],
  ["help", "/ho-tro"],
  ["articles", "/bai-viet"],
  ["article", `/bai-viet/${article}`],
] as const) {
  test(`the first load of the ${name} page stays within the limit`, async ({
    baseURL,
  }) => {
    const { js, css, files } = await pageWeight(`${baseURL}${path}`)
    test.info().annotations.push({
      type: "weight",
      description: `${name}: ${js} js + ${css} css = ${js + css}`,
    })
    expect(js).toBeGreaterThan(0)
    expect(css).toBeGreaterThan(0)
    expect(js + css, files.join("\n")).toBeLessThanOrEqual(LIMIT)
  })
}

test("the sign-in page only writes its weight down: customers do not open it", async ({
  baseURL,
}) => {
  const { js, css } = await pageWeight(`${baseURL}/login`)
  test.info().annotations.push({
    type: "weight",
    description: `sign-in: ${js} js + ${css} css = ${js + css}`,
  })
  expect(css).toBeGreaterThan(0)
})

for (const [app, path] of [
  ["web", "/"],
  ["dashboard", "/dashboard/no-such-page"],
] as const) {
  test(`the server of ${app} sends its own scripts and styles compressed`, async ({
    request,
  }) => {
    const url = `${originOf(app)}${path}`
    const files = firstFiles(await (await request.get(url)).text())
    expect(files.length).toBeGreaterThan(1)
    for (const file of files) {
      // oxlint-disable-next-line no-await-in-loop -- a failure names one file
      const response = await request.get(new URL(file, url).href, {
        headers: { "Accept-Encoding": "br" },
      })
      // oxlint-disable-next-line no-await-in-loop -- a failure names one file
      if ((await response.body()).length < TOO_SMALL_TO_COMPRESS) continue
      expect(response.headers()["content-encoding"], file).toBe("br")
    }
  })
}
