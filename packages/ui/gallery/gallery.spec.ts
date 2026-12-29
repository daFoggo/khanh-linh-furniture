import { expect, test } from "@playwright/test"
import type { Locator, Page } from "@playwright/test"

import { setLargeText } from "../../../tooling/large-text"
import {
  cutLabels,
  easingOf,
  edgesOf,
  linesIn,
  shadowsOf,
  heights,
  looksOf,
  measureControls,
  style,
  openPage,
  openAt,
  stopMotion,
} from "./measure"

test.beforeEach(async ({ page }) => {
  await openPage(page)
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
    await openAt(page, width, 900)
    await expect(async () => {
      const sizes = await Promise.all([
        style(page.locator("[data-size=title]"), "font-size"),
        style(page.locator("[data-size=heading]"), "font-size"),
        style(page.locator("[data-size=display]"), "font-size"),
        style(page.locator("[data-corner=tile]"), "border-top-left-radius"),
        style(page.locator("[data-space=pad]"), "width"),
        style(page.locator("[data-space=sec]"), "width"),
      ])
      expect(sizes).toEqual(
        [title, heading, display, tile, pad, sec].map((size) => `${size}px`)
      )
    }).toPass({ timeout: 5000 })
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
    await openAt(page, width, 800)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBeLessThanOrEqual(width)
  })
}

for (const isTouch of [false, true]) {
  test.describe(isTouch ? "with a finger" : "with a mouse", () => {
    test.use({ hasTouch: isTouch, isMobile: isTouch })

    for (const density of ["comfortable", "compact"] as const) {
      for (const size of ["sm", "default", "lg"] as const) {
        const height = heights[isTouch ? "comfortable" : density][size]
        test(`${density} ${size} is ${height} px high, with round ends`, async ({
          page,
        }) => {
          const controls = await measureControls(page, density, size)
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

test("a locked control looks the same under the mouse, also when it is chosen", async ({
  page,
}) => {
  test.slow()
  await page.addStyleTag({ content: "* { transition: none !important }" })
  const locked = page.locator(
    ":is(#nut, #hinh) :is([data-disabled], [aria-disabled=true])"
  )
  expect(await locked.count()).toBeGreaterThanOrEqual(24)
  for (const control of await locked.all()) {
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    await page.mouse.move(0, 0)
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    const [name, rest] = [await control.textContent(), await looksOf(control)]
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    await control.hover({ force: true })
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    expect.soft(await looksOf(control), `hover: ${name}`).toEqual(rest)
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    await page.mouse.down()
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    expect.soft(await looksOf(control), `press: ${name}`).toEqual(rest)
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    await page.mouse.up()
  }
})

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

test("a long label breaks into lines at 320 px, also with text at 200%", async ({
  page,
  browserName,
}) => {
  await openAt(page, 320, 700)
  expect(await cutLabels(page, "#nut")).toEqual([])
  const long = page.getByTestId("long-icon")
  expect((await long.boundingBox())?.height).toBeGreaterThanOrEqual(56)
  if (browserName !== "chromium") return
  await setLargeText(page)
  await page.reload()
  expect(await cutLabels(page, "#nut")).toEqual([])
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

const white = "rgb(255, 255, 255)"

test("a chosen link or button of the quiet kind is ink, and a locked one is not", async ({
  page,
}) => {
  const ink = await style(
    page.locator("[data-size=default]", { hasText: "Hỏi qua Zalo" }).first(),
    "background-color"
  )
  for (const chosen of [
    page.locator("#nut").getByRole("link", { name: "Ghế", exact: true }),
    page.locator("#nut").getByRole("link", { name: "Sofa", exact: true }),
    page.getByRole("button", { name: "Phòng khách" }),
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- one page, one look after the other
    await expect.soft(chosen).toHaveCSS("background-color", ink)
    // oxlint-disable-next-line no-await-in-loop -- one page, one look after the other
    await expect.soft(chosen).toHaveCSS("color", white)
  }
  for (const other of [
    page.locator("#nut").getByRole("link", { name: "Bàn", exact: true }),
    page.getByRole("button", { name: "Phòng ngủ" }),
    page.getByRole("link", { name: "Đèn, không có món" }),
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- one page, one look after the other
    await expect.soft(other).not.toHaveCSS("background-color", ink)
  }
})

test("on ink the second button can be read, and answers the mouse", async ({
  page,
}) => {
  await stopMotion(page)
  const button = page
    .getByTestId("ink")
    .getByRole("button", { name: "Xem giỏ" })
  await expect(button).toHaveCSS("color", white)
  const rest = await style(button, "background-color")
  expect(rest).toMatch(/^(oklab|rgba)\((0\.99|1|255)/)
  await button.hover()
  await expect(button).not.toHaveCSS("background-color", rest)
  await expect(button).toHaveCSS("color", white)
})

test("on ink the focus ring of a button is white", async ({ page }) => {
  const buttons = page.getByTestId("ink").getByRole("button")
  await expect(page.getByTestId("ink")).toHaveCSS("color", white)
  expect(await buttons.count()).toBeGreaterThanOrEqual(3)
  for (const button of await buttons.all()) {
    // oxlint-disable-next-line no-await-in-loop -- the focus is in one place at a time
    await button.focus()
    // oxlint-disable-next-line no-await-in-loop -- the focus is in one place at a time
    await expect.soft(button).toHaveCSS("outline-color", white)
    // oxlint-disable-next-line no-await-in-loop -- the focus is in one place at a time
    await expect.soft(button).toHaveCSS("outline-style", "solid")
  }
})

const swatchOf = (link: Locator) => link.locator("[data-slot=swatch]")

test("a chosen color has a ring and a cross, a locked one a line through it", async ({
  page,
}) => {
  const chosen = swatchOf(page.getByRole("link", { name: "Cam", exact: true }))
  const other = swatchOf(page.getByRole("link", { name: "Kem", exact: true }))
  const locked = swatchOf(page.getByRole("link", { name: "Xanh dương" }))
  await expect(chosen.locator("svg")).toBeVisible()
  await expect(page.getByRole("link", { name: "Cam", exact: true })).toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)"
  )
  await expect(other.locator("svg")).toBeHidden()
  expect(await style(chosen, "box-shadow")).not.toBe(
    await style(other, "box-shadow")
  )
  expect(await style(other, "box-shadow")).not.toContain(white)
  await expect(other).toHaveCSS("background-image", "none")
  await expect(locked).toHaveCSS("background-image", /^linear-gradient/)
})

test("a color in a field with a radio follows the radio", async ({ page }) => {
  const color = (name: string) =>
    swatchOf(page.locator("label", { hasText: name }))
  await expect(color("Da nâu").locator("svg")).toBeHidden()
  await expect(color("Vải kem")).toHaveCSS("background-image", "none")
  await expect(color("Vải rêu")).toHaveCSS(
    "background-image",
    /^linear-gradient/
  )
  const ring = await style(color("Da nâu"), "box-shadow")
  expect(await style(color("Vải kem"), "box-shadow")).not.toBe(ring)
  await page.getByRole("radio", { name: "Vải kem" }).check()
  await expect(color("Vải kem")).toHaveCSS("box-shadow", ring)
})

test("with forced colors a swatch keeps its color and its line, and a shape has an edge", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Only Chromium emulates forced colors")
  await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" })
  const swatch = (name: string) => swatchOf(page.getByRole("link", { name }))
  await expect(swatch("Kem")).toHaveCSS(
    "background-color",
    "rgb(245, 239, 226)"
  )
  await expect(swatch("Kem")).toHaveCSS("border-top-width", "1px")
  await expect(swatch("Xanh dương")).toHaveCSS(
    "background-color",
    "rgb(51, 82, 122)"
  )
  await expect(swatch("Xanh dương")).toHaveCSS(
    "background-image",
    /^linear-gradient/
  )
  const edges = await page
    .locator("[data-slot=shape]:visible")
    .evaluateAll((shapes) =>
      shapes.map((shape) => {
        const inside =
          shape.firstElementChild === null
            ? getComputedStyle(shape, "::after")
            : getComputedStyle(shape.firstElementChild)
        return {
          edge:
            getComputedStyle(shape).backgroundColor !== inside.backgroundColor,
          cut: inside.clipPath === getComputedStyle(shape).clipPath,
          width: shape.clientWidth - Number.parseFloat(inside.width),
        }
      })
    )
  expect(edges.length).toBeGreaterThanOrEqual(6)
  for (const edge of edges)
    expect(edge).toEqual({ edge: true, cut: true, width: 4 })
})

const cutOf = (page: Page, name: string) =>
  style(page.locator(`[data-shape=${name}]`), "clip-path")
const shapeOf = (link: Locator) => link.locator("[data-slot=shape]")

test("a shape changes under the mouse and under the focus, and stays changed when chosen", async ({
  page,
}) => {
  const link = page.getByRole("link", { name: "Hình ghế" })
  const shape = shapeOf(link)
  const [rest, active] = [
    await cutOf(page, "clover"),
    await cutOf(page, "flower"),
  ]
  const [color, colorOfChosen] = await Promise.all([
    style(shape, "background-color"),
    style(
      shapeOf(page.getByRole("link", { name: "Hình tủ" })),
      "background-color"
    ),
  ])
  expect(await style(shape, "clip-path")).toBe(rest)
  await link.hover()
  expect(await easingOf(shape, "clip-path")).toMatch(/^linear/)
  await expect(shape).toHaveCSS("clip-path", active)
  await expect(shape).not.toHaveCSS("background-color", color)
  await page.mouse.move(0, 0)
  await expect(shape).toHaveCSS("clip-path", rest)
  await link.focus()
  await expect(shape).toHaveCSS("clip-path", active)
  expect(colorOfChosen).not.toBe(color)
  await expect(shapeOf(page.getByRole("link", { name: "Hình tủ" }))).toHaveCSS(
    "clip-path",
    await cutOf(page, "cookie12")
  )
})

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`the color of a shape does not bounce, motion: ${reducedMotion}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion })
    const link = page.getByRole("link", { name: "Hình ghế" })
    expect(await easingOf(shapeOf(link), "background-color")).toBe(
      "cubic-bezier(0, 0, 0.2, 1)"
    )
  })
}

test("a shape changes at once when the visitor wants no motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  const active = await cutOf(page, "flower")
  const link = page.getByRole("link", { name: "Hình ghế" })
  await link.hover()
  expect(await style(shapeOf(link), "clip-path")).toBe(active)
})

test("a shape cuts neither the link around it nor its focus ring", async ({
  page,
}) => {
  for (const name of ["Hình ghế", "Hình phòng khách"]) {
    const link = page.getByRole("link", { name })
    // oxlint-disable-next-line no-await-in-loop -- the focus is in one place at a time
    await link.focus()
    // oxlint-disable-next-line no-await-in-loop -- the focus is in one place at a time
    const cuts = await link.evaluate((node) => {
      const found = []
      for (let box: Element | null = node; box; box = box.parentElement) {
        const { clipPath, overflowX } = getComputedStyle(box)
        if (clipPath !== "none" || overflowX !== "visible")
          found.push(box.tagName)
      }
      return found
    })
    expect(cuts, name).toEqual([])
    // oxlint-disable-next-line no-await-in-loop -- the focus is in one place at a time
    await expect(link).toHaveCSS("outline-width", "2px")
  }
})

test("a shape without a tone is grey, shows on a grey surface too, and a screen reader does not hear it", async ({
  page,
}) => {
  const shape = shapeOf(page.getByRole("link", { name: "Hình tất cả" }))
  await expect(shape).toHaveCSS("background-color", /^oklch\(0\.92 /)
  await expect(shape).not.toHaveCSS(
    "background-color",
    await style(page.getByTestId("grey"), "background-color")
  )
  await expect(shape).toHaveAttribute("aria-hidden", "true")
})

test("a chosen shape is larger, and a pressed one smaller", async ({
  page,
}) => {
  await expect(shapeOf(page.getByRole("link", { name: "Hình tủ" }))).toHaveCSS(
    "scale",
    "1.1"
  )
  const link = page.getByRole("link", { name: "Hình ghế" })
  await expect(shapeOf(link)).toHaveCSS("scale", "none")
  await link.hover()
  await page.mouse.down()
  await expect(shapeOf(link)).toHaveCSS("scale", "0.95")
})

test("with forced colors the focus shows on what is chosen, and what is locked looks locked", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Only Chromium emulates forced colors")
  await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" })
  const system = (name: string) =>
    page.evaluate((color) => {
      const probe = document.createElement("p")
      probe.style.color = color
      document.body.append(probe)
      const found = getComputedStyle(probe).color
      probe.remove()
      return found
    }, name)
  const highlight = await system("Highlight")
  for (const chosen of [
    page.locator("#nut").getByRole("link", { name: "Ghế", exact: true }),
    page.getByRole("button", { name: "Phòng khách" }),
    page.getByRole("button", { name: "Vàng, cam" }),
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- the focus is in one place at a time
    await chosen.focus()
    // oxlint-disable-next-line no-await-in-loop -- the focus is in one place at a time
    await expect.soft(chosen).toHaveCSS("outline-color", highlight)
  }
  const locked = page.getByRole("link", { name: "Đèn, không có món" })
  await expect(locked).toHaveCSS("color", await system("GrayText"))
  await expect(locked).toHaveCSS("border-top-color", await system("GrayText"))
})

async function openLayer(page: Page, name: string) {
  const trigger = page.locator(
    `[data-opens]:text-is("${name}"), [data-opens][aria-label="${name}"]`
  )
  const slot = (await trigger.getAttribute("data-opens")) ?? ""
  await trigger.click()
  const layer = page.locator(`[data-slot=${slot}]`)
  await expect(layer).toBeVisible()
  await expect(layer).not.toHaveAttribute("data-starting-style")
  if (slot !== "toast" && slot !== "tooltip-content") {
    await expect(page.locator("body > :not(#root) :focus")).toHaveCount(1)
  }
  return layer
}

const layers = [
  "Mở hộp ngắn",
  "Mở hộp dài",
  "Mở ngăn kéo",
  "Mở ngăn kéo dài",
  "Mở ngăn bên trái",
  "Mở hộp xác nhận",
  "Mở bảng trượt",
  "Mở trình đơn",
  "Mở danh sách chọn",
  "Mở danh sách tìm",
  "Mở chú thích",
  "Mở thông báo",
]

const lifted: Record<string, string[]> = {
  "Mở bảng trượt": ["sheet-content"],
  "Mở trình đơn": ["dropdown-menu-content"],
  "Mở danh sách chọn": ["select-content"],
  "Mở danh sách tìm": ["combobox-content"],
  "Mở thông báo": ["toast"],
}

const openAtRest = async (page: Page, layer: string) => {
  await stopMotion(page)
  if (layer) await openLayer(page, layer)
  await page.evaluate(() => {
    const { activeElement } = document
    if (activeElement instanceof HTMLElement) activeElement.blur()
  })
  await page.mouse.move(0, 0)
  return layer ? "body > :not(#root)" : "#root"
}

for (const layer of ["", ...layers]) {
  test(`nothing at rest has a visible line: ${layer || "the page"}`, async ({
    page,
  }) => {
    const inside = await openAtRest(page, layer)
    expect(await page.locator(`${inside} *`).count()).toBeGreaterThan(2)
    expect(await linesIn(page, inside)).toEqual([])
  })

  test(`only what floats has a shadow: ${layer || "the page"}`, async ({
    page,
  }) => {
    const inside = await openAtRest(page, layer)
    expect(await shadowsOf(page, inside)).toEqual(lifted[layer] ?? [])
  })
}

for (const name of layers) {
  test(`with forced colors a layer has an edge: ${name}`, async ({
    page,
    browserName,
  }) => {
    test.skip(
      browserName !== "chromium",
      "Only Chromium emulates forced colors"
    )
    await page.emulateMedia({ forcedColors: "active" })
    await stopMotion(page)
    const layer = await openLayer(page, name)
    expect(
      await layer.evaluate((box) => {
        const { outlineStyle, borderRightStyle, borderRightWidth } =
          getComputedStyle(box)
        return (
          outlineStyle === "solid" ||
          (borderRightStyle === "solid" && borderRightWidth !== "0px")
        )
      })
    ).toBe(true)
  })
}

test("with forced colors the focus shows on a toast, and another layer in focus keeps its edge", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Only Chromium emulates forced colors")
  await page.emulateMedia({ forcedColors: "active" })
  await stopMotion(page)
  for (const [name, width] of [
    ["Mở hộp ngắn", "1px"],
    ["Mở hộp xác nhận", "1px"],
    ["Mở bảng trượt", "1px"],
    ["Mở ngăn kéo", "1px"],
    ["Mở trình đơn", "1px"],
    ["Mở danh sách chọn", "1px"],
    ["Mở thông báo", "2px"],
  ] as const) {
    // oxlint-disable-next-line no-await-in-loop -- one layer at a time
    const layer = await openLayer(page, name)
    // oxlint-disable-next-line no-await-in-loop -- one layer at a time
    await page.keyboard.press("Shift")
    // oxlint-disable-next-line no-await-in-loop -- one layer at a time
    await layer.evaluate((node) => {
      if (node instanceof HTMLElement) node.focus()
    })
    // oxlint-disable-next-line no-await-in-loop -- one layer at a time
    await expect.soft(layer, name).toBeFocused()
    // oxlint-disable-next-line no-await-in-loop -- one layer at a time
    await expect.soft(layer, name).toHaveCSS("outline-style", "solid")
    // oxlint-disable-next-line no-await-in-loop -- one layer at a time
    await expect.soft(layer, name).toHaveCSS("outline-width", width)
    // oxlint-disable-next-line no-await-in-loop -- one layer at a time
    await page.keyboard.press("Escape")
    // oxlint-disable-next-line no-await-in-loop -- one layer at a time
    await expect(layer).toBeHidden()
  }
})

test("with forced colors a field with a button is ringed as one", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Only Chromium emulates forced colors")
  await page.emulateMedia({ forcedColors: "active" })
  const field = page.locator("#o-thuong-khoa")
  await field.focus()
  await expect(field).toHaveCSS("outline-style", "none")
  await expect(
    page.getByTestId("o-thuong").locator("[data-slot=input-group]")
  ).toHaveCSS("outline-width", "2px")
})

const fields = {
  ten: "#o-thuong-ten",
  khoa: "[data-testid=o-thuong] [data-slot=input-group]",
  vai: "#o-thuong-vai",
  loi: "#o-thuong-loi",
}
const wrong = (selector: string) => selector.replace("thuong", "sai")
const linesOf = async (page: Page, selector: string) =>
  (await edgesOf(page, selector)).map(({ width, contrast }) => ({
    width,
    isClear: contrast >= 3,
  }))
const see = "rgba(0, 0, 0, 0)"

for (const [id, field] of Object.entries(fields)) {
  test(`a field says with its fill and one line what state it is in: ${id}`, async ({
    page,
  }) => {
    await stopMotion(page)
    const fill = (selector: string) =>
      style(page.locator(selector), "background-color")
    const places = () =>
      page
        .getByTestId("o-thuong")
        .locator("[data-slot]")
        .evaluateAll((parts) => {
          const top = parts[0]?.getBoundingClientRect().top ?? 0
          return parts.map((part) => {
            const { x, y, width, height } = part.getBoundingClientRect()
            return [x, y - top, width, height].map(Math.round).join(" ")
          })
        })
    const [rest, before] = [await fill(field), await places()]
    expect([see, white]).not.toContain(rest)
    await page.locator(field).hover()
    expect([see, white, rest]).not.toContain(await fill(field))
    await page.locator(`#o-thuong-${id}`).focus()
    expect(await fill(field)).toBe(white)
    expect(await linesOf(page, field)).toEqual([{ width: 2, isClear: true }])
    await expect(page.locator(field)).toHaveCSS("outline-offset", "-2px")
    expect(await places()).toEqual(before)

    const red = await fill(wrong(field))
    expect([see, white, rest]).not.toContain(red)
    expect(await linesOf(page, wrong(field))).toEqual([])
    await page.locator(`#o-sai-${id}`).focus()
    expect(await fill(wrong(field))).toBe(white)
    expect(await linesOf(page, wrong(field))).toEqual([
      { width: 2, isClear: true },
    ])
    await expect(page.locator(wrong(field))).toHaveCSS(
      "outline-color",
      await style(page.getByRole("alert").first(), "color")
    )

    const locked = page.locator(field.replace("thuong", "tat"))
    await expect(locked).not.toHaveCSS("background-color", rest)
    await expect(locked).toHaveCSS("cursor", "not-allowed")
  })
}

for (const [id, state] of [
  ["#o-thuong-ten", "plain"],
  ["#o-sai-ten", "wrong"],
] as const)
  test(`a field that the browser filled in keeps its color: ${state}`, async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "Only Chromium forces a state")
    await stopMotion(page)
    const devtools = await page.context().newCDPSession(page)
    await devtools.send("DOM.enable")
    await devtools.send("CSS.enable")
    const { root } = await devtools.send("DOM.getDocument")
    const { nodeId } = await devtools.send("DOM.querySelector", {
      nodeId: root.nodeId,
      selector: id,
    })
    const field = page.locator(id)
    await field.fill("Ghế gỗ sồi")
    await field.blur()
    const rest = await field.screenshot()
    const mostApart = (now: Buffer) =>
      page.evaluate(
        async (shots) => {
          const [one = [], other = []] = await Promise.all(
            shots.map(async (shot) => {
              const picture = new Image()
              picture.src = `data:image/png;base64,${shot}`
              await picture.decode()
              const { width, height } = picture
              const canvas = new OffscreenCanvas(width, height).getContext("2d")
              canvas?.drawImage(picture, 0, 0)
              return [...(canvas?.getImageData(0, 0, width, height).data ?? [])]
            })
          )
          return Math.max(
            ...one.map((value, index) => Math.abs(value - (other[index] ?? 0)))
          )
        },
        [rest, now].map((shot) => shot.toString("base64"))
      )
    await devtools.send("CSS.forcePseudoState", {
      nodeId,
      forcedPseudoClasses: ["autofill"],
    })
    await expect(field).toHaveCSS("background-clip", "text")
    expect(await mostApart(await field.screenshot())).toBeLessThan(10)
  })

const traitsOf = (part: Locator) =>
  part.evaluate((node) => {
    const look = getComputedStyle(node)
    const row = getComputedStyle(node, "::before")
    const isRow = node.tagName === "TR"
    const field = node.closest("[data-slot=field]")
    const marks = [...node.querySelectorAll("svg, [data-slot=spinner]")]
    return {
      fill: isRow ? row.backgroundColor : look.backgroundColor,
      color: look.color,
      corner: look.borderRadius,
      line: look.outlineStyle === "none" ? "" : look.outlineWidth,
      gap: look.outlineStyle === "none" ? "" : look.outlineOffset,
      weight: look.fontWeight,
      faded: look.opacity,
      mark:
        marks.filter((mark) => mark.checkVisibility()).length +
        (!isRow && row.content !== "none" ? 1 : 0),
      message: field?.querySelectorAll("[role=alert]").length,
    }
  })
type Traits = Awaited<ReturnType<typeof traitsOf>>

const differences = (one: Traits, other: Traits) => {
  const theirs = new Map(Object.entries(other))
  return Object.entries(one)
    .filter(([name, value]) => theirs.get(name) !== value)
    .map(([name]) => name)
}
const expectTwo = (state: string, rest: Traits, now: Traits) => {
  const found = differences(rest, now)
  expect
    .soft(found.length, `${state}: ${found.join()}`)
    .toBeGreaterThanOrEqual(2)
  expect
    .soft(
      found.filter((name) => name !== "fill" && name !== "color"),
      `${state} is told by color alone`
    )
    .not.toEqual([])
}

test("each state of a field, a button and a chip differs from rest in two ways, one of them not a color", async ({
  page,
}) => {
  await stopMotion(page)
  for (const { rest, states } of [
    {
      rest: page.locator("#tt-nghi"),
      states: { wrong: page.locator("#tt-sai") },
    },
    { rest: page.getByTestId("tt-nut"), states: {} },
    {
      rest: page.getByTestId("tt-bat"),
      states: { pressed: page.getByTestId("tt-bat-chon") },
    },
    {
      rest: page.locator("[data-slot=pagination-link]").first(),
      states: {
        open: page.locator("[data-slot=pagination-link][aria-current]"),
      },
    },
    {
      rest: page.getByTestId("tt-icon"),
      states: { open: page.getByTestId("tt-icon-mo") },
    },
    {
      rest: page.getByTestId("tt-chip"),
      states: { chosen: page.getByTestId("tt-chip-chon") },
    },
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- one mouse and one focus
    await page.mouse.move(0, 0)
    // oxlint-disable-next-line no-await-in-loop -- one mouse and one focus
    const before = await traitsOf(rest)
    for (const [name, other] of Object.entries(states)) {
      // oxlint-disable-next-line no-await-in-loop -- one mouse and one focus
      expectTwo(name, before, await traitsOf(other))
    }
    // oxlint-disable-next-line no-await-in-loop -- one mouse and one focus
    await rest.hover()
    // oxlint-disable-next-line no-await-in-loop -- one mouse and one focus
    expect.soft(differences(before, await traitsOf(rest))).toContain("fill")
    // oxlint-disable-next-line no-await-in-loop -- one mouse and one focus
    if ((await rest.getAttribute("id")) === null) {
      // oxlint-disable-next-line no-await-in-loop -- one mouse and one focus
      await page.mouse.down()
      // oxlint-disable-next-line no-await-in-loop -- one mouse and one focus
      expectTwo("pressed", before, await traitsOf(rest))
      // oxlint-disable-next-line no-await-in-loop -- one mouse and one focus
      await page.mouse.move(0, 0)
      // oxlint-disable-next-line no-await-in-loop -- one mouse and one focus
      await page.mouse.up()
    }
    // oxlint-disable-next-line no-await-in-loop -- one mouse and one focus
    await page.mouse.move(0, 0)
    // oxlint-disable-next-line no-await-in-loop -- one mouse and one focus
    await page.keyboard.press("Tab")
    // oxlint-disable-next-line no-await-in-loop -- one mouse and one focus
    await rest.focus()
    // oxlint-disable-next-line no-await-in-loop -- one mouse and one focus
    expectTwo("focus", before, await traitsOf(rest))
  }
})

test("a button that sends keeps its color and answers neither the mouse nor a press", async ({
  page,
}) => {
  await stopMotion(page)
  for (const id of ["send", "send-icon", "send-sm"]) {
    const button = page.getByTestId(id)
    const look = async () => {
      const { fill, color, corner } = await traitsOf(button)
      return { fill, color, corner }
    }
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    const rest = await look()
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    await button.click()
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    await expect(button).toHaveAttribute("aria-disabled", "true")
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    expect.soft(await look(), `${id}, hover`).toEqual(rest)
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    await expect.soft(button).toHaveCSS("cursor", "progress")
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    await page.mouse.down()
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    expect.soft(await look(), `${id}, press`).toEqual(rest)
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    await page.mouse.up()
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    await page.getByRole("button", { name: "Dừng" }).click()
  }
})

const startOf = (cell: Locator) =>
  cell.evaluate((node) => {
    const range = document.createRange()
    range.selectNodeContents(node)
    return range.getBoundingClientRect().left
  })

test("a row answers with a round shape and never with a line", async ({
  page,
}) => {
  await stopMotion(page)
  const table = page.locator("[data-testid=tt-bang]")
  const [head, row] = [
    table.getByRole("columnheader").first(),
    table.getByRole("row").nth(1),
  ]
  expect(await startOf(head)).toBe(await startOf(row.getByRole("rowheader")))
  const rest = await traitsOf(row)
  expect(rest.fill).toBe(see)
  await row.hover()
  const hovered = await traitsOf(row)
  expect(hovered.fill).not.toBe(rest.fill)
  expect(
    await row.evaluate(
      (node) => getComputedStyle(node, "::before").borderRadius
    )
  ).toBe("12px")
  expect(await linesIn(page, "[data-testid=tt-bang]")).toEqual([])
  await page.mouse.move(0, 0)
  await page.keyboard.press("Shift")
  for (const button of await row.getByRole("button").all()) {
    // oxlint-disable-next-line no-await-in-loop -- one focus
    await button.focus()
    // oxlint-disable-next-line no-await-in-loop -- one focus
    expect((await traitsOf(row)).fill).toBe(hovered.fill)
  }
  await page.keyboard.press("Enter")
  await expect(page.getByRole("menu")).toBeVisible()
  await page.mouse.move(0, 0)
  expect((await traitsOf(row)).fill).toBe(hovered.fill)
  expect(await shadowsOf(page, "[data-testid=tt-bang]")).toEqual([])
  expect(await linesIn(page, "[data-testid=tt-bang]")).toEqual([])
})

test("a row that does nothing does not answer the mouse", async ({ page }) => {
  await stopMotion(page)
  const row = page.locator("#dashboard").getByRole("row").nth(1)
  await expect(row.locator("[data-slot=table-row-button]")).toHaveCount(0)
  await row.hover()
  expect((await traitsOf(row)).fill).toBe(see)
})

test("an item of a menu shows the mouse, the keyboard, a choice and a lock", async ({
  page,
}) => {
  await stopMotion(page)
  const open = page
    .getByTestId("tt-bang")
    .getByRole("button", { name: /^Việc với/ })
    .first()
  await open.click()
  const [first, second] = [
    page.getByRole("menuitem", { name: "Sửa" }),
    page.getByRole("menuitem", { name: "Ẩn khỏi trang" }),
  ]
  const rest = await traitsOf(second)
  await second.hover()
  await expect(second).toBeFocused()
  expect(differences(rest, await traitsOf(second))).toEqual(["fill"])
  await page.keyboard.press("Escape")
  await page.mouse.move(0, 0)
  await open.focus()
  await page.keyboard.press("Enter")
  await expect(first).toBeFocused()
  expectTwo("keyboard", rest, await traitsOf(first))
  expect(await linesOf(page, "[role=menuitem]:focus")).toEqual([
    { width: 2, isClear: true },
  ])
  expectTwo(
    "chosen",
    rest,
    await traitsOf(page.getByRole("menuitemcheckbox", { checked: true }))
  )
  expect(
    differences(rest, await traitsOf(page.getByRole("menuitem").last()))
  ).toEqual(["faded"])
})

for (const [name, role] of [
  ["Mở danh sách chọn", "option"],
  ["Mở danh sách tìm", "option"],
] as const) {
  test(`the keyboard draws a line in a list, the mouse does not: ${name}`, async ({
    page,
  }) => {
    await stopMotion(page)
    const trigger = page.locator(`[data-opens][aria-label="${name}"]`)
    const options = page.getByRole(role)
    const now = page.locator("[role=option][data-highlighted]")
    await trigger.click()
    await options.nth(1).hover()
    await expect(now).toHaveText("Phòng ngủ")
    await expect(now).toHaveCSS("outline-style", "none")
    await page.keyboard.press("Escape")
    await expect(options).toHaveCount(0)
    await page.mouse.move(0, 0)
    await trigger.focus()
    await page.keyboard.press("Enter")
    await expect(options).toHaveCount(3)
    await expect(options.first()).toHaveAttribute("aria-selected", "true")
    await expect(options.first()).toHaveCSS("font-weight", "600")
    await expect(options.first().locator("svg")).toBeVisible()
    await page.keyboard.press("ArrowDown")
    await expect(now).toHaveCount(1)
    await expect(now).toHaveCSS("outline-width", "2px")
    await expect(now).toHaveCSS("outline-style", "solid")
  })
}

test("in a list with a search field only the item that Enter takes has a line", async ({
  page,
}) => {
  await stopMotion(page)
  await openLayer(page, "Mở danh sách tìm")
  const search = page.locator("[data-slot=combobox-content] input")
  await expect(search).toBeFocused()
  await page.mouse.move(0, 0)
  await page.keyboard.press("ArrowDown")
  const group = page.locator(
    "[data-slot=combobox-content] [data-slot=input-group]"
  )
  await expect(group).toHaveCSS("outline-style", "none")
  await expect(group).not.toHaveCSS("background-color", white)
  await expect(search).toHaveCSS("outline-style", "none")
  await expect(page.locator("[role=option][data-highlighted]")).toHaveCSS(
    "outline-width",
    "2px"
  )
})

test("a dialog and a sheet hardly dim the page behind them", async ({
  page,
}) => {
  await stopMotion(page)
  for (const [name, overlay] of [
    ["Mở hộp ngắn", "dialog-overlay"],
    ["Mở hộp xác nhận", "alert-dialog-overlay"],
    ["Mở bảng trượt", "sheet-overlay"],
    ["Mở ngăn kéo", "drawer-overlay"],
  ] as const) {
    // oxlint-disable-next-line no-await-in-loop -- one layer at a time
    const layer = await openLayer(page, name)
    const behind = page.locator(`[data-slot=${overlay}]`)
    // oxlint-disable-next-line no-await-in-loop -- one layer at a time
    const darkness = await behind.evaluate((node) => {
      const context = document.createElement("canvas").getContext("2d")
      if (!context) throw new Error("No canvas")
      context.fillStyle = getComputedStyle(node).backgroundColor
      context.fillRect(0, 0, 1, 1)
      return (context.getImageData(0, 0, 1, 1).data[3] ?? 255) / 255
    })
    expect.soft(darkness, name).toBeCloseTo(0.1, 1)
    // oxlint-disable-next-line no-await-in-loop -- one layer at a time
    expect.soft(await style(behind, "backdrop-filter"), name).toBe("blur(4px)")
    // oxlint-disable-next-line no-await-in-loop -- one layer at a time
    await page.keyboard.press("Escape")
    // oxlint-disable-next-line no-await-in-loop -- one layer at a time
    await expect(layer).toBeHidden()
  }
})

for (const [size, plain, beside] of [
  ["sm", 16, 12],
  ["default", 24, 16],
  ["lg", 32, 24],
] as const) {
  test(`a ${size} button keeps ${plain} px beside its text and ${beside} beside its icon`, async ({
    page,
  }) => {
    const paddings = (text: string) =>
      page
        .locator(
          `[data-density=comfortable] button:text-is("${text}"), [data-density=comfortable] button:has-text("${text}")`
        )
        .evaluateAll((buttons) =>
          buttons.map((button) => {
            const look = getComputedStyle(button)
            return [
              parseFloat(look.paddingLeft) + parseFloat(look.borderLeftWidth),
              parseFloat(look.paddingRight) + parseFloat(look.borderRightWidth),
            ]
          })
        )
    const place = ["sm", "default", "lg"].indexOf(size)
    expect((await paddings("Mua ngay"))[place]).toEqual([plain, plain])
    expect((await paddings("Quay lại"))[place]).toEqual([beside, plain])
  })
}

test("who asks for more contrast gets an edge around everything that has a fill", async ({
  page,
}) => {
  await page.emulateMedia({ contrast: "more" })
  await stopMotion(page)
  for (const selector of [
    "#tt-nghi",
    "#o-thuong-vai",
    "#o-thuong-loi",
    "[data-testid=o-thuong] [data-slot=input-group]",
    "[data-testid=tt-nut]",
    "[data-testid=tt-chip]",
    "#trang-thai [data-slot=card]",
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- one page, one look after the other
    const [edge] = await edgesOf(page, selector)
    expect.soft(edge?.width, selector).toBe(1)
    expect.soft(edge?.contrast, selector).toBeGreaterThan(3)
  }
  const layer = await openLayer(page, "Mở hộp ngắn")
  await expect(layer).toHaveCSS("outline-style", "solid")
  const [edge] = await edgesOf(page, "[data-slot=dialog-footer] :first-child")
  expect(edge?.contrast).toBeGreaterThan(3)
})

test("two buttons at the foot of a dialog share a line, or stand on two when a word does not fit", async ({
  page,
  browserName,
}) => {
  await openAt(page, 390, 700)
  await stopMotion(page)
  const footer = (await openLayer(page, "Mở hộp ngắn")).locator(
    "[data-slot=dialog-footer]"
  )
  const [back, save] = await footer
    .getByRole("button")
    .evaluateAll((buttons) =>
      buttons.map((button) => button.getBoundingClientRect().toJSON())
    )
  expect(save.top).toBe(back.top)
  expect(save.width / back.width).toBeCloseTo(2, 1)
  if (browserName !== "chromium") return
  await setLargeText(page)
  await openAt(page, 320, 568)
  await stopMotion(page)
  const low = await openLayer(page, "Mở hộp ngắn")
  await low
    .getByRole("button", { name: "Lưu" })
    .evaluate((button) => button.replaceChildren("Nghiêngnghiêng"))
  expect(await low.evaluate((box) => box.scrollWidth - box.clientWidth)).toBe(0)
})

test("a row in focus keeps its line under the mouse", async ({ page }) => {
  await stopMotion(page)
  const row = page.locator("a[data-slot=item]").first()
  await row.focus()
  await expect(row).toHaveCSS("outline-width", "2px")
  await expect(row).toHaveCSS("outline-offset", "-2px")
  await row.hover()
  await expect(row).toHaveCSS("outline-style", "solid")
})

test("a long email breaks only before a dot or the @", async ({ page }) => {
  await openAt(page, 320, 700)
  const parts = await page
    .locator("[data-slot=table-note]")
    .evaluateAll((notes) =>
      notes.map((note) =>
        [...note.childNodes]
          .filter((node) => node instanceof Text)
          .map((node) => {
            const range = document.createRange()
            range.selectNodeContents(node)
            return [...range.getClientRects()].map(({ top }) => top)
          })
      )
    )
  expect(parts.flat().filter((tops) => tops.length !== 1)).toEqual([])
  expect(parts.some((tops) => new Set(tops.flat()).size > 1)).toBe(true)
})

test("every layer of the page is measured", async ({ page }) => {
  expect(
    await page
      .locator("[data-opens]")
      .evaluateAll((triggers) =>
        triggers.map(
          (trigger) => trigger.getAttribute("aria-label") ?? trigger.textContent
        )
      )
  ).toEqual(layers)
})

test("the kinds of field share their corner, their margin and their lines", async ({
  page,
}) => {
  const looks = await Promise.all(
    ["ten", "vai", "loi"].map((name) =>
      page.locator(`#o-thuong-${name}`).evaluate((field) => {
        const look = getComputedStyle(field)
        return [
          look.borderRadius,
          look.paddingLeft,
          look.lineHeight,
          look.fontSize,
          look.backgroundColor,
          look.borderTopColor,
        ]
      })
    )
  )
  expect(looks).toEqual([looks[0], looks[0], looks[0]])
  await expect(
    page.getByTestId("o-thuong").locator("[data-slot=input-group]")
  ).toHaveCSS("border-radius", looks[0]?.[0] ?? "")
})

test("a button in a field darkens its icon and paints nothing behind it", async ({
  page,
}) => {
  await stopMotion(page)
  const button = page
    .getByTestId("o-thuong")
    .getByRole("button", { name: "Xem mã khóa" })
  const [clear, quiet] = [
    await style(button, "background-color"),
    await style(button, "color"),
  ]
  expect((await button.boundingBox())?.width).toBeGreaterThanOrEqual(40)
  await button.hover()
  await expect(button).toHaveCSS("background-color", clear)
  await expect(button).not.toHaveCSS("color", quiet)
  await page.mouse.down()
  await expect(button).toHaveCSS("background-color", clear)
  await page.mouse.up()
})

const isInView = (box: Locator) =>
  box.evaluate((node) => {
    const { top, left, bottom, right } = node.getBoundingClientRect()
    return top >= 0 && left >= 0 && bottom <= innerHeight && right <= innerWidth
  })

const phones = [
  { width: 390, height: 844, isLarge: false },
  { width: 320, height: 568, isLarge: true },
]
const longLayers = [
  { name: "Mở hộp dài", slot: "dialog", parts: ["header", "footer"] },
  { name: "Mở bảng trượt", slot: "sheet", parts: ["header"] },
  { name: "Mở ngăn kéo dài", slot: "drawer", parts: ["header", "footer"] },
]

for (const { isLarge, width, height } of phones) {
  for (const { name, slot, parts } of longLayers) {
    if (isLarge && slot !== "sheet") continue
    test(`only the body of a long ${slot} scrolls at ${width} px`, async ({
      page,
      browserName,
    }) => {
      test.skip(
        isLarge && browserName !== "chromium",
        "Only Chromium sets large text"
      )
      if (isLarge) await setLargeText(page)
      await openAt(page, width, height)
      await stopMotion(page)
      const layer = await openLayer(page, name)
      const still = parts.map((part) =>
        layer.locator(`[data-slot=${slot}-${part}]`)
      )
      const places = () => Promise.all(still.map((box) => box.boundingBox()))
      const before = await places()
      const body = layer.locator(`[data-slot=${slot}-body]`)
      const hidden = await body.evaluate((box) => {
        box.scrollTo(0, box.scrollHeight)
        const end = box.lastElementChild?.getBoundingClientRect().bottom ?? 0
        return end - box.getBoundingClientRect().bottom
      })
      expect(hidden).toBeLessThanOrEqual(0)
      expect(await places()).toEqual(before)
      expect(await Promise.all([layer, ...still].map(isInView))).not.toContain(
        false
      )
      const frame =
        slot === "drawer" ? layer.locator("[data-slot=drawer-content]") : layer
      expect(
        await frame.evaluate((box) => [
          box.scrollHeight - box.clientHeight,
          box.scrollWidth - box.clientWidth,
        ])
      ).toEqual([0, 0])
    })
  }
}

test("on a phone with large text a long dialog scrolls as a whole", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Only Chromium sets large text")
  await setLargeText(page)
  await openAt(page, 320, 568)
  await stopMotion(page)
  const layer = await openLayer(page, "Mở hộp dài")
  expect(
    await layer
      .locator("[data-slot=dialog-body]")
      .evaluate((box) => box.scrollHeight - box.clientHeight)
  ).toBe(0)
  await layer
    .locator("[data-slot=dialog-body]")
    .hover({ position: { x: 40, y: 40 } })
  await page.mouse.wheel(0, 300)
  await expect
    .poll(() => layer.evaluate((box) => box.scrollTop))
    .toBeGreaterThan(200)
  const footer = layer.locator("[data-slot=dialog-footer]")
  await footer.scrollIntoViewIfNeeded()
  expect(await isInView(footer)).toBe(true)
})

test("a layer has a button to close it when the app names it", async ({
  page,
}) => {
  const long = await openLayer(page, "Mở hộp dài")
  await long.getByRole("button", { name: "Đóng", exact: true }).click()
  await expect(long).toBeHidden()
  const short = await openLayer(page, "Mở hộp ngắn")
  await expect(short.getByRole("button")).toHaveText(["Hủy", "Lưu"])
})
