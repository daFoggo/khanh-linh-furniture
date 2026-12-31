import { expect, test } from "@playwright/test"
import type { Locator, Page } from "@playwright/test"

import { setLargeText } from "../../../tooling/large-text"
import {
  cutLabels,
  looksOf,
  openAt,
  openPage,
  stopMotion,
  style,
} from "./measure"

test.beforeEach(async ({ page }) => {
  await openPage(page)
})

const tileOf = (page: Page, name: string) =>
  page
    .getByRole("listitem")
    .filter({ has: page.getByRole("link", { name, exact: true }) })
const slot = (parent: Locator, name: string) =>
  parent.locator(`[data-slot=${name}]`)

const photoLooks = (tile: Locator) => looksOf(slot(tile, "product-tile-media"))

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox()
  if (!box) throw new Error("Not on the page")
  return box
}

const columnsOf = (page: Page) =>
  page
    .getByTestId("grid")
    .evaluate(
      (grid) => getComputedStyle(grid).gridTemplateColumns.split(" ").length
    )

test("no photo of a product is stretched, and each stands inside its tile", async ({
  page,
}) => {
  const cutouts = page.locator("#mon [data-slot=cutout]")
  await cutouts.locator("img").evaluateAll(async (images) => {
    await Promise.all(
      images.map(async (image) => {
        if (!(image instanceof HTMLImageElement)) return
        image.loading = "eager"
        await image.decode().catch(() => {})
      })
    )
  })
  const measured = await cutouts.evaluateAll((frames) =>
    frames.flatMap((frame) => {
      const image = frame.querySelector("img")
      const tile = frame.parentElement?.getBoundingClientRect()
      if (!image || !tile || image.naturalWidth === 0) return []
      const { width, height } = image.getBoundingClientRect()
      const box = frame.getBoundingClientRect()
      return {
        name: image.alt,
        stretch: width / height / (image.naturalWidth / image.naturalHeight),
        isInside:
          box.left >= tile.left &&
          box.right <= tile.right &&
          box.top >= tile.top &&
          box.bottom <= tile.bottom,
      }
    })
  )
  expect(measured.length).toBeGreaterThanOrEqual(6)
  for (const { name, stretch, isInside } of measured) {
    expect.soft(stretch, name).toBeCloseTo(1, 1.7)
    expect.soft(isInside, name).toBe(true)
  }
})

test("a lamp hangs from the top edge, a chair stands above the bottom one", async ({
  page,
}) => {
  const gap = async (name: string) => {
    const tile = tileOf(page, name)
    const [media, cutout] = await Promise.all([
      boxOf(slot(tile, "product-tile-media")),
      boxOf(slot(tile, "cutout")),
    ])
    return {
      above: cutout.y - media.y,
      below: media.y + media.height - cutout.y - cutout.height,
    }
  }
  expect((await gap("Đèn thả Phễu")).above).toBeCloseTo(0, 0)
  expect((await gap("Ghế ăn Gạch")).below).toBeGreaterThanOrEqual(35)
})

test("a photo of a room fills its tile and keeps its point in view", async ({
  page,
}) => {
  const tile = tileOf(page, "Ghế bành Thu")
  const [media, photo] = await Promise.all([
    boxOf(slot(tile, "product-tile-media")),
    boxOf(slot(tile, "photo")),
  ])
  expect(photo).toEqual(media)
  await expect(slot(tile, "photo")).toHaveCSS("object-fit", "cover")
  await expect(slot(tile, "photo")).toHaveCSS("object-position", "30% 60%")
})

for (const { width, columns } of [
  { width: 1440, columns: 4 },
  { width: 768, columns: 4 },
  { width: 767, columns: 2 },
  { width: 320, columns: 2 },
]) {
  test(`${columns} columns at ${width} px, the photos of a row equally high, no hole`, async ({
    page,
  }) => {
    await openAt(page, width, 900)
    await expect.poll(() => columnsOf(page)).toBe(columns)
    await expect(async () => {
      const medias = await page
        .locator("[data-testid=grid] [data-slot=product-tile-media]")
        .evaluateAll((nodes) =>
          nodes.map((node) => {
            const { x, y, width: wide, height } = node.getBoundingClientRect()
            return { x, y: Math.round(y), wide, height }
          })
        )
      const rows = [...new Set(medias.map(({ y }) => y))].map((top) =>
        medias.filter(({ y }) => y === top)
      )
      const grid = await boxOf(page.getByTestId("grid"))
      for (const row of rows) {
        const [first] = row
        const last = row.at(-1)
        if (!first || !last) throw new Error("An empty row")
        expect(first.x).toBeCloseTo(grid.x, 0)
        expect(last.x + last.wide).toBeCloseTo(grid.x + grid.width, 0)
        for (const { height } of row)
          expect(height).toBeCloseTo(first.height, 0)
      }
      expect(medias.some(({ wide, height }) => wide > height + 1)).toBe(
        columns === 4
      )
    }).toPass({ timeout: 5000 })
  })
}

test("the five kinds of price in the words of a screen reader", async ({
  page,
}) => {
  const priceOf = (kind: string) => page.locator(`[data-price="${kind}"]`)
  await expect(priceOf("Một giá")).toMatchAriaSnapshot(
    `- paragraph: 13.900.000 ₫`
  )
  await expect(priceOf("Từ giá thấp nhất")).toMatchAriaSnapshot(
    `- paragraph: Từ 3.290.000 ₫`
  )
  await expect(priceOf("Đang giảm")).toMatchAriaSnapshot(
    `- paragraph: 9.730.000 ₫ Giá cũ 13.900.000 ₫`
  )
  await expect(priceOf("Từ, đang giảm")).toMatchAriaSnapshot(
    `- paragraph: Từ 121.200.000 ₫ Giá cũ 134.900.000 ₫`
  )
  await expect(priceOf("Tạm hết")).toMatchAriaSnapshot(
    `- paragraph: 1.490.000 ₫`
  )
})

test("the lines of a price stand 1.375 times its size apart", async ({
  page,
}) => {
  const lines = await page
    .locator("#mon [data-slot=price]")
    .evaluateAll((prices) =>
      prices.map((price) => {
        const { fontSize, lineHeight } = getComputedStyle(price)
        const size = price.getAttribute("data-size")
        return `${size} ${parseFloat(lineHeight) / parseFloat(fontSize)}`
      })
    )
  expect([...new Set(lines)].toSorted()).toEqual([
    "default 1.375",
    "lg 1.375",
    "sm 1.375",
  ])
})

const pushedOut = (page: Page) =>
  page
    .locator("#mon :is([data-slot=price], h3, dd)")
    .evaluateAll((nodes) =>
      nodes
        .filter((node) => node.scrollWidth > node.clientWidth)
        .map((node) => node.textContent)
    )

for (const width of [320, 390, 820, 1440]) {
  test(`a price of nine digits and a long name stay in their column at ${width} px`, async ({
    page,
  }) => {
    await openAt(page, width, 900)
    await expect
      .poll(() => page.evaluate(() => document.documentElement.clientWidth))
      .toBeLessThanOrEqual(width)
    await expect.poll(() => pushedOut(page)).toEqual([])
    await expect.poll(() => cutLabels(page, "#mon")).toEqual([])
  })
}

test.describe("text at 200%", () => {
  test.skip(
    ({ browserName }) => browserName !== "chromium",
    "Only Chromium lets a test set the text size of the browser"
  )

  test("a phone gets one column, and prices and labels stay whole", async ({
    page,
  }) => {
    const sale = page.locator("#mon [data-slot=badge]").first()
    const before = await sale.evaluate((node) => node.clientWidth)
    await openAt(page, 320, 800)
    await setLargeText(page)
    await expect.poll(() => columnsOf(page)).toBe(1)
    await expect.poll(() => pushedOut(page)).toEqual([])
    await expect.poll(() => cutLabels(page, "#mon")).toEqual([])
    expect(await sale.evaluate((node) => node.clientWidth)).toBeGreaterThan(
      before * 1.5
    )
    const spilled = await page
      .locator("#mon [data-slot=badge]")
      .evaluateAll((badges) =>
        badges
          .filter(
            (badge) =>
              badge.scrollWidth > badge.clientWidth + 1 ||
              badge.scrollHeight > badge.clientHeight + 1
          )
          .map((badge) => badge.textContent)
      )
    expect(spilled).toEqual([])
  })

  for (const width of [320, 390]) {
    test(`no price breaks inside its number at ${width} px`, async ({
      page,
    }) => {
      await openAt(page, width, 800)
      await setLargeText(page)
      await expect.poll(() => columnsOf(page)).toBe(1)
      const broken = await page
        .locator("#mon :is([data-slot=price-now], [data-slot=price-was])")
        .evaluateAll((amounts) =>
          amounts
            .filter((amount) => {
              const text = document.createRange()
              if (amount.lastChild) text.selectNodeContents(amount.lastChild)
              return text.getClientRects().length !== 1
            })
            .map((amount) => amount.textContent)
        )
      expect(broken).toEqual([])
    })
  }

  test("a tablet gets two columns", async ({ page }) => {
    await openAt(page, 820, 800)
    await setLargeText(page)
    await expect.poll(() => columnsOf(page)).toBe(2)
  })
})

test("a photo does not change while its button waits for the page", async ({
  page,
}) => {
  const [locked, open] = [
    tileOf(page, "Ghế chờ trang sẵn sàng"),
    tileOf(page, "Ghế đã sẵn sàng"),
  ]
  const button = locked.getByRole("button", { name: /^Xem nhanh/ })
  await expect(button).toBeDisabled()
  expect(await photoLooks(locked)).toEqual(await photoLooks(open))
  await expect(button).toHaveCSS("background-color", "rgba(0, 0, 0, 0)")
  await expect(button).not.toHaveCSS("cursor", "zoom-in")
})

test("what is sold out turns pale, its label does not", async ({ page }) => {
  const tile = tileOf(page, "Đèn thả Phễu")
  await expect(slot(tile, "cutout")).toHaveCSS("opacity", "0.7")
  await expect(tile.getByText("Tạm hết")).toHaveCSS("opacity", "1")
})

test("Tab goes through the grid as the eye does", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Safari does not tab to links")
  const stops = await page.locator("[data-testid=grid] :is(a, button)").count()
  await page
    .getByTestId("grid")
    .getByRole("button")
    .first()
    .evaluate((node) => {
      node.focus()
    })
  const seen: { name: string; row: number; column: number }[] = []
  for (let stop = 0; stop < stops; stop++) {
    seen.push(
      // oxlint-disable-next-line no-await-in-loop -- the focus is in one place at a time
      await page.evaluate(() => {
        const tile = document.activeElement?.closest("li")
        const box = tile?.getBoundingClientRect()
        return {
          name: tile?.querySelector("h3")?.textContent ?? "outside the grid",
          row: Math.round((box?.top ?? 0) + window.scrollY),
          column: Math.round(box?.left ?? 0),
        }
      })
    )
    // oxlint-disable-next-line no-await-in-loop -- the focus is in one place at a time
    await page.keyboard.press("Tab")
  }
  const byEye = seen.toSorted(
    (one, other) => one.row - other.row || one.column - other.column
  )
  expect(seen).toEqual(byEye)
  expect(new Set(seen.map(({ name }) => name)).size).toBe(6)
})

test("the focus on a photo shows inside its edge, on a dark photo too", async ({
  page,
}) => {
  const button = page.getByRole("button", { name: "Xem nhanh Ghế bành Thu" })
  await page.keyboard.press("Tab")
  await button.focus()
  await expect(button).toHaveCSS("outline-width", "2px")
  await expect(button).toHaveCSS("outline-offset", "-4px")
  expect(await style(button, "box-shadow")).toContain("8px inset")
})

test("the heart shows under the mouse, with the focus, and when it is saved", async ({
  page,
}) => {
  const actions = slot(tileOf(page, "Sofa Nghệ 2 chỗ"), "product-tile-actions")
  await page.mouse.move(0, 0)
  await expect(actions).toHaveCSS("opacity", "0")
  await expect(
    slot(tileOf(page, "Ghế ăn Gạch"), "product-tile-actions")
  ).toHaveCSS("opacity", "1")
  await tileOf(page, "Sofa Nghệ 2 chỗ").hover()
  await expect(actions).toHaveCSS("opacity", "1")
  await page.mouse.move(0, 0)
  await expect(actions).toHaveCSS("opacity", "0")
  await actions.getByRole("button").focus()
  await expect(actions).toHaveCSS("opacity", "1")
})

test.describe("with a finger", () => {
  test.use({ hasTouch: true, isMobile: true })

  test("the heart always shows, and every target is 44 px high", async ({
    page,
  }) => {
    for (const actions of await page
      .locator("#mon [data-slot=product-tile-actions]")
      .all()) {
      // oxlint-disable-next-line no-await-in-loop -- one page, one look after the other
      await expect(actions).toHaveCSS("opacity", "1")
    }
    const targets = await page
      .locator("#mon :is(a, button)")
      .evaluateAll((nodes) =>
        nodes.map((node) => {
          const after = getComputedStyle(node, "::after")
          const extra =
            after.position === "absolute" && node.tagName === "A"
              ? -Number.parseFloat(after.top) - Number.parseFloat(after.bottom)
              : 0
          return node.getBoundingClientRect().height + extra
        })
      )
    expect(Math.min(...targets)).toBeGreaterThanOrEqual(44)
  })
})

test("a screen reader hears the colors as one picture, and the number of products", async ({
  page,
}) => {
  const grid = page.getByTestId("grid")
  await expect(grid).toHaveRole("list")
  await expect(grid.getByRole("listitem")).toHaveCount(6)
  await expect(
    page.getByRole("img", {
      name: "Có 7 màu: caramel, nâu hạt dẻ, xám, kem, rêu, đen, trắng",
    })
  ).toBeVisible()
  await expect(grid.getByRole("heading", { level: 3 })).toHaveCount(6)
})

test("a photo has the corner of its tile", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium draws a soft corner")
  const tile = tileOf(page, "Ghế bành Thu")
  const media = slot(tile, "product-tile-media")
  for (const property of ["corner-shape", "border-top-left-radius"]) {
    // oxlint-disable-next-line no-await-in-loop -- one page, one look after the other
    expect(await style(slot(tile, "photo"), property), property).toBe(
      // oxlint-disable-next-line no-await-in-loop -- one page, one look after the other
      await style(media, property)
    )
  }
})

const brokenPhotos = async (page: Page) => {
  await page.route("**/*.webp", (route) => route.abort())
  await page.reload()
  return {
    cutout: tileOf(page, "Đèn mất ảnh").getByRole("img"),
    photo: tileOf(page, "Ghế ảnh phòng").getByRole("img"),
  }
}

test("a photo that does not load keeps its words for a screen reader and hides them from the eye", async ({
  page,
}) => {
  const { cutout, photo } = await brokenPhotos(page)
  await expect(cutout).toHaveAccessibleName(/^Đèn thả Phễu/)
  await expect(photo).toHaveAccessibleName(/^Ghế bành Thu/)
  await expect(cutout).toHaveCSS("color", "rgba(0, 0, 0, 0)")
  await expect(photo).toHaveCSS("color", "rgba(0, 0, 0, 0)")
})

const coverOf = (image: Locator) =>
  image.evaluate((node) => {
    const { content, position, backgroundColor } = getComputedStyle(
      node,
      "::after"
    )
    return { content, position, isClear: backgroundColor.endsWith(" 0)") }
  })

test("a photo that does not load leaves a plain tile", async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName === "webkit",
    "Safari reports the style of ::after on a broken photo but does not draw it: its question mark stays"
  )
  const cover = { content: '""', position: "absolute", isClear: false }
  const { cutout, photo } = await brokenPhotos(page)
  expect(await coverOf(cutout)).toEqual(cover)
  expect(await coverOf(photo)).toEqual(cover)
})

test("the focus of the heart has a white band, so it shows on a dark photo", async ({
  page,
}) => {
  const heart = page.getByRole("button", { name: "Lưu món Ghế bành Thu" })
  await page.keyboard.press("Tab")
  await heart.focus()
  await expect(heart).toHaveCSS("outline-width", "2px")
  await expect
    .poll(() => style(heart, "box-shadow"))
    .toContain("rgb(255, 255, 255) 0px 0px 0px 6px")
})

test("with forced colors dark furniture still stands on a light tile", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Only Chromium emulates forced colors")
  await stopMotion(page)
  const media = slot(tileOf(page, "Ghế xoay Hạt Dẻ"), "product-tile-media")
  const more = media.getByText("+3")
  const before = [
    await style(media, "background-color"),
    await style(more, "color"),
  ]
  await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" })
  expect([
    await style(media, "background-color"),
    await style(more, "color"),
  ]).toEqual(before)
})
