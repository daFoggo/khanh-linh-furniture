import { existsSync, globSync, readFileSync } from "node:fs"
import { dirname, join } from "node:path"

import { expect, test } from "vite-plus/test"

const slashes = (path: string) => path.replaceAll("\\", "/")
const read = (path: string) => readFileSync(path, "utf8")

type Package = { name: string; exports?: Record<string, string> }
const exportsOf = new Map(
  globSync("packages/*/package.json").map((file) => {
    const { name, exports = {} }: Package = JSON.parse(read(file))
    return [name, { folder: slashes(dirname(file)), exports }] as const
  })
)

function inWorkspace(specifier: string) {
  const [, name = "", rest = ""] = /^(@workspace\/[^/]+)\/(.*)$/.exec(
    specifier
  ) ?? ["", "", ""]
  const found = exportsOf.get(name)
  if (!found) return undefined
  for (const [key, target] of Object.entries(found.exports)) {
    const [before = "", after] = key.slice(2).split("*")
    if (after === undefined ? rest === before : rest.startsWith(before)) {
      return join(found.folder, target.replace("*", rest.slice(before.length)))
    }
  }
  return undefined
}

function resolve(from: string, specifier: string, app: string) {
  const path = specifier.startsWith("@/")
    ? join(app, "src", specifier.slice(2))
    : specifier.startsWith(".")
      ? join(dirname(from), specifier)
      : inWorkspace(specifier)
  return ["", ".tsx", ".ts"]
    .map((end) => slashes(`${path}${end}`))
    .find((file) => /\.tsx?$/.test(file) && existsSync(file))
}

function reachedBy(app: string) {
  const reached = new Set(
    globSync(`${app}/src/**/*.{ts,tsx}`, {
      exclude: ["**/__tests__/**"],
    }).map(slashes)
  )
  for (const file of reached) {
    for (const [, specifier = ""] of read(file).matchAll(
      /(?:from|import)\s*\(?\s*"([^"]+)"/g
    )) {
      const next = resolve(file, specifier, app)
      if (next) reached.add(next)
    }
  }
  return reached
}

const leftOut = (app: string, css: string) =>
  [...css.matchAll(/@source not "([^"]+)"/g)].map(([, path = ""]) =>
    slashes(join(app, "src", path))
  )

const wronglyLeftOut = (app: string, css: string) => {
  const reached = reachedBy(app)
  return leftOut(app, css).filter((file) => reached.has(file))
}

test.each(["apps/web", "apps/dashboard"])(
  "%s leaves out only components that it does not use",
  (app) => {
    const css = read(`${app}/src/styles.css`)
    expect(wronglyLeftOut(app, css)).toEqual([])
    expect(leftOut(app, css).filter((file) => !existsSync(file))).toEqual([])
  }
)

const leaveOut = (name: string) =>
  `@source not "../../../packages/ui/src/components/${name}.tsx";`

test("a component that an app reaches, also through another package, is found", () => {
  expect(wronglyLeftOut("apps/web", leaveOut("button"))).toHaveLength(1)
  expect(wronglyLeftOut("apps/web", leaveOut("spinner"))).toHaveLength(1)
  expect(wronglyLeftOut("apps/web", leaveOut("sidebar"))).toEqual([])
})

const styles = globSync("{apps,packages}/**/*.css", {
  exclude: (path) =>
    /(?:^|[\\/])(?:node_modules|dist|\.output|test-results)$/.test(path),
}).map(slashes)

test("only the shared theme, each app and the gallery hold CSS", () => {
  expect(styles.toSorted()).toEqual([
    "apps/dashboard/src/styles.css",
    "apps/web/src/styles.css",
    "packages/ui/gallery/styles.css",
    "packages/ui/src/styles/globals.css",
  ])
})

const fromPrototype = (css: string) =>
  css.match(/(?:@import|@source|url\()[^;]*prototype\/[^;]*/g) ?? []

test("no CSS takes a file of the prototype", () => {
  expect(
    fromPrototype('@import "../../../prototype/design/css/style.css";')
  ).toHaveLength(1)
  expect(styles.flatMap((file) => fromPrototype(read(file)))).toEqual([])
})
