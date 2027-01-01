import { m } from "@/paraglide/messages"

export type Counts = { visitors: number; views: number; asks: number }
export type Slot = { at: string; counts: Counts | undefined }

const number = new Intl.NumberFormat("vi-VN")
export const formatNumber = (value: number) => number.format(value)

export const changeOf = (now: number, before: number) =>
  before === 0 ? undefined : Math.round(((now - before) / before) * 100)

export const shareOf = (part: number, whole: number) =>
  whole === 0 ? 0 : (part / whole) * 100

export function percentText(share: number) {
  if (share > 0 && share < 1) return "<1%"
  if (share > 99 && share < 100) return ">99%"
  return `${Math.round(share)}%`
}

export const barHeight = (value: number, most: number) =>
  value === 0 ? 0 : Math.max(3, shareOf(value, most))

export function fillDay(points: (Counts & { at: string })[]): Slot[] {
  const slots = points.map(({ at, ...counts }) => ({ at, counts }))
  const [day, hour] = points[0]?.at.split("T") ?? []
  if (!hour) return slots
  return Array.from(
    { length: 24 },
    (_, index) =>
      slots[index] ?? {
        at: `${day}T${String(index).padStart(2, "0")}:00`,
        counts: undefined,
      }
  )
}

const dayName = new Intl.DateTimeFormat("vi-VN", {
  weekday: "long",
  timeZone: "UTC",
})

export function nameOfSlot(at: string): {
  short: string
  full: string
  weekday?: string
} {
  const [date = "", time] = at.split("T")
  const [year = "", month = "", day] = date.split("-")
  if (time) {
    const hour = Number(time.slice(0, 2))
    return {
      short: m.stats_hour({ hour }),
      full: m.stats_hour_full({ from: hour, to: hour + 1 }),
    }
  }
  if (!day)
    return {
      short: m.stats_month({ month: Number(month) }),
      full: m.stats_month_full({ month: Number(month), year }),
    }
  const midnight = new Date(date)
  const weekday = midnight.getUTCDay()
  return {
    short: `${day}/${month}`,
    weekday:
      weekday === 0 ? m.stats_sunday() : m.stats_weekday({ day: weekday + 1 }),
    full: m.stats_day_full({
      weekday: dayName.format(midnight),
      date: `${day}/${month}/${year}`,
    }),
  }
}
