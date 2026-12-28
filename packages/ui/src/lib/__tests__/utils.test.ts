import { execFileSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

import { expect, test } from "vite-plus/test"

import { cn } from "../utils"

test.each([
  ["text-title text-primary", "text-title text-primary"],
  ["text-title text-sm", "text-sm"],
  ["bg-tone bg-muted", "bg-muted"],
  ["bg-primary bg-tone-2", "bg-tone-2"],
  ["rounded-control rounded-lg", "rounded-lg"],
  ["rounded-xl rounded-tile", "rounded-tile"],
  ["gap-4 gap-gap", "gap-gap"],
  ["px-4 p-pad", "p-pad"],
  ["duration-200 ease-out ease-bouncy", "duration-200 ease-bouncy"],
])("cn(%s) keeps %s", (given, kept) => {
  expect(cn(given)).toBe(kept)
})

const root = fileURLToPath(new URL("../../../", import.meta.url))

test("the merge tables follow globals.css: run `pnpm --filter ui tables`", () => {
  const folder = mkdtempSync(join(tmpdir(), "cn-"))
  const out = join(folder, "cn-tables.ts")
  const cli = join(root, "node_modules/cn/bin/cn.mjs")
  execFileSync(process.execPath, [
    cli,
    "build",
    "--full",
    "--quiet",
    "--css",
    join(root, "src/styles/globals.css"),
    "--out",
    out,
  ])
  const fresh = readFileSync(out, "utf8")
  rmSync(folder, { recursive: true })
  expect(readFileSync(join(root, "src/lib/cn-tables.ts"), "utf8")).toBe(fresh)
})
