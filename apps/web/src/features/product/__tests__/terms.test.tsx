import {
  RouterContextProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from "@tanstack/react-router"
import type { Settings } from "@workspace/db/settings"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, test } from "vite-plus/test"

import { Details } from "../components/terms"
import { ShopPromises } from "@/components/shop-promises"

const basePolicy: Settings["policy"] = {
  depositPercent: 30,
  freeShippingFrom: 5_000_000,
  shippingFee: 300_000,
  cityDays: [2, 4],
  farDays: [5, 8],
  cutoffHour: 16,
  holidays: [],
  frameWarrantyMonths: 0,
  otherWarrantyMonths: 12,
  returnDays: 7,
  opensAt: "09:00",
  closesAt: "20:30",
}

const sampleProduct = {
  id: 1,
  slug: "ban-test",
  code: "KL-0001",
  name: "Bàn Thử",
  material: "Gỗ",
  description: "",
  specs: [],
  customSize: false,
  wide: false,
  hanging: false,
  tileScale: 80,
  category: { slug: "ban", tint: "sky" },
  colours: [],
  sizes: [{ id: 1, name: "Tiêu chuẩn", width: 100, depth: 60, height: 75 }],
  photos: [],
  variants: [
    {
      id: 1,
      colourId: null,
      sizeId: 1,
      price: 2_000_000,
      stock: "in-stock" as const,
    },
  ],
  price: 2_000_000,
  openingColourId: null,
  kindName: "Loại",
  sharePath: null,
  isFrom: false,
  isSoldOut: false,
  photo: null,
  related: [],
  kindTotal: 1,
}

const terms = (frame: number, other: number) => ({
  ...basePolicy,
  zalo: "0900000000",
  arrival: {
    from: new Date("2027-01-04T00:00:00Z"),
    to: new Date("2027-01-06T00:00:00Z"),
  },
  frameWarrantyMonths: frame,
  otherWarrantyMonths: other,
})

test("Details omits zero warranty parts and drops the row when both are zero", () => {
  const onlyOther = renderToStaticMarkup(
    <Details product={sampleProduct} terms={terms(0, 12)} />
  )
  expect(onlyOther).not.toContain("0 tháng")
  expect(onlyOther).toContain("12 tháng")

  const onlyFrame = renderToStaticMarkup(
    <Details product={sampleProduct} terms={terms(24, 0)} />
  )
  expect(onlyFrame).not.toContain("0 tháng")
  expect(onlyFrame).toContain("24 tháng")

  const none = renderToStaticMarkup(
    <Details product={sampleProduct} terms={terms(0, 0)} />
  )
  expect(none).not.toContain("Bảo hành")
})

test("ShopPromises shows warranty when only non-frame warranty is positive", () => {
  const router = createRouter({
    routeTree: createRootRoute(),
    history: createMemoryHistory(),
  })
  const html = renderToStaticMarkup(
    <RouterContextProvider router={router}>
      <ShopPromises policy={basePolicy} zalo="0900000000" showrooms={[]} />
    </RouterContextProvider>
  )
  expect(html).toContain("12 tháng")
  expect(html).not.toContain("0 tháng")
})
