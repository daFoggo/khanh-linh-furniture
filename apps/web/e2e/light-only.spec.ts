import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { sofa } from "./helpers/products"
import { openAs } from "./helpers/sign-in"

async function colorsOn(page: Page, colorScheme: "light" | "dark") {
  await page.emulateMedia({ colorScheme })
  return page.evaluate(() =>
    Array.from(document.querySelectorAll("body, body *"), (element) => {
      const { color, backgroundColor, borderTopColor } =
        getComputedStyle(element)
      return `${element.tagName} ${color} ${backgroundColor} ${borderTopColor}`
    })
  )
}

const white = /^rgb\(255, 255, 255\)$/
const canvas = /^oklch\(0\.967 /

for (const [path, surface] of [
  ["/", white],
  ["/danh-muc", white],
  ["/tim-kiem?q=sofa", white],
  ["/da-luu", white],
  [`/san-pham/${sofa}`, white],
  ["/theo-phong/phong-khach", white],
  ["/ho-tro", white],
  ["/login", canvas],
  ["/%", white],
  ["/dashboard/", canvas],
] as const) {
  test(`${path} is light on a dark device, also with an old cookie`, async ({
    page,
    baseURL,
  }) => {
    if (path.startsWith("/dashboard")) await openAs(page, "lan", path)
    await page
      .context()
      .addCookies([{ name: "theme", value: "dark", url: baseURL }])
    await page.goto(baseURL + path, { waitUntil: "networkidle" })
    await expect(page.locator("html")).toHaveCSS("color-scheme", "light")
    await expect(page.locator("body")).toHaveCSS("background-color", surface)
    const light = await colorsOn(page, "light")
    expect(await colorsOn(page, "dark")).toEqual(light)
  })
}
