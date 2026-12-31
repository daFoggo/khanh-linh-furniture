import { beforeEach, describe, expect, test } from "vite-plus/test"

import { countCart, maxCartQty, readCart, resetCartCacheForTest } from "../cart"
import {
  addToCart,
  clearCart,
  removeFromCart,
  setCartQuantity,
} from "../cart-write"

const storageMap = new Map<string, string>()

beforeEach(() => {
  storageMap.clear()
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => storageMap.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storageMap.set(key, value)
      },
      removeItem: (key: string) => {
        storageMap.delete(key)
      },
    },
  })
  resetCartCacheForTest()
})

describe("cart store", () => {
  test("deduplicates by (productId, colourId, sizeId) and handles null colour/size", () => {
    expect(addToCart({ productId: 1, colourId: null, sizeId: null })).toBe(
      "added"
    )
    expect(addToCart({ productId: 1, colourId: null, sizeId: null }, 2)).toBe(
      "updated"
    )
    expect(addToCart({ productId: 1, colourId: 2, sizeId: null })).toBe("added")
    expect(readCart()).toEqual([
      { productId: 1, colourId: 2, sizeId: null, quantity: 1 },
      { productId: 1, colourId: null, sizeId: null, quantity: 3 },
    ])
    expect(countCart(readCart())).toBe(4)
  })

  test("clamps quantity at 99 and rejects the 51st distinct item", () => {
    for (let id = 1; id <= 50; id += 1) {
      expect(addToCart({ productId: id, colourId: null, sizeId: null })).toBe(
        "added"
      )
    }
    expect(addToCart({ productId: 51, colourId: null, sizeId: null })).toBe(
      "full"
    )
    setCartQuantity({ productId: 1, colourId: null, sizeId: null }, 150)
    expect(readCart().find((item) => item.productId === 1)?.quantity).toBe(
      maxCartQty
    )
    expect(addToCart({ productId: 1, colourId: null, sizeId: null }, 5)).toBe(
      "max-qty"
    )
  })

  test("removeFromCart returns an undo callback restoring the exact slot", () => {
    addToCart({ productId: 1, colourId: null, sizeId: null })
    addToCart({ productId: 2, colourId: null, sizeId: null })
    addToCart({ productId: 3, colourId: null, sizeId: null })
    const undo = removeFromCart({ productId: 2, colourId: null, sizeId: null })
    expect(readCart().map((item) => item.productId)).toEqual([3, 1])
    undo()
    expect(readCart().map((item) => item.productId)).toEqual([3, 2, 1])
    clearCart()
    expect(readCart()).toEqual([])
  })

  test("recovers from corrupted JSON and falls back in memory when localStorage throws", () => {
    storageMap.set("gio-hang", "{not-json")
    resetCartCacheForTest()
    expect(readCart()).toEqual([])

    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get: () => {
        throw new Error("SecurityError")
      },
    })
    resetCartCacheForTest()
    expect(addToCart({ productId: 9, colourId: null, sizeId: null })).toBe(
      "added"
    )
    expect(readCart()).toEqual([
      { productId: 9, colourId: null, sizeId: null, quantity: 1 },
    ])
  })
})
