import { beforeAll, expect, test } from "vite-plus/test"

import { lintOutsideTheSource } from "../lint-probe"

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
  output = lintOutsideTheSource([...refused, allowed], code)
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
