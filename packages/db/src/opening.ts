import type { Settings } from "./settings.ts"

type Policy = Settings["policy"]
type Holidays = Pick<Policy, "holidays">

const hour = 3_600_000
const day = 24 * hour
const vietnam = 7 * hour

const inVietnam = (now: Date) => new Date(now.getTime() + vietnam)
const nextDay = (date: Date) => new Date(date.getTime() + day)

const isHoliday = (date: Date, { holidays }: Holidays) =>
  holidays.some((holiday) => {
    const [dayOfMonth, month, year] = holiday.split("/").map(Number)
    return (
      dayOfMonth === date.getUTCDate() &&
      month === date.getUTCMonth() + 1 &&
      (year === undefined || year === date.getUTCFullYear())
    )
  })

function workday(date: Date, policy: Holidays): Date {
  let found = date
  while (found.getUTCDay() === 0 || isHoliday(found, policy))
    found = nextDay(found)
  return found
}

function addWorkdays(start: Date, count: number, policy: Holidays) {
  let date = start
  for (let added = 0; added < count; added += 1)
    date = workday(nextDay(date), policy)
  return new Date(date.getTime() - vietnam)
}

export function arrival(
  now: Date,
  policy: Pick<Policy, "cityDays" | "cutoffHour" | "holidays">
) {
  const local = inVietnam(now)
  const isLate = local.getUTCHours() >= policy.cutoffHour
  const today = new Date(local)
  today.setUTCHours(0, 0, 0, 0)
  const start = workday(isLate ? nextDay(today) : today, policy)
  const [from, to] = policy.cityDays
  return {
    from: addWorkdays(start, from, policy),
    to: addWorkdays(start, to, policy),
  }
}

const minutesOf = (clock: string) => {
  const [hours = 0, minutes = 0] = clock.split(":").map(Number)
  return hours * 60 + minutes
}

export function openState(
  now: Date,
  policy: Pick<Policy, "opensAt" | "closesAt" | "holidays">
) {
  const local = inVietnam(now)
  if (isHoliday(local, policy)) return "holiday"
  const minutes = local.getUTCHours() * 60 + local.getUTCMinutes()
  return minutes >= minutesOf(policy.opensAt) &&
    minutes < minutesOf(policy.closesAt)
    ? "open"
    : "closed"
}
