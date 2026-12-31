import type { ShopCartProduct } from "@workspace/db/shop"
import { describe, expect, test } from "vite-plus/test"

import { formatCartZaloText, resolveCartVariant } from "../format"

const sampleProduct: ShopCartProduct = {
  id: 7,
  code: "KL-0007",
  slug: "sofa-vang",
  name: "Sofa Vàng",
  material: "Vải",
  category: { slug: "sofa", tint: "sky" },
  hanging: false,
  tileScale: 80,
  colours: [
    { id: 1, name: "Vàng", hex: "#e5c158" },
    { id: 2, name: "Đen", hex: "#111111" },
  ],
  sizes: [
    { id: 10, name: "1m6", width: 160, depth: 80, height: 75 },
    { id: 11, name: "2m0", width: 200, depth: 80, height: 75 },
  ],
  variants: [
    {
      id: 100,
      colourId: 1,
      sizeId: 10,
      price: 5_000_000,
      stock: "sold-out",
    },
    {
      id: 101,
      colourId: 1,
      sizeId: 11,
      price: 6_000_000,
      stock: "in-stock",
    },
    {
      id: 102,
      colourId: 2,
      sizeId: 10,
      price: 5_500_000,
      stock: "in-stock",
    },
  ],
  photos: [
    {
      id: "a".repeat(32),
      width: 1200,
      height: 800,
      transparent: true,
      colourId: 1,
      role: "main",
      alt: "Vàng",
      focusX: 50,
      focusY: 50,
      box: { x: 0, y: 0, width: 1000, height: 1000 },
    },
  ],
}

describe("cart formatting", () => {
  test("resolveCartVariant prefers in-stock variant when sizeId is null", () => {
    const resolved = resolveCartVariant(sampleProduct, {
      productId: 7,
      colourId: 1,
      sizeId: null,
      quantity: 2,
    })
    expect(resolved?.variant.id).toBe(101)
    expect(resolved?.size.name).toBe("2m0")
    expect(resolved?.colour?.name).toBe("Vàng")
  })

  test("formatCartZaloText omits sold-out items and summarizes live totals", () => {
    const inStockLine = resolveCartVariant(sampleProduct, {
      productId: 7,
      colourId: 1,
      sizeId: 11,
      quantity: 2,
    })
    const soldOutLine = resolveCartVariant(sampleProduct, {
      productId: 7,
      colourId: 1,
      sizeId: 10,
      quantity: 1,
    })
    if (!inStockLine || !soldOutLine) throw new Error("missing line")
    const text = formatCartZaloText(
      [inStockLine, soldOutLine],
      "http://localhost:3000",
      (count, amount) => `Tổng cộng ${count} món: ${amount}`
    )
    expect(text).toContain("Sofa Vàng (x2)")
    expect(text).toContain("Mã: KL-0007")
    expect(text).toContain("Màu: Vàng")
    expect(text).toContain("Cỡ: 2m0")
    expect(text).toContain("12.000.000\u00A0₫")
    expect(text).toContain("Tổng cộng 2 món: 12.000.000\u00A0₫")
    expect(text).not.toContain("Cỡ: 1m6")
  })
})
