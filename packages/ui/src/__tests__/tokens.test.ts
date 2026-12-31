import { readFileSync, readdirSync } from "node:fs"

import { expect, test } from "vite-plus/test"

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8").replace(
    /\/\*[^]*?\*\//g,
    ""
  )
const css = read("../styles/globals.css")
const design = read("../../../../prototype/design/src/theme.css")
const tailwind = read("../../node_modules/tailwindcss/theme.css")
const components = new URL("../components/", import.meta.url)

const screens = [
  "",
  ...["md", "lg", "xl"].map((name) => `width >= theme(--breakpoint-${name})`),
  "prefers-contrast: more",
]

function valuesAt(source: string, media: string) {
  const start = media ? source.indexOf(`@media (${media})`) : 0
  const next = source.indexOf("\n@media", start)
  const block = source
    .slice(start, next === -1 ? undefined : next)
    .replace(/@theme inline \{[^]*?\n\}/g, "")
  return new Map(
    [...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(
      ([, name = "", value = ""]) => [
        name,
        value
          .replace(/\s+/g, " ")
          .replace(/\( | \)/g, (space) => space.trim())
          .replace(/(^|[ (])\.(?=\d)/g, "$10."),
      ]
    )
  )
}

const elsewhere =
  /^--(?:(?:sky|blush|butter|leaf)(?:-\d)?|duration-.+|height-.+|corner|radius-(?:control|full))$/

const changedOnPurpose = new Map([
  [
    "--font-sans",
    '"Allo", "Allo on Arial", "Allo on Roboto", system-ui, sans-serif',
  ],
  ["--input", "--alpha(var(--color-zinc-500) / 80%)"],
  ["--ring", "var(--primary)"],
  ["--overlay", "--alpha(var(--color-black) / 10%)"],
])

for (const screen of screens) {
  test(`the values of the design: ${screen || "a phone"}`, () => {
    const ours = valuesAt(css, screen)
    const theirs = [...valuesAt(design, screen)].filter(
      ([name]) => !elsewhere.test(name)
    )
    expect(theirs.length).toBeGreaterThan(0)
    expect(theirs.map(([name]) => [name, ours.get(name)])).toEqual(
      theirs.map(([name, value]) => [
        name,
        screen === "" ? (changedOnPurpose.get(name) ?? value) : value,
      ])
    )
  })
}

const palette = new Map([...valuesAt(tailwind, ""), ...valuesAt(css, "")])

function color(name: string, back = "--card"): number[] {
  const value = palette.get(name) ?? ""
  const reference = /^var\((.+)\)$/.exec(value)?.[1]
  if (reference) return color(reference, back)
  const [, ink, percent] =
    /^--alpha\(var\((.+)\) \/ (\d+)%\)$/.exec(value) ?? []
  if (ink) return over(ink, Number(percent), back)
  if (value === "#fff") return [1, 1, 1]
  const [, l, c, h] = /^oklch\(([\d.]+)% ([\d.]+) ([\d.]+)\)$/.exec(value) ?? []
  if (!l || !c || !h) throw new Error(`${name} is not a color: ${value}`)
  return linear(Number(l) / 100, Number(c), Number(h))
}

function linear(l: number, c: number, h: number) {
  const angle = (h * Math.PI) / 180
  const a = c * Math.cos(angle)
  const b = c * Math.sin(angle)
  const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
    -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
    -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z,
  ].map((value) => Math.min(1, Math.max(0, value)))
}

const gamma = (value: number) =>
  value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055
const inverseGamma = (value: number) =>
  value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4

function over(front: string, percent: number, back: string) {
  const under = color(back).map(gamma)
  return color(front).map((value, index) =>
    inverseGamma(
      (gamma(value) * percent + (under[index] ?? 0) * (100 - percent)) / 100
    )
  )
}

const luminance = ([r = 0, g = 0, b = 0]: number[]) =>
  0.2126 * r + 0.7152 * g + 0.0722 * b

function contrastOf(front: number[], back: number[]) {
  const [high = 0, low = 0] = [luminance(front), luminance(back)].toSorted(
    (a, b) => b - a
  )
  return (high + 0.05) / (low + 0.05)
}
const contrast = (front: string, back: string) =>
  contrastOf(color(front, back), color(back))

const tones = ["sky", "red", "amber", "green"].flatMap((name) =>
  [100, 200, 300].map((step) => `--color-${name}-${step}`)
)

const text: Record<string, string[]> = {
  "--foreground": [
    "--background",
    "--card",
    "--popover",
    "--muted",
    "--accent",
    "--canvas",
    "--field",
    "--field-hover",
    ...tones,
  ],
  "--muted-foreground": [
    "--background",
    "--muted",
    "--accent",
    "--canvas",
    "--field",
    "--field-hover",
  ],
  "--primary": ["--background", "--muted", "--canvas"],
  "--primary-foreground": ["--primary", "--primary-hover", "--primary-active"],
  "--secondary-foreground": ["--secondary"],
  "--accent-foreground": ["--accent"],
  "--destructive": ["--background", "--muted", "--canvas"],
  "--inverse-foreground": ["--inverse", "--inverse-hover"],
  "--inverse-muted": ["--inverse"],
  "--sidebar-foreground": ["--sidebar"],
  "--sidebar-accent-foreground": ["--sidebar-accent"],
  "--sidebar-primary-foreground": ["--sidebar-primary"],
}
const marks: Record<string, string[]> = {
  "--input": ["--background", "--card"],
  "--ring": [
    "--background",
    "--muted",
    "--accent",
    "--canvas",
    "--field",
    "--field-hover",
    ...tones,
  ],
  "--success": ["--background"],
  "--like": ["--background", "--muted"],
  "--inverse-foreground": ["--inverse"],
}

for (const [pairs, least] of [
  [text, 4.5],
  [marks, 3],
] as const) {
  test.each(
    Object.entries(pairs).flatMap(([front, backs]) =>
      backs.map((back) => [front, back] as const)
    )
  )(`%s on %s has a contrast of at least ${least}`, (front, back) => {
    expect(contrast(front, back)).toBeGreaterThanOrEqual(least)
  })
}

test.each(["--foreground", "--muted-foreground", "--destructive"])(
  "%s stays readable in a wrong field, also under the mouse",
  (front) => {
    const tints = [...css.matchAll(/--destructive\) \/ (\d+)%/g)].map(
      ([, percent]) => Number(percent)
    )
    expect(tints.length).toBeGreaterThan(1)
    for (const percent of tints) {
      expect(
        contrastOf(color(front), over("--destructive", percent, "--card"))
      ).toBeGreaterThanOrEqual(4.5)
    }
  }
)

const classes = readdirSync(components).map((file) => ({
  file,
  source: readFileSync(new URL(file, components), "utf8"),
}))

test("red text stays readable on its own tint, also under the mouse and pressed", () => {
  const tints = classes.flatMap(({ file, source }) =>
    [...source.matchAll(/"[^"\n]*\btext-destructive\b[^"\n]*"/g)].flatMap(
      ([names]) =>
        names
          .slice(1, -1)
          .split(" ")
          .filter((name) => !name.startsWith("dark:"))
          .flatMap((name) => {
            const percent = /bg-destructive\/(\d+)$/.exec(name)?.[1]
            return percent ? [{ file, name, percent: Number(percent) }] : []
          })
    )
  )
  expect(tints.length).toBeGreaterThan(3)
  const weak = tints.flatMap(({ file, name, percent }) =>
    ["--background", "--muted"]
      .map((back) => ({
        back,
        ratio: contrastOf(
          color("--destructive"),
          over("--destructive", percent, back)
        ),
      }))
      .filter(({ ratio }) => ratio < 4.5)
      .map(
        ({ back, ratio }) => `${file} ${name} on ${back}: ${ratio.toFixed(2)}`
      )
  )
  expect(weak).toEqual([])
})

test("blue tint button text stays readable at rest, hover, and active", () => {
  const tints = classes.flatMap(({ file, source }) =>
    [...source.matchAll(/"[^"\n]*\btext-primary\b[^"\n]*"/g)].flatMap(
      ([names]) =>
        names
          .slice(1, -1)
          .split(" ")
          .filter((name) => !name.startsWith("dark:"))
          .flatMap((name) => {
            const percent = /bg-primary\/(\d+)$/.exec(name)?.[1]
            return percent ? [{ file, name, percent: Number(percent) }] : []
          })
    )
  )
  expect(tints.length).toBeGreaterThan(2)
  const weak = tints.flatMap(({ file, name, percent }) => {
    const ratio = contrastOf(
      color("--primary"),
      over("--primary", percent, "--background")
    )
    return ratio < 4.5 ? [`${file} ${name}: ${ratio.toFixed(2)}`] : []
  })
  expect(weak).toEqual([])
})

test("a focus ring has an outline for forced colors", () => {
  const missing = classes.flatMap(({ file, source }) =>
    (source.match(/"[^"\n]*"/g) ?? [])
      .filter((names) => /[\s"]focus-visible:ring-(?!0)/.test(names))
      .filter((names) => !names.includes("focus-visible:outline-hidden"))
      .map(() => file)
  )
  expect(missing).toEqual([])
})

test("no component draws a faint focus ring or animates everything", () => {
  const faint = classes.filter(({ source }) =>
    /ring-(?:ring|destructive)\/\d|transition-all/.test(source)
  )
  expect(faint.map(({ file }) => file)).toEqual([])
})
