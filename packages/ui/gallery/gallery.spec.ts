import { expect, test } from "@playwright/test"
import type { Locator, Page } from "@playwright/test"

import { setLargeText } from "../../../tooling/large-text"
import {
  cutLabels,
  easingOf,
  edgesOf,
  heights,
  looksOf,
  measureControls,
  style,
  openPage,
  openAt,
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
    page.getByRole("link", { name: "Ghế", exact: true }),
    page.getByRole("link", { name: "Sofa", exact: true }),
    page.getByRole("button", { name: "Phòng khách" }),
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- one page, one look after the other
    await expect.soft(chosen).toHaveCSS("background-color", ink)
    // oxlint-disable-next-line no-await-in-loop -- one page, one look after the other
    await expect.soft(chosen).toHaveCSS("color", white)
  }
  for (const other of [
    page.getByRole("link", { name: "Bàn", exact: true }),
    page.getByRole("button", { name: "Phòng ngủ" }),
    page.getByRole("link", { name: "Đèn, không có món" }),
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- one page, one look after the other
    await expect.soft(other).not.toHaveCSS("background-color", ink)
  }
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
  const edges = await page.locator("[data-slot=shape]").evaluateAll((shapes) =>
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
  const locked = page.locator("#nut button[data-disabled]", {
    hasText: "Mua ngay",
  })
  await expect(shape).toHaveCSS(
    "background-color",
    await style(locked, "background-color")
  )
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
    page.getByRole("link", { name: "Ghế", exact: true }),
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

const stopMotion = (page: Page) =>
  page.addStyleTag({
    content:
      "*, ::before, ::after { transition: none !important; animation: none !important }",
  })

async function openLayer(page: Page, name: string) {
  const trigger = page.getByRole("button", { name, exact: true })
  const role = (await trigger.getAttribute("data-opens")) ?? ""
  await trigger.click()
  const layer = page.locator(
    role === "toast" ? "[data-slot=toast]" : `[role=${role}]`
  )
  await expect(layer).toBeVisible()
  if (role !== "toast") {
    await expect(page.locator("body > :not(#root) :focus")).toHaveCount(1)
  }
  return layer
}

const layers = [
  "Mở hộp ngắn",
  "Mở hộp dài",
  "Mở hộp xác nhận",
  "Mở bảng trượt",
  "Mở trình đơn",
  "Mở thông báo",
]

for (const layer of ["", ...layers]) {
  test(`no resting edge is heavier than a field: ${layer || "the page"}`, async ({
    page,
  }) => {
    await stopMotion(page)
    const [field] = await edgesOf(page, "#o-thuong-ten")
    if (!field) throw new Error("A field has no edge")
    expect(field.width).toBe(1)
    if (layer) await openLayer(page, layer)
    await page.evaluate(() => {
      const { activeElement } = document
      if (activeElement instanceof HTMLElement) activeElement.blur()
    })
    await page.mouse.move(0, 0)
    const edges = await edgesOf(page, layer ? "body > :not(#root)" : "main")
    if (!layer) expect(edges.length).toBeGreaterThan(100)
    expect(
      edges
        .filter(
          ({ isExempt, width, contrast }) =>
            !isExempt && (width > 1 || contrast > field.contrast + 0.01)
        )
        .map(
          ({ name, width, contrast }) =>
            `${name}: ${width}px, ${contrast.toFixed(2)}`
        )
    ).toEqual([])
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

for (const id of ["ten", "vai", "loi"]) {
  test(`a field in focus has a thin ink edge and a soft ring: ${id}`, async ({
    page,
  }) => {
    await stopMotion(page)
    const field = page.locator(`#o-thuong-${id}`)
    const ink = await style(page.locator("body"), "color")
    await field.focus()
    await expect(field).toHaveCSS("border-top-color", ink)
    await expect(field).toHaveCSS("border-top-width", "1px")
    const rings = () => edgesOf(page, `#o-thuong-${id}`)
    const soft = (await rings()).filter(({ width }) => width > 1)
    expect(soft).toHaveLength(1)
    expect(soft[0]?.contrast).toBeGreaterThan(1.2)
    expect(soft[0]?.contrast).toBeLessThan(2)
    await page.emulateMedia({ contrast: "more" })
    await openPage(page)
    await stopMotion(page)
    await field.focus()
    const strong = (await rings()).find(({ width }) => width > 1)
    expect(strong?.contrast).toBeGreaterThan(7)
  })
}

for (const id of ["ten", "vai", "loi"]) {
  test(`a wrong field in focus has a line more than at rest: ${id}`, async ({
    page,
  }) => {
    await stopMotion(page)
    const lines = async () =>
      (await edgesOf(page, `#o-sai-${id}`))
        .filter(({ contrast }) => contrast > 3)
        .reduce((sum, { width }) => sum + width, 0)
    expect(await lines()).toBe(4)
    await page.locator(`#o-sai-${id}`).focus()
    expect(await lines()).toBe(5)
  })
}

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

test("a field with a button wears the same focus as a plain one", async ({
  page,
}) => {
  await stopMotion(page)
  const plain = page.locator("#o-thuong-ten")
  await plain.focus()
  const look = await Promise.all(
    ["border-top-color", "box-shadow"].map((name) => style(plain, name))
  )
  await page.locator("#o-thuong-khoa").focus()
  const group = page.getByTestId("o-thuong").locator("[data-slot=input-group]")
  expect(
    await Promise.all(
      ["border-top-color", "box-shadow"].map((name) => style(group, name))
    )
  ).toEqual(look)
})

test("a row in focus keeps its ring under the mouse", async ({ page }) => {
  await stopMotion(page)
  const row = page.locator("a[data-slot=item][data-variant=row]").first()
  await row.focus()
  const ring = await style(row, "box-shadow")
  expect(ring).toContain("0px 0px 0px 2px")
  await row.hover()
  await expect(row).toHaveCSS("box-shadow", ring)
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
  await expect(page.locator("[data-opens]")).toHaveText(layers)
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
]

for (const { isLarge, width, height } of phones) {
  for (const { name, slot, parts } of longLayers) {
    if (isLarge && slot === "dialog") continue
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
      expect(
        await layer.evaluate((box) => [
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
