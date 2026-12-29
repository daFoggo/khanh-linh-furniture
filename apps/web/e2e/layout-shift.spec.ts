import { expect, test } from "@playwright/test"

import { holdRequests } from "./helpers/hold-requests"
import { openAs } from "./helpers/sign-in"

declare global {
  interface PerformanceEntry {
    sources?: {
      node: Node | null
      previousRect: DOMRect
      currentRect: DOMRect
    }[]
  }
}

const DOWN_LIMIT_PX = 4
const SIDE_LIMIT_PX = 30

const whenAllHtmlIsPainted = async () => {
  for (let frames = 0; frames < 2;) {
    // oxlint-disable-next-line no-await-in-loop -- one frame after the other
    await new Promise(requestAnimationFrame)
    if (document.readyState !== "loading") frames += 1
  }
  return performance.now()
}

const collectShifts = async (since: number) => {
  const shifts: { down: number; side: number; moved: string[] }[] = []
  new PerformanceObserver((list) => {
    for (const { startTime, sources = [] } of list.getEntries()) {
      if (startTime < since) continue
      const moved = sources.map(({ node, previousRect, currentRect }) => {
        const element = node instanceof Element ? node : node?.parentElement
        const [from, to] = [previousRect, currentRect].map(
          ({ x, y, width, height }) =>
            [x, y, width, height].map(Math.round).join(" ")
        )
        return `${element?.tagName} ${element?.getAttribute("data-slot") ?? ""}: ${from} -> ${to}`
      })
      const furthest = (axis: "x" | "y") =>
        Math.max(
          0,
          ...sources.map(({ previousRect, currentRect }) =>
            Math.abs(currentRect[axis] - previousRect[axis])
          )
        )
      shifts.push({ down: furthest("y"), side: furthest("x"), moved })
    }
  }).observe({ type: "layout-shift", buffered: true })
  await document.fonts.ready
  await new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve))
  })
  return shifts
}

for (const width of [390, 1440]) {
  test(`nothing moves when fonts and scripts come late at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 })
    const visit = async (path: string) => {
      const release = await holdRequests(page, "**/*.{js,woff2}")
      await page.goto(path, { waitUntil: "commit" })
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
      const since = await page.evaluate(whenAllHtmlIsPainted)
      release()
      await page.waitForLoadState("networkidle")
      await expect(page.locator("button:disabled")).toHaveCount(0)
      const shifts = await page.evaluate(collectShifts, since)
      expect
        .soft(
          shifts.filter(
            ({ down, side }) => down > DOWN_LIMIT_PX || side > SIDE_LIMIT_PX
          ),
          path
        )
        .toEqual([])
    }
    await visit("/")
    await visit("/login")
    await openAs(page, "chu", "/dashboard/password")
    for (const path of ["/", "/faqs", "/accounts", "/password"]) {
      // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
      await visit(`/dashboard${path}`)
    }
    await visit("/")
  })
}
