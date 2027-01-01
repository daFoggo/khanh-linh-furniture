import { globSync, readFileSync } from "node:fs"
import { dirname, join } from "node:path"

import { expect, test } from "vite-plus/test"

const shared = "packages/core/messages"
const ownWords = ["error_bad_url_text", "error_home"]
const settings = globSync("apps/*/project.inlang/settings.json")
const folders = settings.map((file) => join(dirname(file), "../messages"))

function readObject(file: string) {
  const parsed: unknown = JSON.parse(readFileSync(file, "utf8"))
  if (typeof parsed !== "object" || !parsed) throw new Error("not an object")
  return new Map<string, unknown>(Object.entries(parsed))
}

function readTexts(folder: string) {
  const texts = readObject(join(folder, "vi.json"))
  texts.delete("$schema")
  return texts
}

test("both apps have texts to check", () => {
  expect(settings).toHaveLength(2)
})

test.each(settings)(
  "%s is Vietnamese, from the shared texts and its own",
  (file) => {
    const project = readObject(file)
    expect(project.get("baseLocale")).toBe("vi")
    expect(project.get("locales")).toEqual(["vi"])
    expect(project.get("plugin.inlang.messageFormat")).toEqual({
      pathPattern: [
        `../../${shared}/{locale}.json`,
        "./messages/{locale}.json",
      ],
    })
  }
)

test.each([shared, ...folders])(
  "%s holds Vietnamese only, none empty",
  (folder) => {
    expect(globSync("*", { cwd: folder })).toEqual(["vi.json"])
    const texts = [...readTexts(folder).values()]
    expect(texts.length).toBeGreaterThan(5)
    expect(texts.filter((text) => text === "")).toEqual([])
  }
)

test("no text stands in two places", () => {
  const apps = folders.map(readTexts)
  const inShared = [...readTexts(shared).keys()]
  expect(inShared.length).toBeGreaterThan(20)
  for (const app of apps) {
    expect(inShared.filter((key) => app.has(key))).toEqual([])
  }
  const keys = apps.flatMap((app) => [...app.keys()])
  const repeated = keys.filter((key, index) => keys.indexOf(key) !== index)
  expect([...new Set(repeated)].toSorted()).toEqual(ownWords)
  for (const key of ownWords) {
    const texts = apps.map((app) => app.get(key))
    expect(new Set(texts).size).toBe(texts.length)
  }
})

test("every text is used", () => {
  const code = globSync("{apps,packages}/*/{src,e2e}/**/*.{ts,tsx}")
    .map((file) => readFileSync(file, "utf8"))
    .join("\n")
  const used = new Set(code.match(/(?<=\bm\.)\w+/g))
  const keys = [shared, ...folders].flatMap((folder) =>
    Array.from(readTexts(folder).keys())
  )
  expect(keys.filter((key) => !used.has(key))).toEqual([])
})

const oldTone = /(?<!\p{L})(?!q)\p{L}*(?:o[áàảãạéèẻẽẹ]|u[ýỳỷỹỵ])(?!\p{L})/iu

test("the texts put the tone mark in one place: khóa, not khoá", () => {
  const texts = [shared, ...folders].flatMap((folder) =>
    Array.from(readTexts(folder).values())
  )
  expect("đã khoá, đã xoá, thuý".match(oldTone)?.[0]).toBe("khoá")
  expect("khóa, xóa, quý, ngoài, hoặc").not.toMatch(oldTone)
  expect(texts.length).toBeGreaterThan(100)
  expect(texts.filter((text) => oldTone.test(String(text)))).toEqual([])
})
