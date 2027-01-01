import { IconSearch } from "@tabler/icons-react"
import { Link, useHydrated } from "@tanstack/react-router"
import { type AdminStatus, adminStatuses } from "@workspace/db/admin-list"
import { Button, ButtonLink } from "@workspace/ui/components/button"
import { Form } from "@workspace/ui/components/form"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { useState } from "react"

import { m } from "@/paraglide/messages"

export function ListSearch({
  q,
  example,
  onSearch,
}: {
  q: string
  example: string
  onSearch: (q: string) => void
}) {
  const hydrated = useHydrated()
  const [typed, setTyped] = useState(q)
  const [seenQ, setSeenQ] = useState(q)
  if (q !== seenQ) {
    setSeenQ(q)
    setTyped(q)
  }
  return (
    <Form
      className="flex flex-1 items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        onSearch(typed.trim())
      }}
    >
      <Input
        aria-label={m.list_search()}
        placeholder={example}
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        className="flex-1"
      />
      <Button type="submit" variant="secondary" disabled={!hydrated}>
        <IconSearch aria-hidden="true" data-icon="inline-start" />
        {m.list_search()}
      </Button>
    </Form>
  )
}

export function StatusSelect({
  status,
  labels,
  onSelect,
}: {
  status: AdminStatus
  labels: Record<Exclude<AdminStatus, "all">, () => string>
  onSelect: (status: AdminStatus) => void
}) {
  const hydrated = useHydrated()
  const names = { all: m.list_all_statuses, ...labels }
  return (
    <Select
      value={status}
      disabled={!hydrated}
      onValueChange={(value) => {
        if (value) onSelect(value)
      }}
    >
      <SelectTrigger aria-label={m.list_filter_status()} className="w-44">
        <SelectValue>{names[status]()}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {adminStatuses.map((one) => (
          <SelectItem key={one} value={one}>
            {names[one]()}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function ListPager({
  list: { page, pageSize, total },
  summary,
  to,
}: {
  list: { page: number; pageSize: number; total: number }
  summary: (place: { page: number; pages: number; total: number }) => string
  to: "/posts" | "/products"
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const toPage = (next: number) => (
    <Link
      to={to}
      activeOptions={{ exact: true }}
      search={(old) => ({ ...old, page: next })}
    />
  )
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
      <span>{summary({ page, pages, total })}</span>
      <div className="flex items-center gap-2">
        {page > 1 && (
          <ButtonLink variant="secondary" size="sm" render={toPage(page - 1)}>
            {m.list_prev()}
          </ButtonLink>
        )}
        {page < pages && (
          <ButtonLink variant="secondary" size="sm" render={toPage(page + 1)}>
            {m.list_next()}
          </ButtonLink>
        )}
      </div>
    </div>
  )
}
