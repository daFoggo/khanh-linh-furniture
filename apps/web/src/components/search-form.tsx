import { IconSearch } from "@tabler/icons-react"
import { useNavigate } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { Form } from "@workspace/ui/components/form"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import type { ComponentProps } from "react"

import { m } from "@/paraglide/messages"

export function SearchForm({
  onSearch,
  ...input
}: { onSearch?: () => void } & Pick<
  ComponentProps<typeof InputGroupInput>,
  "defaultValue" | "value" | "onChange"
>) {
  const navigate = useNavigate()
  return (
    <Form
      action="/tim-kiem"
      className="flex w-full max-w-xl gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        const words = new FormData(event.currentTarget).get("q")
        void navigate({
          to: "/tim-kiem",
          search: { q: typeof words === "string" ? words.trim() : "" },
        })
        onSearch?.()
      }}
    >
      <InputGroup>
        <InputGroupAddon>
          <IconSearch aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          name="q"
          maxLength={100}
          enterKeyHint="search"
          autoComplete="off"
          aria-label={m.search_label()}
          placeholder={m.search_placeholder()}
          {...input}
        />
      </InputGroup>
      <Button type="submit" variant="inverse">
        {m.search_submit()}
      </Button>
    </Form>
  )
}
