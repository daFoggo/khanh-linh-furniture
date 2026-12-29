import { expect, test } from "vite-plus/test"

import { importRules, uiImportRules } from "../lint-boundaries"

const refused = (layer: Parameters<typeof importRules>[0]) =>
  JSON.stringify(importRules(layer))

test("the shared components know nothing of the apps", () => {
  const [, { patterns }] = uiImportRules["no-restricted-imports"]
  const isRefused = (name: string) =>
    patterns.some(({ regex }) => new RegExp(regex).test(name))
  expect(isRefused("@workspace/core/errors/api-error")).toBe(true)
  expect(isRefused("@workspace/db/schema")).toBe(true)
  expect(isRefused("@workspace/ui/lib/utils")).toBe(false)
})

test("nobody takes cn from its package", () => {
  for (const layer of ["route", "feature", "shared"] as const)
    expect(refused(layer)).toContain('"name":"cn"')
  expect(JSON.stringify(uiImportRules)).toContain('"name":"cn"')
})

test("an app opens a form in a drawer, not in a plain dialog or sheet", () => {
  for (const layer of [
    "route",
    "feature",
    "featureFolder",
    "featureSubfolder",
    "shared",
  ] as const) {
    const { paths } = importRules(layer)["no-restricted-imports"][1]
    const names = paths.map(({ name }) => name)
    expect(names).toContain("@workspace/ui/components/dialog")
    expect(names).toContain("@workspace/ui/components/sheet")
    expect(names).not.toContain("@workspace/ui/components/alert-dialog")
  }
})
