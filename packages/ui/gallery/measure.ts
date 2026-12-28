import type { Locator, Page } from "@playwright/test"

export async function openPage(page: Page) {
  await page.goto("/")
  await page.evaluate(() => document.fonts.ready)
}

// why: resized after it opened, a page in WebKit sometimes keeps the media queries of the old size for good, so the size comes first, https://playwright.dev/docs/api/class-page#page-set-viewport-size
export async function openAt(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height })
  await openPage(page)
}

export const style = (locator: Locator, name: string) =>
  locator.evaluate(
    (element, property) => getComputedStyle(element).getPropertyValue(property),
    name
  )

export const easingOf = (control: Locator, property: string) =>
  control.evaluate((node, name) => {
    const { transitionProperty, transitionTimingFunction } =
      getComputedStyle(node)
    const curves =
      transitionTimingFunction.match(/[\w-]+(?:\([^()]*\))?/g) ?? []
    const place = transitionProperty.split(", ").indexOf(name)
    return place < 0 ? "none" : curves[place % curves.length]
  }, property)

export const looksOf = (control: Locator) =>
  control.evaluate((node) =>
    [node, ...node.querySelectorAll("*")].map((part) => {
      const look = getComputedStyle(part)
      return [
        look.backgroundColor,
        look.color,
        look.borderTopColor,
        look.borderRadius,
        look.boxShadow,
        look.textUnderlineOffset,
        look.opacity,
        look.scale,
        look.rotate,
        look.clipPath,
      ].join("; ")
    })
  )

export const heights = {
  comfortable: { sm: 44, default: 48, lg: 56 },
  compact: { sm: 32, default: 40, lg: 48 },
}

export const measureControls = (page: Page, density: string, size: string) =>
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

export const cutLabels = (page: Page, section: string) =>
  page.evaluate(
    (id) => [
      ...(document.documentElement.scrollWidth > window.innerWidth
        ? [`the page: ${document.documentElement.scrollWidth}`]
        : []),
      ...Array.from(document.querySelectorAll(`${id} button, ${id} a`))
        .filter(
          (button) =>
            button.scrollWidth > button.clientWidth ||
            button.scrollHeight > button.clientHeight
        )
        .filter((button) => !button.querySelector("[data-slot=count-badge]"))
        .map((button) => button.textContent)
        .filter(Boolean),
    ],
    section
  )
