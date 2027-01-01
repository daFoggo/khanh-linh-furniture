import type { Locator, Page } from "@playwright/test"

export async function openPage(page: Page) {
  await page.goto("/")
  await page.locator("#root section").last().waitFor()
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

type Exception = { selector: string; why: string; most?: number }

export const edgesOf = async (
  page: Page,
  inside: string,
  exceptions: Exception[] = []
) => {
  const edges = await page.evaluate(
    ({ root, except }) => {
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
        .filter((element) => !element.closest("svg"))
        .flatMap((element) => {
          const under: string[] = []
          for (let box = element.parentElement; box; box = box.parentElement)
            under.unshift(getComputedStyle(box).backgroundColor)
          const label = [
            element.tagName.toLowerCase(),
            element.getAttribute("data-slot") ?? "",
            element.textContent.trim().slice(0, 24),
          ].join(" ")
          const exception = except.findIndex((selector) =>
            element.matches(selector)
          )
          return [undefined, "::before", "::after"].flatMap((pseudo) => {
            const look = getComputedStyle(element, pseudo)
            if (pseudo && look.content === "none") return []
            const behind = pseudo
              ? [...under, getComputedStyle(element).backgroundColor]
              : under
            const outside = paint(behind)
            const box = element.getBoundingClientRect()
            const wide = pseudo ? parseFloat(look.width) || 0 : box.width
            const high = pseudo ? parseFloat(look.height) || 0 : box.height
            const longest = Math.max(wide, high)
            const filled = [...behind, look.backgroundColor]
            const unseen = new Set([paint(filled).join(), outside.join()])
            const lines = [
              ...["top", "right", "bottom", "left"].map((side, index) => ({
                width: parseFloat(
                  look.getPropertyValue(`border-${side}-width`)
                ),
                length: index % 2 ? high : wide,
                color: look.getPropertyValue(`border-${side}-color`),
                isOnFill: look.backgroundClip === "border-box",
              })),
              {
                width:
                  look.outlineStyle === "none"
                    ? 0
                    : parseFloat(look.outlineWidth),
                length: longest,
                color: look.outlineColor,
                isOnFill: false,
              },
              ...(look.boxShadow.match(/(?:[^,(]|\([^)]*\))+/g) ?? []).map(
                (shadow) => {
                  const [, , blur = "0", spread = "0"] =
                    shadow.match(/-?[\d.]+px/g) ?? []
                  return {
                    width: parseFloat(blur) === 0 ? parseFloat(spread) : 0,
                    length: longest,
                    color: shadow.replace(/-?[\d.]+px|inset/g, "").trim(),
                    isOnFill: shadow.includes("inset"),
                  }
                }
              ),
            ].filter(({ width }) => width > 0)
            const name = `${label}${pseudo ?? ""}`
            const drawn = lines.flatMap(
              ({ width, length, color, isOnFill }) => {
                const line = paint([...(isOnFill ? filled : behind), color])
                if (unseen.has(line.join())) return []
                return [{ name, exception, width, length, line, outside }]
              }
            )
            const fill = paint(filled)
            const thin = Math.min(wide, high)
            if (thin > 0 && thin <= 3 && fill.join() !== outside.join())
              drawn.push({
                name,
                exception,
                width: thin,
                length: longest,
                line: fill,
                outside,
              })
            return drawn
          })
        })
    },
    { root: inside, except: exceptions.map(({ selector }) => selector) }
  )
  return edges.map(({ name, exception, width, length, line, outside }) => {
    const contrast = contrastOf(line, outside)
    const { most = Infinity } = exceptions[exception] ?? { most: 0 }
    return { name, width, length, contrast, isAllowed: contrast <= most }
  })
}

export const shadowsOf = (page: Page, inside: string) =>
  page.evaluate(
    (root) =>
      [...document.querySelectorAll(`${root}, ${root} *`)]
        .filter((element) => element.checkVisibility({ opacityProperty: true }))
        .flatMap((element) =>
          [undefined, "::before", "::after"].flatMap((pseudo) => {
            const { boxShadow, filter } = getComputedStyle(element, pseudo)
            const shadows = boxShadow.match(/(?:[^,(]|\([^)]*\))+/g) ?? []
            const lifts = shadows.some((shadow) => {
              const [x, y, blur] = (shadow.match(/-?[\d.]+px/g) ?? []).map(
                parseFloat
              )
              return (
                !/rgba\(0, 0, 0, 0\)|\/ 0\)/.test(shadow) &&
                Boolean(x || y || blur)
              )
            })
            return lifts || filter.includes("drop-shadow")
              ? [element.getAttribute("data-slot") ?? element.tagName]
              : []
          })
        ),
    inside
  )

const allowedLines = [
  {
    selector: "[data-slot=checkbox], input[type=radio]",
    why: "nothing inside an empty box says that it is one",
  },
  {
    selector: "[data-slot=photo]",
    why: "a pale product must not melt into the page",
  },
  {
    selector: "[data-slot=swatch]",
    why: "a white color must show on white, and the chosen one has a ring",
  },
  {
    selector: "[data-slot=combobox-item][data-highlighted]",
    why: "the field above keeps the focus, so this line says which item Enter takes",
  },
  {
    selector: "[data-slot=page-progress] *",
    why: "a bar at the top of the window, only while a page is on its way",
  },
  {
    selector: "[data-slot=crop-frame], [data-slot=crop-guide]",
    why: "the crop rectangle and thirds guides are the interactive tool itself",
  },
  {
    selector:
      "[data-slot=dialog-content], [data-slot=alert-dialog-content], [data-slot=dropdown-menu-content], [data-slot=select-content], [data-slot=combobox-content], [data-slot=toast]",
    why: "the hairline that shadcn gives a floating layer",
    most: 1.3,
  },
]

export const linesIn = async (page: Page, inside: string) =>
  (await edgesOf(page, inside, allowedLines))
    .filter(({ isAllowed, length }) => !isAllowed && length >= 16)
    .map(
      ({ name, width, contrast }) =>
        `${name}: ${width}px, ${contrast.toFixed(2)}`
    )
