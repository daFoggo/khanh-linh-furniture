import type { PriceRange } from "./shop.ts"

const maxLength = 100
const million = 1_000_000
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

const units = new Map([
  ["trieu", million],
  ["tr", million],
  ["nghin", 1000],
  ["ngàn", 1000],
  ["ngan", 1000],
  ["k", 1000],
  ["đồng", 1],
  ["dong", 1],
  ["đ", 1],
  ["d", 1],
  ["vnd", 1],
  ["vnđ", 1],
  ["₫", 1],
])
const leastMoney = 1000
const mostMoney = 2 ** 31 - 1
const chunk = /\d+(?:[.,]\d+)*[\p{L}\p{Nd}]*|[\p{L}\p{Nd}]+|[-–—₫]/gu
const letters = /[\p{L}\p{Nd}]+/gu

const phrases = (...texts: string[]) =>
  texts.map((text) =>
    text.split(" ").map((name) => [name, withoutAccents(name)])
  )
const aboutPrice = phrases("giá")
const about = phrases("tầm", "khoảng")
const connecting = [
  ...aboutPrice,
  ...about,
  ...phrases("tiền", "có", "mức", "trong"),
]
const joins = phrases("đến", "tới", "-", "–", "—")
const joinWords = new Set(joins.flat(2))
const not = phrases("không")
const more = phrases(
  "vượt quá",
  "nhiều hơn",
  "cao hơn",
  "lớn hơn",
  "trên",
  "hơn",
  "quá"
)
const less = phrases("ít hơn", "nhỏ hơn", "thấp hơn", "rẻ hơn", "dưới")
const least = phrases("từ", "ít nhất", "tối thiểu")
const most = phrases("tối đa", "nhiều nhất")
const upward = phrases("trở lên")
const downward = phrases("trở xuống")
const moreOrLeast = [...more, ...least]
const lessOrMost = [...less, ...most]
const glued =
  /(?<!\p{L})(?:từ|tu|dưới|duoi|trên|tren|hơn|hon|quá|qua|đa|da|đến|den|tới|toi)(?=\d)/gu

function unitOf(name = "") {
  const plain = withoutAccents(name)
  return units.get(/^(?:trieu|nghin)$/.test(plain) ? plain : name)
}

type Token = { text: string; value?: number; unit?: number }

function toNumber(digits: string) {
  if (/^[1-9]\d{0,2}(?:[.,]\d{3})+$/.test(digits))
    return Number(digits.replaceAll(/[.,]/g, ""))
  return Number(digits.replace(",", "."))
}

function partOfMillion(chunks: string[], at: number) {
  const [first = "", ...others] = chunks.slice(at)
  if (withoutAccents(first) === "ruoi") return { part: 0.5, length: 1 }
  const isLast = others.length === 0
  const [next = ""] = others
  const isLowEnd = joinWords.has(next) && readNumber(others, 1).unit === million
  const isLimit = next === "trở" || next === "tro"
  if (/^\d$/.test(first) && (isLast || isLowEnd || isLimit))
    return { part: Number(first) / 10, length: 1 }
  const { value = 0, unit, length } = readNumber(chunks, at)
  return unit === 1000 && value < million
    ? { part: value / million, length }
    : { part: 0, length: 0 }
}

function readNumber(chunks: string[], at: number): Token & { length: number } {
  const [text = "", next = ""] = chunks.slice(at, at + 2)
  const plain = { text, length: 1 }
  const [, digits, attached = "", decimals = ""] =
    /^(\d+(?:[.,]\d+)*)(\p{L}*)(?:(\d{1,3})k?)?$/u.exec(text) ?? []
  if (digits === undefined) return plain
  const number = toNumber(digits)
  const unit = unitOf(attached || next)
  if (Number.isNaN(number) || (attached && !unit)) return plain
  if (decimals && unit !== million) return plain
  if (!unit)
    return number >= 10_000
      ? { ...plain, value: number, unit: 1 }
      : { ...plain, value: number }

  let length = attached ? 1 : 2
  let value = number * unit
  if (decimals) value += Number(`0.${decimals}`) * unit
  else if (unit === million) {
    const extra = partOfMillion(chunks, at + length)
    value += extra.part * unit
    length += extra.length
  }
  if (unit > 1 && unitOf(chunks[at + length]) === 1) length += 1
  return { text: chunks.slice(at, at + length).join(" "), value, unit, length }
}

function toTokens(text: string) {
  const chunks: string[] = text.match(chunk) ?? []
  const tokens: Token[] = []
  for (let at = 0; at < chunks.length;) {
    const { length, ...token } = readNumber(chunks, at)
    tokens.push(token)
    at += length
  }
  return tokens
}

function lengthOf(tokens: Token[], at: number, choices: string[][][]) {
  const found = choices.find((phrase) =>
    phrase.every((spelled, index) =>
      spelled.includes(tokens[at + index]?.text ?? "")
    )
  )
  return found?.length ?? 0
}

function connectingLength(tokens: Token[], start: number) {
  let at = start
  while (lengthOf(tokens, at, connecting)) at += 1
  const isAboutPrice =
    lengthOf(tokens, at - 1, about) ||
    tokens
      .slice(start, at)
      .some((_token, index) => lengthOf(tokens, start + index, aboutPrice))
  return at > start && isAboutPrice ? at - start : 0
}

function readDirection(tokens: Token[], start: number) {
  const negated = lengthOf(tokens, start, not)
  const at = start + negated
  const up = lengthOf(tokens, at, negated ? less : moreOrLeast)
  const down = lengthOf(tokens, at, negated ? more : lessOrMost)
  if (up) return { isMost: false, length: negated + up }
  if (down) return { isMost: true, length: negated + down }
  return { isMost: undefined, length: 0 }
}

function readEnds(low: Token, high: Token) {
  const { value: from = 0, unit: lowUnit } = low
  const { value: to = 0, unit: highUnit } = high
  const isThousands = highUnit === million && from >= 100 && from * million > to
  return {
    from: lowUnit ? from : from * (isThousands ? 1000 : (highUnit ?? 1)),
    to: highUnit ? to : to * (lowUnit ?? 1),
  }
}

type Price = { length: number; from?: number; to?: number }

function readPrice(tokens: Token[], start: number): Price | undefined {
  let at = start + connectingLength(tokens, start)
  const { isMost, length } = readDirection(tokens, at)
  at += length
  const first = tokens[at]
  if (first?.value === undefined) return undefined
  at += 1

  const join = lengthOf(tokens, at, joins)
  if (join && !isMost) {
    const cap = readDirection(tokens, at + join)
    const end = at + join + (cap.isMost ? cap.length : 0)
    const high = tokens[end]
    const isLast = end === tokens.length - 1
    if (high?.value !== undefined && (high.unit || (first.unit && isLast)))
      return { length: end + 1 - start, ...readEnds(first, high) }
  }

  if (!first.unit) return undefined
  const up = lengthOf(tokens, at, upward)
  const down = lengthOf(tokens, at, downward)
  if (isMost === undefined && !up && !down) return undefined
  const total = at + up + down - start
  return down || (isMost && !up)
    ? { length: total, to: first.value }
    : { length: total, from: first.value }
}

function takePrices(tokens: Token[]) {
  const prices: Price[] = []
  const rest: string[] = []
  for (let at = 0; at < tokens.length;) {
    const price = readPrice(tokens, at)
    if (price) prices.push(price)
    else rest.push(tokens[at]?.text ?? "")
    at += price?.length ?? 1
  }
  return { prices, rest: rest.join(" ") }
}

function toRange(prices: Price[]): PriceRange | undefined {
  const lows = prices.flatMap(({ from }) =>
    from === undefined ? [] : Math.round(from)
  )
  const highs = prices.flatMap(({ to }) =>
    to === undefined ? [] : Math.round(to)
  )
  const from = Math.max(0, ...lows)
  const to = Math.min(Infinity, ...highs)
  const makesSense =
    from <= to &&
    lows.every((low) => low === 0 || low >= leastMoney) &&
    highs.every((high) => high >= leastMoney) &&
    [...lows, ...highs].every((end) => end <= mostMoney)
  if (prices.length === 0 || !makesSense) return undefined
  return {
    from,
    ...(to < Infinity && { to: to + 1 }),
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
  const text = q
    .slice(0, maxLength)
    .toLowerCase()
    .normalize("NFC")
    .replaceAll(/\p{Mark}/gu, "")
    .replace(/\bkl[\s-]+(?=\d)/, "kl")
    .replaceAll(glued, " $& ")
  const { prices, rest } = takePrices(toTokens(text))
  const price = toRange(prices)
  const onSale = sale.exec(withoutAccents(rest))
  const words =
    (onSale
      ? `${rest.slice(0, onSale.index)} ${rest.slice(onSale.index + onSale[0].length)}`
      : rest
    ).match(letters) ?? []
  const synonym = findSynonym(words)

  return {
    words,
    ...(synonym && { synonym }),
    ...(price && { price }),
    ...(onSale && { onSale: true }),
  }
}
