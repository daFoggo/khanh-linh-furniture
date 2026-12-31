import type { Settings } from "@workspace/db/settings"

const day = 86_400_000
const vietnam = 7 * 3_600_000

const write = (time: number) => {
  const date = new Date(time)
  return `${date.getUTCDate()}/${date.getUTCMonth() + 1}/${date.getUTCFullYear()}`
}

export function daysOff(
  now: Date,
  { holidays }: Pick<Settings["policy"], "holidays">
) {
  const today = Math.floor((now.getTime() + vietnam) / day) * day
  const yearly: string[] = []
  const dated: number[] = []
  for (const holiday of holidays) {
    const [date = 0, month = 0, year] = holiday.split("/").map(Number)
    if (year === undefined) yearly.push(`${date}/${month}`)
    else dated.push(Date.UTC(year, month - 1, date))
  }
  const stretches: { from: number; to: number }[] = []
  for (const time of dated.toSorted((a, b) => a - b)) {
    if (time < today) continue
    const last = stretches.at(-1)
    if (last && time <= last.to + day) last.to = time
    else stretches.push({ from: time, to: time })
  }
  return [
    ...yearly,
    ...stretches.map(({ from, to }) =>
      from === to ? write(from) : `${write(from)} đến ${write(to)}`
    ),
  ]
}
