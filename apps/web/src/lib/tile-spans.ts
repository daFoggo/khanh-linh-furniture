type Span = "wide" | "normal"
type Row = { spans: Span[]; cost: number }
type Plan = { spans: Span[]; cost: number }

const columns = 4
const w = "wide"
const n = "normal"
const rows: Row[] = [
  { spans: [w, n, n], cost: 0 },
  { spans: [n, n, w], cost: 0 },
  { spans: [n, w, n], cost: 1 },
  { spans: [w, w], cost: 1 },
  { spans: [n, n, n, n], cost: 0 },
]
const lastRows: Row[] = [
  { spans: [w, n], cost: 0 },
  { spans: [n, w], cost: 0 },
  { spans: [n, n, n], cost: 0 },
  { spans: [w], cost: 0 },
  { spans: [n, n], cost: 0 },
  { spans: [n], cost: 0 },
]
const sameAgain = 2
const wideLostInRow = 1
const emptyColumn = 100

const widthOf = (spans: Span[]) =>
  spans.reduce((sum, span) => sum + (span === w ? 2 : 1), 0)

export function tileSpans(items: { wide: boolean }[]): Span[] {
  const known = new Map<string, Plan>()

  const planFrom = (start: number, above?: Row): Plan => {
    if (start === items.length) return { spans: [], cost: 0 }
    const key = `${start} ${above?.spans.join(" ")}`
    const before = known.get(key)
    if (before) return before
    let cheapest: Plan = { spans: [], cost: Infinity }
    for (const row of [...rows, ...lastRows]) {
      const here = items.slice(start, start + row.spans.length)
      const isLast = start + here.length === items.length
      const empty = columns - widthOf(row.spans)
      if (
        here.length < row.spans.length ||
        (empty > 0 && !isLast) ||
        here.some(({ wide }, place) => row.spans[place] === w && !wide)
      )
        continue
      const isPlain = !row.spans.includes(w)
      const rest = planFrom(start + here.length, row)
      const cost =
        rest.cost +
        row.cost +
        empty * emptyColumn +
        (row === above && !isPlain ? sameAgain : 0) +
        (isPlain ? here.filter(({ wide }) => wide).length * wideLostInRow : 0)
      if (cost < cheapest.cost)
        cheapest = { spans: [...row.spans, ...rest.spans], cost }
    }
    known.set(key, cheapest)
    return cheapest
  }

  return planFrom(0).spans
}
