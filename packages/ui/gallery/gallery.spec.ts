import { expect, test } from "@playwright/test"
import type { Locator, Page } from "@playwright/test"

import { setLargeText } from "../../../tooling/large-text"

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

for (const width of [320, 390, 820, 1440]) {
  test(`nothing is wider than ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBeLessThanOrEqual(width)
  })
}

const heights = {
  comfortable: { sm: 44, default: 48, lg: 56 },
  compact: { sm: 32, default: 40, lg: 48 },
}

const measure = (page: Page, density: string, size: string) =>
  page
    .locator(`[data-density=${density}] [data-size=${size}]`)
    .evaluateAll((controls) =>
      controls.map((control) => ({
        name: control.getAttribute("aria-label") ?? control.textContent,
        isInput: control.tagName === "INPUT",
        height: control.getBoundingClientRect().height,
        radius: getComputedStyle(control).borderTopLeftRadius,
      }))
    )

for (const isTouch of [false, true]) {
  test.describe(isTouch ? "with a finger" : "with a mouse", () => {
    test.use({ hasTouch: isTouch, isMobile: isTouch })

    for (const density of ["comfortable", "compact"] as const) {
      for (const size of ["sm", "default", "lg"] as const) {
        const height = heights[isTouch ? "comfortable" : density][size]
        test(`${density} ${size} is ${height} px high, with round ends`, async ({
          page,
        }) => {
          const controls = await measure(page, density, size)
          expect(controls.length).toBeGreaterThanOrEqual(6)
          for (const control of controls) {
            expect(control.height, control.name ?? "").toBe(height)
            if (!control.isInput)
              expect(control.radius, control.name ?? "").toBe(`${height / 2}px`)
          }
        })
      }
    }
  })
}

test("a pressed button draws its corners in to 8 px, and a large one to 12", async ({
  page,
}) => {
  await page.addStyleTag({ content: "* { transition: none !important }" })
  const press = async (size: string) => {
    const button = page
      .locator(`[data-density=comfortable] [data-size=${size}]`)
      .first()
    await button.hover()
    await page.mouse.down()
    const radius = await style(button, "border-top-left-radius")
    await page.mouse.up()
    return radius
  }
  expect(await press("default")).toBe("8px")
  expect(await press("sm")).toBe("8px")
  expect(await press("lg")).toBe("12px")
})

test("a button that sends keeps its size and the focus, and answers no second press", async ({
  page,
}) => {
  const buttons = ["send", "send-icon", "send-sm"].map((id) =>
    page.getByTestId(id)
  )
  const boxes = () => Promise.all(buttons.map((button) => button.boundingBox()))
  const [send = page.getByTestId("send")] = buttons
  await send.focus()
  const before = await boxes()
  await page.keyboard.press("Enter")
  await expect(send).toHaveAttribute("aria-disabled", "true")
  await expect(send).toBeFocused()
  await expect(send.locator("[data-slot=spinner]")).toBeVisible()
  expect(await boxes()).toEqual(before)
  await page.keyboard.press("Enter")
  await expect(send).toHaveAttribute("aria-disabled", "true")
})

for (const name of [
  "Mua ngay",
  "Trang chủ",
  "Xem chi tiết",
  "Xanh dương, không có món",
  "Hết hàng",
  "Đang bày",
]) {
  test(`a disabled control looks the same under the mouse: ${name}`, async ({
    page,
  }) => {
    const control = page
      .locator("#nut [data-disabled]")
      .and(page.getByRole("button", { name }))
    const looks = () =>
      control.evaluate((node) => {
        const { backgroundColor, color, borderRadius } = getComputedStyle(node)
        return { backgroundColor, color, borderRadius }
      })
    await control.evaluate((node) => {
      node.style.transition = "none"
    })
    const before = await looks()
    await control.hover({ force: true })
    await page.mouse.down()
    expect(await looks()).toEqual(before)
  })
}

test("whatever cannot be pressed has the grey of a locked button", async ({
  page,
}) => {
  const grey = await style(
    page.locator("#nut button[data-disabled]", { hasText: "Mua ngay" }),
    "color"
  )
  for (const locked of [
    page.getByRole("link", { name: "Trang trước" }),
    page.getByRole("button", { name: "Hết hàng" }),
    page.getByRole("button", { name: "Đang bày" }),
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- one page, one look after the other
    await expect.soft(locked).toHaveCSS("color", grey)
  }
  await expect(page.getByRole("button", { name: "Đang bày" })).not.toHaveCSS(
    "background-color",
    await style(
      page.getByRole("button", { name: "Vàng, cam" }),
      "background-color"
    )
  )
})

test("a button answers the mouse on a grey surface too", async ({ page }) => {
  const surface = await style(page.getByTestId("grey"), "background-color")
  const button = page.getByTestId("grey").getByRole("button")
  await button.evaluate((node) => {
    node.style.transition = "none"
  })
  await button.hover()
  await expect(button).not.toHaveCSS("background-color", surface)
  await expect(button).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)")
})

test("with forced colors a chip, a heart and the chosen page keep their edge", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Only Chromium emulates forced colors")
  await page.emulateMedia({ forcedColors: "active" })
  for (const name of ["Xanh lá", "Lưu ghế"]) {
    // oxlint-disable-next-line no-await-in-loop -- one page, one look after the other
    await expect(page.getByRole("button", { name })).toHaveCSS(
      "border-top-width",
      "1px"
    )
  }
  await expect(
    page.getByRole("button", { name: "Bỏ hết bộ lọc" }).first()
  ).toHaveCSS("border-top-width", "0px")
})

const cutLabels = (page: Page) =>
  page.evaluate(() => [
    ...(document.documentElement.scrollWidth > window.innerWidth
      ? [`the page: ${document.documentElement.scrollWidth}`]
      : []),
    ...Array.from(document.querySelectorAll("#nut button, #nut a"))
      .filter(
        (button) =>
          button.scrollWidth > button.clientWidth ||
          button.scrollHeight > button.clientHeight
      )
      .filter((button) => !button.querySelector("[data-slot=count-badge]"))
      .map((button) => button.textContent)
      .filter(Boolean),
  ])

test("a long label breaks into lines at 320 px, also with text at 200%", async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 320, height: 700 })
  expect(await cutLabels(page)).toEqual([])
  const long = page.getByTestId("long-icon")
  expect((await long.boundingBox())?.height).toBeGreaterThanOrEqual(56)
  if (browserName !== "chromium") return
  await setLargeText(page)
  await page.reload()
  expect(await cutLabels(page)).toEqual([])
})

test("a chosen toggle says so and looks so", async ({ page }) => {
  const chip = page.getByRole("button", { name: "Xanh lá" })
  const rest = await style(chip, "background-color")
  await chip.click()
  await expect(chip).toHaveAttribute("aria-pressed", "true")
  await page.mouse.move(0, 0)
  await expect(chip).not.toHaveCSS("background-color", rest)
  const heart = page.getByRole("button", { name: "Lưu ghế" })
  await expect(heart.locator("svg")).toHaveCSS("fill", "none")
  await heart.click()
  await expect(heart.locator("svg")).not.toHaveCSS("fill", "none")
})

test("a spinner stands still when the visitor wants no motion", async ({
  page,
}) => {
  const shapes = page.getByRole("status", { name: "Đang tải", exact: true })
  const animation = () =>
    shapes.evaluate(
      (element) => getComputedStyle(element, "::before").animationName
    )
  expect(await animation()).toContain("morph")
  await page.emulateMedia({ reducedMotion: "reduce" })
  expect(await animation()).toBe("breathe")
})
