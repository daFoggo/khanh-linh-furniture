import type { Locator, Page } from "@playwright/test"

export const atRest = (page: Page) =>
  page.evaluate(() => {
    const settle = async (calm: number, starts: number): Promise<void> => {
      if (calm >= 2) return
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => resolve())
      })
      if (document.querySelector("[data-starting-style]") && starts < 30) {
        return settle(0, starts + 1)
      }
      const active = document
        .getAnimations()
        .filter(
          ({ playState, pending, timeline, effect }) =>
            (playState === "running" || pending) &&
            timeline === document.timeline &&
            effect?.getComputedTiming().endTime !== Infinity
        )
      if (active.length > 0) {
        await Promise.allSettled(active.map(({ finished }) => finished))
        return settle(0, starts)
      }
      return settle(calm + 1, starts)
    }
    return settle(0, 0)
  })

export async function edges(page: Page, element: Locator) {
  await atRest(page)
  const box = await element.boundingBox()
  if (!box) throw new Error("Nothing to measure")
  const { x, y, width, height } = box
  const [left, top, right, bottom] = [x, y, x + width, y + height].map(
    Math.round
  )
  return { left, top, right, bottom }
}

// why: Playwright has no finger that moves, only one that taps, https://playwright.dev/docs/touch-events
export async function putFinger(page: Page, on: Locator) {
  const box = await on.boundingBox()
  if (!box) throw new Error("Nothing to swipe")
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  const touch = await page.context().newCDPSession(page)
  const send = (
    type: "touchStart" | "touchMove" | "touchEnd",
    by: { x: number; y: number }[]
  ) =>
    touch.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: by.map(({ x, y }) => ({ x: start.x + x, y: start.y + y })),
    })
  await send("touchStart", [{ x: 0, y: 0 }])
  return {
    move: (x: number, y: number) => send("touchMove", [{ x, y }]),
    lift: () => send("touchEnd", []),
  }
}

export async function swipe(
  page: Page,
  from: Locator,
  by: { x: number; y: number }
) {
  const finger = await putFinger(page, from)
  for (const part of [0.1, 0.25, 0.5, 0.75, 1]) {
    // oxlint-disable-next-line no-await-in-loop -- a finger moves step by step
    await finger.move(by.x * part, by.y * part)
  }
  await finger.lift()
}
