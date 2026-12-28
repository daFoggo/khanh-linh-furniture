import type { PriceRange } from "./shop.ts"

const maxLength = 100
const units = new Map([
  ["trieu", 1_000_000],
  ["tr", 1_000_000],
  ["nghin", 1000],
  ["ngan", 1000],
  ["k", 1000],
])
const amount = String.raw`(\d+(?:[.,]\d+)?)\s*`
const unit = `(${[...units.keys()].join("|")})`
const between = new RegExp(
  String.raw`(?:\btu\s*)?\b${amount}${unit}?\s*(?:den|[-–])\s*${amount}${unit}(?![a-z])`
)
const limit = new RegExp(
  String.raw`\b(?:(duoi|khong qua|toi da)|tren|hon|toi thieu|tu)\s*${amount}${unit}(?![a-z])`
)
const sale = /\b(?:khuyen mai|(?:dang )?giam(?: gia)?|sale)\b/

const synonyms = [
  ["sô pha", "sofa"],
  ["sopha", "sofa"],
  ["sa lông", "sofa"],
  ["salon", "sofa"],
  ["kệ ti vi", "tủ thấp"],
  ["kệ tivi", "tủ thấp"],
  ["tủ ti vi", "tủ thấp"],
  ["tủ tivi", "tủ thấp"],
  ["giường ngủ", "giường"],
  ["đèn ngủ", "đèn bàn"],
  ["bàn nước", "bàn trà"],
  ["bàn sofa", "bàn trà"],
  ["tủ quần áo", "tủ"],
  ["gương soi", "gương"],
] as const

export const withoutAccents = (text: string) =>
  text.replaceAll(/[^\0-\u007F]/g, (letter) =>
    letter === "đ" ? "d" : letter.normalize("NFD").charAt(0)
  )

const money = (value = "", of = "") =>
  Math.round(Number(value.replace(",", ".")) * (units.get(of) ?? 1))

function findSynonym(words: string[]) {
  for (const [from, to] of synonyms) {
    const names = from.split(" ")
    const at = words.findIndex((_word, start) =>
      names.every((name, index) => {
        const word = words[start + index]
        return word === name || word === withoutAccents(name)
      })
    )
    if (at === -1) continue
    const typed = words.slice(at, at + names.length)
    const isPlain = typed.every((word) => word === withoutAccents(word))
    return words.toSpliced(
      at,
      names.length,
      ...(isPlain ? withoutAccents(to) : to).split(" ")
    )
  }
  return undefined
}

export type Search = {
  words: string[]
  synonym?: string[]
  price?: PriceRange
  onSale?: true
}

export function parseSearch(q: string): Search {
  let text = q
    .slice(0, maxLength)
    .toLowerCase()
    .normalize("NFC")
    .replaceAll(/\p{Mark}/gu, "")
    .replace(/\bkl[\s-]+(?=\d)/, "kl")
  const take = (pattern: RegExp) => {
    const found = pattern.exec(withoutAccents(text.replaceAll("tủ", "\0\0")))
    if (found)
      text = `${text.slice(0, found.index)} ${text.slice(found.index + found[0].length)}`
    return found
  }

  let from = 0
  let to = Infinity
  const range = take(between)
  if (range) {
    const [, low, lowUnit, high, highUnit] = range
    const ends = [money(low, lowUnit ?? highUnit), money(high, highUnit)]
    from = Math.min(...ends)
    to = Math.max(...ends)
  }
  for (let found = take(limit); found; found = take(limit)) {
    const [, isHighest, value, of] = found
    if (isHighest) to = money(value, of)
    else from = money(value, of)
  }
  const onSale = take(sale) !== null
  const words = text.match(/[\p{L}\p{Nd}]+/gu) ?? []
  const synonym = findSynonym(words)

  return {
    words,
    ...(synonym && { synonym }),
    ...((from > 0 || to < Infinity) && {
      price: { from, ...(to < Infinity && { to: to + 1 }) },
    }),
    ...(onSale && { onSale }),
  }
}
