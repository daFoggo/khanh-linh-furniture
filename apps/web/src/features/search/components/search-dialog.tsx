// oxlint-disable-next-line no-restricted-imports -- a visitor looks here and sends no form: docs/ui.md#open-something-over-the-page
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { useDeferredValue, useRef, useState } from "react"
import type { RefObject } from "react"

import { SearchForm } from "@/components/search-form"
import { m } from "@/paraglide/messages"
import { SuggestionList } from "./suggestion-list"

export function SearchDialog({
  isOpen,
  onOpenChange,
  openedBy,
}: {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  openedBy: RefObject<HTMLAnchorElement | null>
}) {
  const [text, setText] = useState("")
  const words = useDeferredValue(text.trim())
  const isLeaving = useRef(false)
  const leave = () => {
    isLeaving.current = true
    onOpenChange(false)
  }
  return (
    <Dialog
      open={isOpen}
      onOpenChange={(next) => {
        isLeaving.current = false
        onOpenChange(next)
      }}
    >
      <DialogContent
        placement="top"
        size="lg"
        closeLabel={m.search_close()}
        finalFocus={() => (isLeaving.current ? false : openedBy.current)}
      >
        <DialogHeader>
          <DialogTitle>{m.search_title()}</DialogTitle>
        </DialogHeader>
        <div>
          <SearchForm
            value={text}
            onChange={({ target }) => setText(target.value)}
            onSearch={leave}
          />
        </div>
        <DialogBody>
          <SuggestionList words={words} onPick={leave} />
        </DialogBody>
      </DialogContent>
    </Dialog>
  )
}
