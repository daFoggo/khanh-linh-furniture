import {
  globSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { basename, dirname, join } from "node:path"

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

function readTexts(folder: string, locale: string) {
  const texts = readObject(join(folder, `${locale}.json`))
  texts.delete("$schema")
  return texts
}

function baseLocaleOf(file: string) {
  const value = readObject(file).get("baseLocale")
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`${file} has no baseLocale`)
  }
  return value
}

const baseLocales = [...new Set(settings.map(baseLocaleOf))]

function localeCheck(folder: string, locale: string, baseLocale: string) {
  const texts = readTexts(folder, locale)
  return {
    keys: [...texts.keys()].toSorted(),
    baseKeys: [...readTexts(folder, baseLocale).keys()].toSorted(),
    empty: [...texts.values()].filter((value) => value === ""),
  }
}

test("every app uses the same baseLocale", () => {
  expect(baseLocales).toHaveLength(1)
})

test.each(settings)("%s reads the shared texts and its own", (file) => {
  const project = readObject(file)
  expect(project.get("plugin.inlang.messageFormat")).toEqual({
    pathPattern: [`../../${shared}/{locale}.json`, "./messages/{locale}.json"],
  })
  const locales = [project.get("locales")].flat()
  for (const folder of [shared, join(dirname(file), "../messages")]) {
    const files = globSync("*.json", { cwd: folder })
    expect(files.map((name) => basename(name, ".json")).toSorted()).toEqual(
      locales.map(String).toSorted()
    )
  }
})

const files = [shared, ...folders].flatMap((folder) =>
  globSync("*.json", { cwd: folder }).map((name) => [
    folder,
    basename(name, ".json"),
  ])
)

test.each(files)("%s has every text in %s", (folder = "", locale = "") => {
  const [baseLocale = ""] = baseLocales
  const result = localeCheck(folder, locale, baseLocale)
  expect(result.keys).toEqual(result.baseKeys)
  expect(result.empty).toEqual([])
})

test("comparing locales relies on baseLocale, not a hard-coded English file", () => {
  const folder = mkdtempSync(join(tmpdir(), "messages-vi-"))
  try {
    writeFileSync(join(folder, "vi.json"), JSON.stringify({ hello: "Chào" }))
    const result = localeCheck(folder, "vi", "vi")
    expect(result.keys).toEqual(result.baseKeys)
    expect(result.empty).toEqual([])
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})

const locales = globSync("*.json", { cwd: shared }).map((name) =>
  basename(name, ".json")
)

test.each(locales)("no text stands in two places in %s", (locale) => {
  const apps = folders.map((folder) => readTexts(folder, locale))
  const inShared = [...readTexts(shared, locale).keys()]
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

const oldTone = /(?<!\p{L})(?!q)\p{L}*(?:o[áàảãạéèẻẽẹ]|u[ýỳỷỹỵ])(?!\p{L})/iu

test("the texts put the tone mark in one place: khóa, not khoá", () => {
  const texts = files
    .filter(([, locale]) => locale === "vi")
    .flatMap(([folder = ""]) => Array.from(readTexts(folder, "vi").values()))
  expect("đã khoá, đã xoá, thuý".match(oldTone)?.[0]).toBe("khoá")
  expect("khóa, xóa, quý, ngoài, hoặc").not.toMatch(oldTone)
  expect(texts.length).toBeGreaterThan(100)
  expect(texts.filter((text) => oldTone.test(String(text)))).toEqual([])
})
