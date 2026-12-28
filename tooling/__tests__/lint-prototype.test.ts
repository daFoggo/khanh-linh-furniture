import { spawnSync } from "node:child_process"
import { rmSync, writeFileSync } from "node:fs"

import { afterAll, beforeAll, expect, test } from "vite-plus/test"

const name = "lint-prototype-probe.ts"
const refused = [
  `packages/ui/src/lib/${name}`,
  `packages/ui/gallery/${name}`,
  `packages/core/src/${name}`,
  `packages/db/src/${name}`,
  `apps/web/src/${name}`,
  `apps/web/e2e/${name}`,
  `apps/dashboard/src/lib/${name}`,
  `tooling/${name}`,
]
const allowed = `packages/db/scripts/${name}`
const files = [...refused, allowed]

const code = `import "../../prototype/design/css/style.css"
import app from "../../prototype/design/app.js?raw"
import { prototypeFolder } from "./prototype.ts"

export { P } from "../../prototype/design/app.js"
export * from "../../prototype/design/app.js"
export const later = import("../../prototype/design/app.js")
export const used = [app, prototypeFolder]
`

let output = ""

beforeAll(() => {
  for (const file of files) writeFileSync(file, code)
  const { stdout } = spawnSync(
    process.execPath,
    ["node_modules/vite-plus/bin/vp", "lint", "--format=unix", ...files],
    { encoding: "utf8" }
  )
  output = stdout.replaceAll("\\", "/")
})

afterAll(() => {
  for (const file of files) rmSync(file, { force: true })
})

const linesOf = (file: string) =>
  output
    .split("\n")
    .filter(
      (line) => line.includes(file) && line.includes("prototype(no-import")
    )
    .map((line) => Number(/:(\d+):\d+:/.exec(line)?.[1]))

test.each(refused)("%s takes nothing from prototype/", (file) => {
  expect(linesOf(file)).toEqual([1, 2, 5, 6, 7])
})

test("the script that imports the sample data may read it", () => {
  expect(output).toContain(allowed)
  expect(linesOf(allowed)).toEqual([])
})
