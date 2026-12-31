import { maxCartItems } from "@workspace/db/shop"

import {
  maxCartQty,
  readCart,
  sameCartKey,
  writeCart,
  type CartKey,
} from "./cart"

export type AddCartResult = "added" | "updated" | "max-qty" | "full"

export function addToCart(item: CartKey, quantity = 1): AddCartResult {
  const amount = Math.max(1, Math.min(maxCartQty, Math.floor(quantity)))
  const current = readCart()
  const index = current.findIndex((other) => sameCartKey(other, item))
  if (index >= 0) {
    const existing = current[index]
    if (!existing) return "added"
    if (existing.quantity >= maxCartQty) return "max-qty"
    const nextQty = Math.min(maxCartQty, existing.quantity + amount)
    const next = current.with(index, { ...existing, quantity: nextQty })
    writeCart(next)
    return "updated"
  }
  if (current.length >= maxCartItems) return "full"
  writeCart([
    {
      productId: item.productId,
      colourId: item.colourId,
      sizeId: item.sizeId,
      quantity: amount,
    },
    ...current,
  ])
  return "added"
}

export function setCartQuantity(line: CartKey, quantity: number) {
  const current = readCart()
  const index = current.findIndex((other) => sameCartKey(other, line))
  if (index < 0) return
  if (quantity < 1) {
    writeCart(current.filter((_, idx) => idx !== index))
    return
  }
  const existing = current[index]
  if (!existing) return
  const clamped = Math.min(maxCartQty, Math.floor(quantity))
  writeCart(current.with(index, { ...existing, quantity: clamped }))
}

export function removeFromCart(line: CartKey) {
  const current = readCart()
  const place = current.findIndex((other) => sameCartKey(other, line))
  const removed = current[place]
  if (place < 0 || !removed) return () => {}
  writeCart(current.filter((_, idx) => idx !== place))
  return () => {
    const latest = readCart()
    if (latest.some((other) => sameCartKey(other, removed))) return
    if (latest.length >= maxCartItems) return
    writeCart(latest.toSpliced(Math.min(place, latest.length), 0, removed))
  }
}

export function clearCart() {
  writeCart([])
}
