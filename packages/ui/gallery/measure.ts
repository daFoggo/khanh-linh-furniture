import type { Locator, Page } from "@playwright/test"

export async function openPage(page: Page) {
  await page.goto("/")
  await page.locator("main").waitFor()
  await page.evaluate(() => document.fonts.ready)
}

// why: resized after it opened, a page in WebKit sometimes keeps the media queries of the old size for good, so the size comes first, https://playwright.dev/docs/api/class-page#page-set-viewport-size
export async function openAt(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height })
  await openPage(page)
}

export const stopMotion = (page: Page) =>
  page.addStyleTag({
    content:
      "*, ::before, ::after, ::details-content { transition: none !important; animation: none !important }",
  })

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

const luminanceOf = (rgb: number[]) => {
  const [r = 0, g = 0, b = 0] = rgb.map((value) => {
    const part = value / 255
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const contrastOf = (one: number[], other: number[]) => {
  const [first, second] = [luminanceOf(one), luminanceOf(other)]
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05)
}

export const edgesOf = async (page: Page, inside: string) => {
  const edges = await page.evaluate((root) => {
    const canvas = document.createElement("canvas")
    const context = canvas.getContext("2d", { willReadFrequently: true })
    if (!context) throw new Error("No canvas")
    const paint = (colors: string[]) => {
      for (const color of ["#fff", ...colors]) {
        context.fillStyle = color
        context.fillRect(0, 0, 1, 1)
      }
      return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3)
    }
    return [...document.querySelectorAll(`${root}, ${root} *`)]
      .filter((element) => element.checkVisibility({ opacityProperty: true }))
      .flatMap((element) => {
        const under: string[] = []
        for (let box = element.parentElement; box; box = box.parentElement)
          under.unshift(getComputedStyle(box).backgroundColor)
        const outside = paint(under)
        const label = [
          element.tagName.toLowerCase(),
          element.getAttribute("data-slot") ?? "",
          element.textContent.trim().slice(0, 24),
        ].join(" ")
        const isExempt = element.matches(
          "[data-slot=swatch], [aria-invalid=true], [data-slot=input-group]:has([aria-invalid=true])"
        )
        return [undefined, "::before", "::after"].flatMap((pseudo) => {
          const look = getComputedStyle(element, pseudo)
          if (pseudo && look.content === "none") return []
          const filled = [...under, look.backgroundColor]
          const unseen = new Set([paint(filled).join(), outside.join()])
          const lines = [
            ...["top", "right", "bottom", "left"].map((side) => ({
              width: parseFloat(look.getPropertyValue(`border-${side}-width`)),
              color: look.getPropertyValue(`border-${side}-color`),
              isOnFill: look.backgroundClip === "border-box",
            })),
            {
              width:
                look.outlineStyle === "none"
                  ? 0
                  : parseFloat(look.outlineWidth),
              color: look.outlineColor,
              isOnFill: false,
            },
            ...(look.boxShadow.match(/(?:[^,(]|\([^)]*\))+/g) ?? []).map(
              (shadow) => {
                const [, , blur = "0", spread = "0"] =
                  shadow.match(/-?[\d.]+px/g) ?? []
                return {
                  width: parseFloat(blur) === 0 ? parseFloat(spread) : 0,
                  color: shadow.replace(/-?[\d.]+px|inset/g, "").trim(),
                  isOnFill: shadow.includes("inset"),
                }
              }
            ),
          ].filter(({ width }) => width > 0)
          return lines.flatMap(({ width, color, isOnFill }) => {
            const line = paint([...(isOnFill ? filled : under), color])
            if (unseen.has(line.join())) return []
            const name = `${label}${pseudo ?? ""}`
            return [{ name, isExempt, width, line, outside }]
          })
        })
      })
  }, inside)
  return edges.map(({ name, isExempt, width, line, outside }) => ({
    name,
    isExempt,
    width,
    contrast: contrastOf(line, outside),
  }))
}
