import type { PriceRange } from "./shop.ts"

const maxLength = 100
const million = 1_000_000
const units = new Map([
  ["trieu", million],
  ["tr", million],
  ["nghin", 1000],
  ["ngan", 1000],
  ["k", 1000],
])
const leastMoney = 1000
const mostMoney = 2 ** 31 - 1

const number = String.raw`(?:\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)`
const dong = String.raw`(?:\s*(?:dong|vnd|d|₫))?`
const wordStart = String.raw`(?<![\w.,])`
const wordEnd = String.raw`(?![a-z\d]|[.,]\d)`
const afterMillion = String.raw`(?:\d{1,3}k?|\s*ruoi|\s*\d{3}\s*(?:nghin|ngan|k)|\s\d(?=\s*(?:$|tro\s|den\s|toi\s|[-–—])))`
const amount = `(?:${[
  String.raw`${number}\s*(?:trieu|tr)${afterMillion}?${dong}`,
  String.raw`${number}\s*(?:nghin|ngan|k)${dong}`,
  String.raw`${number}\s*(?:dong|vnd|₫)`,
  String.raw`(?:\d{2,3}[.,]\d{3}|\d{1,3}(?:[.,]\d{3}){2,}|\d{5,})${dong}`,
].join("|")})${wordEnd}`
const amountOrNumber = `(?:${amount}|${number}${wordEnd})`

const lead = String.raw`(?:\b(?:(?:trong|co|muc|tam|khoang)\s+)*gia(?:\s+tien)?\s*:?\s*)?(?:\b(?:trong\s+)?(?:tam|khoang)\s+)?`
const until = String.raw`\s*(?:den|toi|[-–—])\s*(?:(?:duoi|khong qua)\s*)?`
const between = new RegExp(
  String.raw`${lead}(?:\b(?:tu|tren|hon)\s*)?${wordStart}(?:(${amountOrNumber})${until}(${amount})|(${amount})${until}(${amountOrNumber}))`
)
const most = "duoi|khong qua|toi da|it hon|nho hon|thap hon|re hon"
const least =
  "khong duoi|tren|nhieu hon|cao hon|lon hon|hon|toi thieu|it nhat|tu"
const limit = new RegExp(
  String.raw`${lead}(?:\b(?:(${most})|${least})\s*(${amount})(?:\s*tro (xuong|len)\b)?|${wordStart}(${amount})\s*tro (xuong|len)\b)`
)
const notAboutMoney = /(?<!\p{L})(?:tủ|giả|tấm|cổ)(?!\p{L})/gu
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

function read(text = "") {
  const [, digits = "", unit = "", rest = ""] =
    new RegExp(String.raw`^(${number})\s*([a-z]*)\s*(ruoi|\d*)`).exec(text) ??
    []
  const value = Number(
    /^\d{1,3}(?:[.,]\d{3})+$/.test(digits)
      ? digits.replaceAll(/[.,]/g, "")
      : digits.replace(",", ".")
  )
  const size = units.get(unit)
  const part = rest === "ruoi" ? 0.5 : Number(`0.${rest || 0}`)
  return { value: Math.round((value + part) * (size ?? 1)), size }
}

function readRange(low: string, high: string) {
  const from = read(low)
  const to = read(high)
  const same = (end: typeof from, size = 1) =>
    end.size || end.value >= 10_000 ? end.value : end.value * size
  const isThousands =
    !from.size &&
    to.size === million &&
    from.value >= 100 &&
    from.value * million > to.value
  return {
    from: same(from, isThousands ? 1000 : to.size),
    to: same(to, from.size),
  }
}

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
    const found = pattern.exec(
      withoutAccents(
        text.replaceAll(notAboutMoney, (word) => "\0".repeat(word.length))
      )
    )
    if (found)
      text = `${text.slice(0, found.index)} ${text.slice(found.index + found[0].length)}`
    return found
  }

  const lows: number[] = []
  const highs: number[] = []
  const range = take(between)
  if (range) {
    const ends = readRange(
      range[1] ?? range[3] ?? "",
      range[2] ?? range[4] ?? ""
    )
    lows.push(ends.from)
    highs.push(ends.to)
  }
  for (let found = take(limit); found; found = take(limit)) {
    const [, isMost, value, direction, other, otherDirection] = found
    const way = direction ?? otherDirection ?? (isMost ? "xuong" : "len")
    ;(way === "xuong" ? highs : lows).push(read(value ?? other).value)
  }
  const from = Math.max(0, ...lows)
  const to = Math.min(Infinity, ...highs)
  const isPrice =
    lows.length + highs.length > 0 &&
    from <= to &&
    [...lows, ...highs].every((end) => end >= leastMoney && end <= mostMoney)
  const onSale = take(sale) !== null
  const words = text.match(/[\p{L}\p{Nd}]+/gu) ?? []
  const synonym = findSynonym(words)

  return {
    words,
    ...(synonym && { synonym }),
    ...(isPrice && {
      price: { from, ...(to < Infinity && { to: to + 1 }) },
    }),
    ...(onSale && { onSale }),
  }
}
