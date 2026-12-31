import { useNavigate } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { Form, FormValue } from "@workspace/ui/components/form"
import {
  NativeSelect,
  NativeSelectOption,
} from "@workspace/ui/components/native-select"

import { m } from "@/paraglide/messages"
import { orders } from "../address"
import type { ListSearch } from "../address"

export function SortForm({
  search: { mau, gia, xep },
  words,
}: {
  search: ListSearch
  words?: string
}) {
  const navigate = useNavigate()
  const kept = Object.entries({ q: words, mau, gia })
  return (
    <Form className="flex gap-2">
      {kept.map(
        ([name, value]) =>
          value && <FormValue key={name} name={name} value={value} />
      )}
      <NativeSelect
        key={xep}
        name="xep"
        aria-label={m.sort_label()}
        defaultValue={xep ?? ""}
        onChange={({ target }) => {
          const next = orders.find((order) => order === target.value)
          void navigate({
            to: ".",
            search: (search) => ({ ...search, xep: next, trang: undefined }),
            replace: true,
            resetScroll: false,
          })
        }}
      >
        <NativeSelectOption value="">
          {words === undefined ? m.sort_featured() : m.sort_relevant()}
        </NativeSelectOption>
        <NativeSelectOption value="gia-tang">
          {m.sort_cheap()}
        </NativeSelectOption>
        <NativeSelectOption value="gia-giam">
          {m.sort_dear()}
        </NativeSelectOption>
      </NativeSelect>
      <Button
        type="submit"
        variant="secondary"
        size="sm"
        className="hidden noscript:inline-flex"
      >
        {m.sort_label()}
      </Button>
    </Form>
  )
}
