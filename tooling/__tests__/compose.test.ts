import { readFileSync } from "node:fs"

import { expect, test } from "vite-plus/test"

test("compose.yaml publishes ports on this machine only", () => {
  const compose = readFileSync("compose.yaml", "utf8")
  const lists = [...compose.matchAll(/^ {4}ports:\n((?: {6}.*\n)+)/gm)]
  const ports = lists.flatMap(([, list = ""]) => list.trim().split(/\n\s*/))
  expect(lists).toHaveLength(compose.match(/\bports\b/g)?.length ?? 0)
  expect(ports.length).toBeGreaterThan(0)
  for (const port of ports) expect(port).toMatch(/^- "127\.0\.0\.1:/)
})
