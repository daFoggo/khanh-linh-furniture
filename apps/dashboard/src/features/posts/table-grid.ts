export type Span = { colSpan: number; rowSpan: number }

export function spreadCells<Cell extends Span>(
  rows: Cell[][],
  maxColumns: number
): (Cell | null)[][] {
  const taken = rows.map(() => new Map<number, Cell | null>())
  for (const [top, row] of rows.entries()) {
    let column = 0
    for (const cell of row) {
      while (taken[top]?.has(column)) column += 1
      const width = Math.min(Math.max(cell.colSpan, 1), maxColumns + 1)
      const height = cell.rowSpan || rows.length
      for (const line of taken.slice(top, top + height)) {
        for (let next = column; next < column + width; next += 1)
          if (!line.has(next)) line.set(next, null)
      }
      taken[top]?.set(column, cell)
      column += width
    }
  }
  const columns = [
    ...new Set(
      taken.flatMap((line) =>
        [...line].flatMap(([column, cell]) => (cell ? [column] : []))
      )
    ),
  ].toSorted((a, b) => a - b)
  return taken
    .filter((line) => [...line.values()].some(Boolean))
    .map((line) => columns.map((column) => line.get(column) ?? null))
}
