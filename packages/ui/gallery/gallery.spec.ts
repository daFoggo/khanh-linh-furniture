import { expect, test } from "@playwright/test"
import type { Locator } from "@playwright/test"

const style = (locator: Locator, name: string) =>
  locator.evaluate(
    (element, property) => getComputedStyle(element).getPropertyValue(property),
    name
  )

test.beforeEach(async ({ page }) => {
  await page.goto("/")
  await page.evaluate(() => document.fonts.ready)
})

const letters =
  "aàáảãạăằắẳẵặâầấẩẫậbcdđeèéẻẽẹêềếểễệfghiìíỉĩịjklmnoòóỏõọôồốổỗộơờớởỡợpqrstuùúủũụưừứửữựvwxyỳýỷỹỵz"
const others = "0123456789₫×²³°%.,:;!?()/+−–—•…“”‘’&@#←→↑↓"

test("Allo holds every letter of Vietnamese and every sign of a price", async ({
  page,
}) => {
  const missing = await page.evaluate(
    async (all) => {
      await document.fonts.load("16px Allo")
      const canvas = document.createElement("canvas").getContext("2d")
      if (!canvas) throw new Error("No canvas")
      const width = (family: string, sign: string) => {
        canvas.font = `64px ${family}`
        return canvas.measureText(sign).width
      }
      return Array.from(all).filter(
        (sign) =>
          width("Allo, monospace", sign) !== width("Allo, serif", sign) ||
          (width("Allo, monospace", sign) === width("monospace", sign) &&
            width("Allo, serif", sign) === width("serif", sign))
      )
    },
    letters + letters.toUpperCase() + others
  )
  expect(missing).toEqual([])
})

for (const { width, title, heading, display, tile, pad, sec } of [
  {
    width: 390,
    title: 24,
    heading: 30,
    display: 36,
    tile: 12,
    pad: 16,
    sec: 64,
  },
  {
    width: 768,
    title: 30,
    heading: 36,
    display: 48,
    tile: 16,
    pad: 40,
    sec: 112,
  },
  {
    width: 1440,
    title: 30,
    heading: 48,
    display: 72,
    tile: 16,
    pad: 40,
    sec: 112,
  },
  {
    width: 1920,
    title: 30,
    heading: 48,
    display: 72,
    tile: 16,
    pad: 192,
    sec: 112,
  },
]) {
  test(`type, corners and margins grow with the screen: ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    const [titlePx, headingPx, displayPx, corner, padPx, secPx] =
      await Promise.all([
        style(page.locator("[data-size=title]"), "font-size"),
        style(page.locator("[data-size=heading]"), "font-size"),
        style(page.locator("[data-size=display]"), "font-size"),
        style(page.locator("[data-corner=tile]"), "border-top-left-radius"),
        style(page.locator("[data-space=pad]"), "width"),
        style(page.locator("[data-space=sec]"), "width"),
      ])
    expect([titlePx, headingPx, displayPx, corner, padPx, secPx]).toEqual(
      [title, heading, display, tile, pad, sec].map((size) => `${size}px`)
    )
  })
}

for (const [name, height] of [
  ["control-sm", 44],
  ["control", 48],
  ["control-lg", 56],
] as const) {
  test(`${name} is a pill of ${height} px`, async ({ page }) => {
    const control = page.locator(`[data-control=${name}]`)
    expect((await control.boundingBox())?.height).toBe(height)
    expect(await style(control, "border-top-left-radius")).toBe(
      `${height / 2}px`
    )
  })
}

test("every shape cuts, and all have as many points", async ({ page }) => {
  const points = await page
    .locator("[data-shape]")
    .evaluateAll((shapes) =>
      shapes.map((shape) => getComputedStyle(shape).clipPath.split(",").length)
    )
  expect(points).toHaveLength(10)
  expect(new Set(points).size).toBe(1)
  expect(points[0]).toBeGreaterThan(50)
})

for (const width of [320, 390, 1440]) {
  test(`nothing is wider than ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBeLessThanOrEqual(width)
  })
}
