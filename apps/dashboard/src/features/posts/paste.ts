import { isSafeHref } from "@workspace/db/href"

export type Dropped = "links" | "photos" | "tables"

const ownBlocks = "p, ul, ol, h1, h2, h3, h4, h5, h6, table"

function rename(element: Element, tag: string) {
  const renamed = element.ownerDocument.createElement(tag)
  renamed.append(...element.childNodes)
  element.replaceWith(renamed)
}

function buildWordLists(root: Document) {
  let open: { list: Element; level: number }[] = []
  let outer: Element | undefined
  for (const text of root.querySelectorAll("p")) {
    const style = text.getAttribute("style") ?? ""
    const level = Number(/mso-list:[^;]*\blevel(\d)/i.exec(style)?.[1] ?? 0)
    if (level === 0) continue
    const marker = text.querySelector("[style*='mso-list:ignore' i]")
    const tag = /^\s*\w+[.)]/.test(marker?.textContent ?? "") ? "ol" : "ul"
    marker?.remove()
    if (text.previousElementSibling !== outer) open = []
    open = open.filter(
      (item) =>
        item.level < level ||
        (item.level === level && item.list.localName === tag)
    )
    let current = open.at(-1)
    if (current?.level !== level) {
      const list = root.createElement(tag)
      if (current) current.list.lastElementChild?.append(list)
      else {
        text.before(list)
        outer = list
      }
      current = { list, level }
      open.push(current)
    }
    const item = root.createElement("li")
    item.append(text)
    current.list.append(item)
  }
}

export function cleanPastedHtml(html: string): {
  html: string
  dropped: Dropped[]
} {
  const root = new DOMParser().parseFromString(html, "text/html")
  const dropped: Dropped[] = []
  const hasBadLink = [...root.querySelectorAll("a[href]")].some(
    (link) => !isSafeHref(link.getAttribute("href") ?? "")
  )
  if (hasBadLink) dropped.push("links")
  if (root.querySelector("img, svg, video, picture")) dropped.push("photos")
  if (root.querySelector("table")) dropped.push("tables")

  for (const title of root.querySelectorAll("h1")) rename(title, "h2")
  for (const title of root.querySelectorAll("h4, h5, h6")) rename(title, "h3")
  for (const cell of root.querySelectorAll("caption, td, th")) {
    if (cell.querySelector(ownBlocks)) continue
    const text = root.createElement("p")
    text.append(...cell.childNodes)
    cell.append(text)
  }
  buildWordLists(root)
  for (const table of [...root.querySelectorAll("table")].toReversed()) {
    table.replaceWith(
      ...[...table.querySelectorAll("caption, td, th")].flatMap((cell) =>
        Array.from(cell.childNodes)
      )
    )
  }
  return { html: root.body.innerHTML, dropped }
}
