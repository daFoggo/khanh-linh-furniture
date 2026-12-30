import { insideSentence } from "@/lib/text"

const timeZone = "Asia/Ho_Chi_Minh"
const weekday = new Intl.DateTimeFormat("vi-VN", { weekday: "long", timeZone })
const date = new Intl.DateTimeFormat("vi-VN", {
  day: "numeric",
  month: "numeric",
  timeZone,
})

export const dayName = (time: Date) =>
  `${insideSentence(weekday.format(time))} ${date.format(time)}`
