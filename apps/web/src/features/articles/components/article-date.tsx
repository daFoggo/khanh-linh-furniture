import type { ReactNode } from "react"

const format = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
})

export const ArticleDate = ({
  date,
  children,
}: {
  date: Date
  children?: (day: string) => ReactNode
}) => (
  <time
    dateTime={date.toISOString()}
    className="text-sm text-muted-foreground tabular-nums"
  >
    {children ? children(format.format(date)) : format.format(date)}
  </time>
)
