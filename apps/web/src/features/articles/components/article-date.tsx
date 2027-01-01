const format = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
})

export const ArticleDate = ({ date }: { date: Date }) => (
  <time
    dateTime={date.toISOString()}
    className="text-sm text-muted-foreground tabular-nums"
  >
    {format.format(date)}
  </time>
)
