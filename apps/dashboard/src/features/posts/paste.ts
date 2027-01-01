import { isSafeHref } from "@workspace/db/href"
import { maxPostTableColumns, maxPostTableRows } from "@workspace/db/post"

import { spreadCells } from "./table-grid"

export type Dropped = "links" | "photos" | "tables" | "cells"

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

const findAll = (root: ParentNode, selector: string) => [
  ...root.querySelectorAll(selector),
]

function flattenTable(table: Element) {
  table.replaceWith(
    ...findAll(table, "caption, td, th").flatMap((cell) =>
      Array.from(cell.childNodes)
    )
  )
}

function removeFrame(table: HTMLTableElement) {
  const cells = Array.from(table.rows).flatMap((row) => Array.from(row.cells))
  if (cells.length > 1) return
  table.replaceWith(
    ...[table.caption, ...cells].flatMap((part) =>
      Array.from(part?.childNodes ?? [])
    )
  )
}

function evenOutTable(table: HTMLTableElement) {
  const grid = spreadCells(
    Array.from(table.rows, (row) => Array.from(row.cells)),
    maxPostTableColumns
  )
  const columns = grid[0]?.length ?? 0
  if (grid.length > maxPostTableRows || columns > maxPostTableColumns) {
    flattenTable(table)
    return false
  }
  table.before(...Array.from(table.caption?.childNodes ?? []))
  table.replaceChildren()
  for (const cells of grid) {
    const row = table.insertRow()
    for (const cell of cells) {
      if (cell) {
        cell.removeAttribute("colspan")
        cell.removeAttribute("rowspan")
        row.append(cell)
      } else row.insertCell()
    }
  }
  return true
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

  for (const title of root.querySelectorAll("h1")) rename(title, "h2")
  for (const title of root.querySelectorAll("h4, h5, h6")) rename(title, "h3")
  for (const box of findAll(root, ":is(caption, td, th) div"))
    if (!box.querySelector(`div, ${ownBlocks}`)) rename(box, "p")
  for (const cell of root.querySelectorAll("caption, td, th")) {
    if (cell.querySelector(ownBlocks)) continue
    const text = root.createElement("p")
    text.append(...cell.childNodes)
    cell.append(text)
  }
  for (const table of root.querySelectorAll("table")) removeFrame(table)
  for (const title of findAll(root, ":is(td, th) :is(h2, h3)"))
    rename(title, "p")
  for (const item of findAll(root, ":is(td, th) li")) {
    if (item.querySelector(ownBlocks)) continue
    const text = root.createElement("p")
    text.append(...item.childNodes)
    item.append(text)
  }
  buildWordLists(root)
  for (const list of findAll(root, ":is(td, th) :is(ul, ol, li)"))
    list.replaceWith(...list.childNodes)
  const inner = findAll(root, "table table")
  for (const table of inner.toReversed()) flattenTable(table)
  const fits = Array.from(root.querySelectorAll("table"), evenOutTable)
  if (inner.length > 0 || fits.includes(false)) dropped.push("tables")
  return { html: root.body.innerHTML, dropped }
}
