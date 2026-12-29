import { beforeAll, expect, test } from "vite-plus/test"

import { lintOutsideTheSource } from "../lint-probe"

const name = "lint-classes-probe.tsx"
const places = {
  shared: `packages/ui/gallery/${name}`,
  web: `apps/web/src/__tests__/${name}`,
  dashboard: `apps/dashboard/src/components/__tests__/${name}`,
}

const code = `import { cn } from "@workspace/ui/lib/utils"
import { cva } from "class-variance-authority"

import { ApiError } from "@workspace/core/errors/api-error"

export const failure = new ApiError(500)
export const inCva = cva("bg-nope")
export const inCn = cn("p-2 p-4")
export const rounded = cn("rounded-[7px]")
export const ours = cn("tone-sky control-lg bg-tone-2 text-title shape-clover")
export const Probe = () => <div className="flex rounded-foo" />
`

let output = ""

beforeAll(() => {
  output = lintOutsideTheSource(Object.values(places), code)
})

const found = (file: string, rule: string) =>
  output
    .split("\n")
    .filter((line) => line.includes(file) && line.includes(rule))
    .join("\n")

test.each(Object.entries(places))(
  "%s: a class that does not exist or fights another is refused",
  (_place, file) => {
    const unknown = found(file, "no-unknown-classes")
    expect(unknown).toContain("bg-nope")
    expect(unknown).toContain("rounded-foo")
    expect(unknown).not.toMatch(/tone|control|title|shape/)
    expect(found(file, "no-conflicting-classes")).toContain("p-2")
  }
)

test("a number of its own is refused in the shared components too", () => {
  expect(found(places.shared, "no-raw-values")).toContain("7px")
})

test("the shared components take nothing from the apps", () => {
  expect(found(places.shared, "no-restricted-imports")).toContain("packages/ui")
})
