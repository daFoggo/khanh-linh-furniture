import { maxCartItems } from "@workspace/db/shop"
import { useSyncExternalStore } from "react"
import type { RefObject } from "react"

const key = "gio-hang"
export const maxCartQty = 99

export type CartKey = {
  productId: number
  colourId: number | null
  sizeId: number | null
}

export type CartItem = CartKey & {
  quantity: number
}

const isPositiveInt = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0

const isNullablePositiveInt = (value: unknown): value is number | null =>
  value === null || isPositiveInt(value)

const isCartItem = (item: unknown): item is CartItem =>
  typeof item === "object" &&
  item !== null &&
  "productId" in item &&
  isPositiveInt(item.productId) &&
  "colourId" in item &&
  isNullablePositiveInt(item.colourId) &&
  "sizeId" in item &&
  isNullablePositiveInt(item.sizeId) &&
  "quantity" in item &&
  isPositiveInt(item.quantity) &&
  item.quantity <= maxCartQty

export const sameCartKey = (a: CartKey, b: CartKey) =>
  a.productId === b.productId &&
  a.colourId === b.colourId &&
  a.sizeId === b.sizeId

const none: CartItem[] = []
const changes = new EventTarget()
const openListeners = new Set<
  (opener?: RefObject<HTMLButtonElement | null>) => void
>()
let unstored: string | undefined
let last: { text: string | null; items: CartItem[] } = {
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

function parse(text: string | null): CartItem[] {
  if (text === null) return none
  try {
    const stored: unknown = JSON.parse(text)
    if (!Array.isArray(stored)) return none
    const valid = stored.filter(isCartItem).slice(0, maxCartItems)
    const deduped: CartItem[] = []
    for (const item of valid) {
      const existing = deduped.find((other) => sameCartKey(other, item))
      if (existing)
        existing.quantity = Math.min(
          maxCartQty,
          existing.quantity + item.quantity
        )
      else deduped.push({ ...item })
    }
    return deduped
  } catch {
    return none
  }
}

export function readCart() {
  const text = readText()
  if (text !== last.text) last = { text, items: parse(text) }
  return last.items
}

export function writeCart(items: CartItem[]) {
  const text = JSON.stringify(items.slice(0, maxCartItems))
  if (text === readText()) return
  try {
    localStorage.setItem(key, text)
    unstored = undefined
  } catch {
    unstored = text
  }
  changes.dispatchEvent(new Event("change"))
}

export const countCart = (items: CartItem[]) =>
  items.reduce((sum, { quantity }) => sum + quantity, 0)

export function resetCartCacheForTest() {
  unstored = undefined
  last = { text: null, items: none }
}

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

export function useCart() {
  const items = useSyncExternalStore(subscribe, readCart, () => none)
  return {
    items,
    count: countCart(items),
  }
}

export function requestOpenCart(opener?: RefObject<HTMLButtonElement | null>) {
  for (const listener of openListeners) listener(opener)
}

export function subscribeOpenCart(
  onOpen: (opener?: RefObject<HTMLButtonElement | null>) => void
) {
  openListeners.add(onOpen)
  return () => {
    openListeners.delete(onOpen)
  }
}
