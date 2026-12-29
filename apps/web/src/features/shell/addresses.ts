import { linkOptions } from "@tanstack/react-router"

// shortcut: these pages are reached through the catch-all route, name the route itself once parts D to F of stage 3 bring it
const page = (path: string, hash?: string) =>
  linkOptions({
    to: "/$",
    params: { _splat: path },
    hash,
    activeOptions: { includeHash: hash !== undefined },
  })

export const everything = linkOptions({
  to: "/danh-muc",
  activeOptions: { exact: true, includeSearch: false },
})
export const kind = (slug: string) => page(`danh-muc/${slug}`)
export const bestSellers = kind("ban-chay")
export const onSale = kind("dang-giam")
export const rooms = page("theo-phong")
export const help = (part?: string) => page("ho-tro", part)
export const search = page("tim-kiem")
export const saved = page("da-luu")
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
