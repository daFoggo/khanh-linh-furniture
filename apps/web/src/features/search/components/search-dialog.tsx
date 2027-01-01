import { useQueryClient } from "@tanstack/react-query"
import { Command } from "@workspace/ui/components/command"
// oxlint-disable-next-line no-restricted-imports -- a visitor looks here and sends no form: docs/ui.md#open-something-over-the-page
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { useDeferredValue, useRef, useState } from "react"
import type { KeyboardEvent, RefObject } from "react"

import { SearchForm } from "@/components/search-form"
import { m } from "@/paraglide/messages"
import { cancelSuggestions } from "../queries"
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
  const [activeIndex, setActiveIndex] = useState(-1)
  const words = useDeferredValue(text.trim())
  const isLeaving = useRef(false)
  const commandRef = useRef<HTMLDivElement>(null)
  const queryClient = useQueryClient()

  const leave = () => {
    isLeaving.current = true
    setActiveIndex(-1)
    void cancelSuggestions(queryClient)
    onOpenChange(false)
  }

  const getSuggestionLinks = () =>
    Array.from(
      commandRef.current?.querySelectorAll<HTMLAnchorElement>(
        "[data-command-suggestion]"
      ) ?? []
    )

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (
      event.key !== "ArrowDown" &&
      event.key !== "ArrowUp" &&
      event.key !== "Enter"
    )
      return
    const links = getSuggestionLinks()
    if (event.key === "ArrowDown" && links.length > 0) {
      event.preventDefault()
      const next = activeIndex < links.length - 1 ? activeIndex + 1 : 0
      setActiveIndex(next)
      links[next]?.scrollIntoView({ block: "nearest" })
      return
    }
    if (event.key === "ArrowUp" && links.length > 0) {
      event.preventDefault()
      const next = activeIndex > 0 ? activeIndex - 1 : links.length - 1
      setActiveIndex(next)
      links[next]?.scrollIntoView({ block: "nearest" })
      return
    }
    if (event.key === "Enter" && activeIndex >= 0) {
      const target = links[activeIndex]
      if (target) {
        event.preventDefault()
        event.stopPropagation()
        target.click()
      }
      return
    }
    if (event.key === "Enter") {
      event.stopPropagation()
    }
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(next) => {
        isLeaving.current = false
        if (!next) {
          setActiveIndex(-1)
          void cancelSuggestions(queryClient)
        }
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
        <Command
          ref={commandRef}
          variant="plain"
          shouldFilter={false}
          className="gap-4"
          onKeyDownCapture={onKeyDown}
        >
          <div>
            <SearchForm
              value={text}
              onChange={({ target }) => {
                setText(target.value)
                setActiveIndex(-1)
              }}
              onSearch={leave}
            />
          </div>
          <DialogBody>
            <SuggestionList
              words={words}
              activeIndex={activeIndex}
              onActiveChange={setActiveIndex}
              onPick={leave}
            />
          </DialogBody>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
