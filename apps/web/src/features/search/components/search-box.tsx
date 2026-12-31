import { IconSearch } from "@tabler/icons-react"
import { Link, useNavigate } from "@tanstack/react-router"
import { Kbd } from "@workspace/ui/components/kbd"
import { SiteSearchLink } from "@workspace/ui/components/site-header"
import { useRef, useState, useSyncExternalStore } from "react"

import { search } from "@/lib/addresses"
import { m } from "@/paraglide/messages"
import type { SearchDialog } from "./search-dialog"

const loadDialog = () => import("./search-dialog")
const warmUp = () => {
  loadDialog().catch(() => {})
}

const subscribeNone = () => () => {}
const getShortcut = () =>
  /Mac|iPhone|iPad|iPod/.test(navigator.platform) ? "⌘K" : "Ctrl K"
const getServerShortcut = () => "Ctrl K"

const isEditable = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  )
}

const listenShortcut = (node: HTMLAnchorElement | null) => {
  if (!node) return undefined
  const stop = new AbortController()
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.defaultPrevented) return
      if (!(event.ctrlKey || event.metaKey)) return
      if (event.key.toLowerCase() !== "k") return
      if (isEditable(event.target)) return
      if (document.querySelector('[role="dialog"], [data-slot="drawer-popup"]'))
        return
      event.preventDefault()
      node.click()
    },
    stop
  )
  return () => stop.abort()
}

export function SearchBox() {
  const navigate = useNavigate()
  const link = useRef<HTMLAnchorElement>(null)
  const shortcut = useSyncExternalStore(
    subscribeNone,
    getShortcut,
    getServerShortcut
  )
  const [dialog, setDialog] = useState<{
    Part: typeof SearchDialog
    isOpen: boolean
  }>()

  const open = async () => {
    try {
      const { SearchDialog: Part } = await loadDialog()
      setDialog({ Part, isOpen: true })
    } catch {
      await navigate(search)
    }
  }

  return (
    <>
      <SiteSearchLink
        ref={(node) => {
          link.current = node
          return listenShortcut(node)
        }}
        aria-label={m.nav_search()}
        render={<Link {...search} />}
        onPointerEnter={warmUp}
        onFocus={warmUp}
        onClick={(event) => {
          if (event.ctrlKey || event.metaKey || event.shiftKey) return
          event.preventDefault()
          void open()
        }}
      >
        <IconSearch aria-hidden="true" />
        <div>{m.nav_search()}</div>
        <Kbd
          aria-hidden="true"
          className="ml-auto w-11 justify-center max-xl:hidden"
        >
          {shortcut}
        </Kbd>
      </SiteSearchLink>
      {dialog && (
        <dialog.Part
          isOpen={dialog.isOpen}
          onOpenChange={(isOpen) => setDialog({ ...dialog, isOpen })}
          openedBy={link}
        />
      )}
    </>
  )
}
