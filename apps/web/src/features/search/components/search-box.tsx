import { IconSearch } from "@tabler/icons-react"
import { Link, useNavigate } from "@tanstack/react-router"
import { SiteSearchLink } from "@workspace/ui/components/site-header"
import { useRef, useState } from "react"

import { search } from "@/lib/addresses"
import { m } from "@/paraglide/messages"
import type { SearchDialog } from "./search-dialog"

const loadDialog = () => import("./search-dialog")
const warmUp = () => {
  loadDialog().catch(() => {})
}

export function SearchBox() {
  const navigate = useNavigate()
  const link = useRef<HTMLAnchorElement>(null)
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
        ref={link}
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
