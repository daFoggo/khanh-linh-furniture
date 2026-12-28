import { readdirSync, readFileSync } from "node:fs"
import { expect, test } from "vite-plus/test"

const gallery = new URL("../../gallery/", import.meta.url)
const read = (name: string) => readFileSync(new URL(name, gallery), "utf8")

test("the README names the source of every photo", () => {
  const photos = readdirSync(new URL("img/", gallery)).filter(
    (name) => name !== "README.md"
  )
  expect(photos.length).toBeGreaterThan(0)
  const rows = read("img/README.md").split("\n")
  const unnamed = photos.filter(
    (photo) =>
      !rows.some(
        (row) =>
          row.startsWith(`| \`${photo}\``) && /`\w\w\/\w{8}\.jpg`/.test(row)
      )
  )
  expect(unnamed).toEqual([])
})

test("no test resizes an open page: openAt sets the size first", () => {
  const specs = readdirSync(gallery).filter((name) => name.endsWith(".spec.ts"))
  expect(specs.length).toBeGreaterThan(0)
  expect(
    specs.filter((name) => read(name).includes("setViewportSize"))
  ).toEqual([])
})
