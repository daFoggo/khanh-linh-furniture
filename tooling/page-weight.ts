import { gzipSync } from "node:zlib"

const LOADED_FIRST = /^(?:stylesheet|modulepreload)$/

const attribute = (tag: string, name: string) =>
  new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1]

export function firstFiles(html: string) {
  const files = [...html.matchAll(/<(?:script|link)\s[^>]*>/g)].flatMap(
    ([tag]) => {
      if (tag.startsWith("<script")) return attribute(tag, "src") ?? []
      return LOADED_FIRST.test(attribute(tag, "rel") ?? "")
        ? (attribute(tag, "href") ?? [])
        : []
    }
  )
  return [...new Set(files)]
}

export async function pageWeight(url: string) {
  const page = await fetch(url)
  if (!page.ok) throw new Error(`${url} answers ${page.status}`)
  const files = firstFiles(await page.text())
  const sizes = await Promise.all(
    files.map(async (file) => {
      const response = await fetch(new URL(file, page.url))
      if (!response.ok) throw new Error(`${file} answers ${response.status}`)
      const body = Buffer.from(await response.arrayBuffer())
      return { file, size: gzipSync(body, { level: 9 }).length }
    })
  )
  const sum = (isWanted: (file: string) => boolean) =>
    sizes
      .filter(({ file }) => isWanted(file))
      .reduce((total, { size }) => total + size, 0)
  const isCss = (file: string) =>
    new URL(file, page.url).pathname.endsWith(".css")
  return { js: sum((file) => !isCss(file)), css: sum(isCss), files }
}
