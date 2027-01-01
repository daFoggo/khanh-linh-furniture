import { linkOptions } from "@tanstack/react-router"

export const everything = linkOptions({
  to: "/danh-muc",
  activeOptions: { exact: true, includeSearch: false },
})
export const kind = (slug: string) =>
  linkOptions({ to: "/danh-muc/$loai", params: { loai: slug } })
export const bestSellers = kind("ban-chay")
export const onSale = kind("dang-giam")
export const rooms = linkOptions({ to: "/theo-phong" })
export const room = (slug: string) =>
  linkOptions({ to: "/theo-phong/$phong", params: { phong: slug } })
export const product = (slug: string, colourId?: number | null) =>
  linkOptions({
    to: "/san-pham/$mon",
    params: { mon: slug },
    search: colourId ? { mau: colourId } : {},
  })
export const help = (part?: string) =>
  linkOptions({
    to: "/ho-tro",
    hash: part,
    activeOptions: { includeHash: part !== undefined },
  })
export const articles = linkOptions({
  to: "/bai-viet",
  activeOptions: { exact: true, includeSearch: false },
})
export const article = (slug: string) =>
  linkOptions({ to: "/bai-viet/$slug", params: { slug } })
export const search = linkOptions({ to: "/tim-kiem" })
export const saved = linkOptions({ to: "/da-luu" })
const digits = (number: string) => number.replaceAll(/\D/g, "")
export const phone = (number: string) => ({ to: `tel:${digits(number)}` })
export const readablePhone = (number: string) =>
  /^\d{10}$/.test(digits(number))
    ? digits(number).replace(/^(\d{4})(\d{3})/, "$1 $2 ")
    : number
export const mail = (address: string) => ({ to: `mailto:${address}` })
export const zalo = (number: string) => ({
  to: `https://zalo.me/${number}`,
  target: "_blank",
  rel: "noopener",
})
export const directions = (place: string) => ({
  to: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`,
  target: "_blank",
  rel: "noopener",
})
