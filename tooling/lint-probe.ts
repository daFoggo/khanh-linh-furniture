import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { pathToFileURL } from "node:url"

const root = resolve(import.meta.dirname, "..")

const configBesideTheProbes = `import config from ${JSON.stringify(pathToFileURL(join(root, "vite.config.ts")).href)}
const jsPlugins = config.lint.jsPlugins.map((plugin) =>
  typeof plugin === "string" && plugin.startsWith("./")
    ? ${JSON.stringify(`${root.replaceAll("\\", "/")}/`)} + plugin.slice(2)
    : plugin
)
export default { lint: { ...config.lint, jsPlugins } }
`

export function lintOutsideTheSource(paths: readonly string[], code: string) {
  const parent = join(root, "test-results")
  mkdirSync(parent, { recursive: true })
  const cwd = mkdtempSync(join(parent, "lint-"))
  try {
    writeFileSync(join(cwd, "vite.config.ts"), configBesideTheProbes)
    for (const path of paths) {
      mkdirSync(dirname(join(cwd, path)), { recursive: true })
      writeFileSync(join(cwd, path), code)
    }
    const { stdout } = spawnSync(
      process.execPath,
      [
        join(root, "node_modules/vite-plus/bin/vp"),
        "lint",
        "--format=unix",
        ...paths,
      ],
      { cwd, encoding: "utf8" }
    )
    return stdout.replaceAll("\\", "/")
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
}
