import { spawnSync } from "node:child_process"
import { readFileSync } from "node:fs"

import { expect, test } from "vite-plus/test"

import { browserRuns, readWorkflow, steps } from "../rehearse"

test("a rehearsal runs what the job checks of CI runs, in the image of CI", () => {
  const { browsers, postgres, checks } = readWorkflow(
    readFileSync(
      new URL("../../.github/workflows/ci.yml", import.meta.url),
      "utf8"
    )
  )
  expect(browsers).toMatch(/^mcr\.microsoft\.com\/playwright:v[\d.]+-noble$/)
  expect(postgres).toMatch(/^postgres:[\d.]+-alpine$/)
  expect(checks).toEqual([
    "pnpm audit --prod",
    "pnpm check",
    "pnpm knip",
    "pnpm test",
  ])
})

const run = (commands: string[]) =>
  spawnSync("bash", ["-s"], {
    input: steps(commands),
    encoding: "utf8",
    env: { ...process.env, INNER: steps(["true"]) },
  })

test.skipIf(process.platform === "win32")(
  "every step runs, and one that failed fails the rehearsal",
  () => {
    const red = run(["echo fault; false", "cat", "true"])
    expect(red.status).toBe(1)
    expect(red.stdout.replaceAll(/\d+ s/g, "0 s")).toBe(
      "FAILED  0 s  echo fault; false\nfault\nok      0 s  cat\nok      0 s  true\n"
    )
    expect(run(["cat", "true"]).status).toBe(0)
  }
)

test.skipIf(process.platform === "win32")(
  "a rehearsal inside a step leaves the log of that step whole",
  () => {
    const { stdout } = run(['echo fault; bash -c "$INNER"; false'])
    expect(stdout.split("\n").slice(1, 3)).toEqual([
      "fault",
      expect.stringMatching(/^ok .* true$/),
    ])
  }
)

const web = "pnpm --filter web exec playwright test --workers=3"
const ui = "pnpm --filter ui exec playwright test --workers=3"

test.each([
  ["code that no browser test names", ["apps/web/src/a.ts"], [], []],
  [
    "named files run together, three times",
    ["apps/web/src/a.ts"],
    ["apps/web/e2e/cart.spec.ts", "apps/web/e2e/menu.spec.ts"],
    [`${web} cart.spec.ts menu.spec.ts --repeat-each=3`],
  ],
  [
    "a shared component runs the whole gallery",
    ["packages/ui/src/components/button.tsx"],
    ["apps/web/e2e/cart.spec.ts"],
    [`${web} cart.spec.ts --repeat-each=3`, ui],
  ],
  [
    "a test of the gallery runs alone",
    ["packages/ui/gallery/site.spec.ts", "packages/ui/README.md"],
    ["packages/ui/gallery/site.spec.ts"],
    [`${ui} site.spec.ts --repeat-each=3`],
  ],
])("browsers: %s", (_, changed, specs, runs) => {
  expect(browserRuns(changed, specs)).toEqual(runs)
})
