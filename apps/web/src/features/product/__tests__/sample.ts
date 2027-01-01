import type { ShopPhoto, ShopProduct } from "@workspace/db/shop"

export const photo = (
  id: string,
  colourId: number | null,
  role: ShopPhoto["role"],
  isCutOut: boolean
): ShopPhoto => ({
  id,
  colourId,
  role,
  alt: id,
  width: 1200,
  height: 900,
  transparent: isCutOut,
  focusX: 50,
  focusY: 50,
  box: isCutOut ? { x: 0, y: 0, width: 1000, height: 1000 } : null,
})
export const photos = [
  photo("black", 10, "main", true),
  photo("cream", 11, "main", false),
  photo("side", null, "extra", true),
  photo("room", null, "extra", false),
]
export const product: ShopProduct = {
  id: 12,
  slug: "sofa-may",
  name: "Sofa Mây",
  material: "Vải",
  category: { slug: "sofa", tint: "sky" },
  wide: false,
  hanging: false,
  tileScale: 100,
  photo: photos[0] ?? null,
  colours: [
    { id: 10, name: "Đen", hex: "#000000", photo: null },
    { id: 11, name: "Kem", hex: "#ffffff", photo: null },
  ],
  price: 4_000_000,
  openingColourId: 10,
  kindName: "Sofa",
  sharePath: null,
  isFrom: true,
  isSoldOut: false,
  code: "KL-0012",
  description: "",
  specs: [],
  customSize: false,
  sizes: [
    { id: 1, name: "1m6", width: 160, depth: 80, height: 75 },
    { id: 2, name: "1m8", width: 180, depth: 80, height: 75 },
  ],
  photos,
  variants: [
    { id: 1, colourId: 10, sizeId: 1, price: 5_000_000, stock: "sold-out" },
    {
      id: 2,
      colourId: 10,
      sizeId: 2,
      price: 6_000_000,
      stock: "made-to-order",
    },
    { id: 3, colourId: 11, sizeId: 1, price: 4_000_000, stock: "in-stock" },
  ],
  related: [],
  kindTotal: 1,
}
