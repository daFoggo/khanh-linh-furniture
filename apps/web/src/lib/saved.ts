import { maxCardIds } from "@workspace/db/shop"
import { useSyncExternalStore } from "react"

const key = "da-luu"
export type SavedItem = {
  id: number
  colourId: number | null
  isHidden?: true
}

const isSavedItem = (item: unknown): item is SavedItem =>
  typeof item === "object" &&
  item !== null &&
  "id" in item &&
  Number.isSafeInteger(item.id) &&
  "colourId" in item &&
  (item.colourId === null || Number.isSafeInteger(item.colourId))

const none: SavedItem[] = []
const changes = new EventTarget()
let unstored: string | undefined
let last: { text: string | null; items: SavedItem[] } = {
  text: null,
  items: none,
}

function readText() {
  if (unstored !== undefined) return unstored
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function parse(text: string | null) {
  if (text === null) return none
  try {
    const stored: unknown = JSON.parse(text)
    return Array.isArray(stored) && stored.every(isSavedItem) ? stored : none
  } catch {
    return none
  }
}

export function readSaved() {
  const text = readText()
  if (text !== last.text) last = { text, items: parse(text) }
  return last.items
}

// shortcut: the oldest beyond 200 fall off, because one question to the server holds 200; ask in parts when a visitor saves more
function write(items: SavedItem[]) {
  const text = JSON.stringify(items.slice(0, maxCardIds))
  if (text === readText()) return
  try {
    localStorage.setItem(key, text)
    unstored = undefined
  } catch {
    unstored = text
  }
  changes.dispatchEvent(new Event("change"))
}

const without = (id: number) => readSaved().filter((item) => item.id !== id)

export function toggleSaved(item: { id: number; colourId: number | null }) {
  const others = without(item.id)
  write(others.length < readSaved().length ? others : [item, ...others])
}

export function removeSaved(id: number) {
  const place = readSaved().findIndex((item) => item.id === id)
  const item = readSaved()[place]
  write(without(id))
  return () => {
    if (item) write(without(id).toSpliced(place, 0, item))
  }
}

export function markShown(asked: number[], shown: number[]) {
  write(
    readSaved().map(({ id, colourId, isHidden }) =>
      (asked.includes(id) ? !shown.includes(id) : isHidden)
        ? { id, colourId, isHidden: true }
        : { id, colourId }
    )
  )
}

export const countSaved = (items: SavedItem[]) =>
  items.filter(({ isHidden }) => !isHidden).length

function subscribe(onChange: () => void) {
  const stop = new AbortController()
  changes.addEventListener("change", onChange, stop)
  window.addEventListener(
    "storage",
    (event) => {
      if (event.key === null || event.key === key) onChange()
    },
    stop
  )
  return () => stop.abort()
}

export function useSaved() {
  const items = useSyncExternalStore(subscribe, readSaved, () => none)
  return {
    items,
    count: countSaved(items),
    isSaved: (id: number) => items.some((item) => item.id === id),
  }
}
