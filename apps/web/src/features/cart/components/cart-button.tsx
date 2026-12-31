import { IconShoppingBag } from "@tabler/icons-react"
import { useHydrated } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { CountBadge } from "@workspace/ui/components/count-badge"
import { useRef, useState } from "react"
import type { RefObject } from "react"

import { subscribeOpenCart, useCart } from "@/lib/cart"
import { notify } from "@/lib/notify"
import { m } from "@/paraglide/messages"
import type { CartDrawer } from "./cart-drawer"

const loadDrawer = () => import("./cart-drawer")
const warmUp = () => {
  loadDrawer().catch(() => {})
}

export function CartButton({
  zalo,
  freeShippingFrom,
}: {
  zalo: string
  freeShippingFrom: number
}) {
  const hydrated = useHydrated()
  const { count } = useCart()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [opener, setOpener] = useState<RefObject<HTMLButtonElement | null>>(
    () => buttonRef
  )
  const [drawer, setDrawer] = useState<{
    Part: typeof CartDrawer
    isOpen: boolean
  }>()

  const open = async (requestedBy?: RefObject<HTMLButtonElement | null>) => {
    setOpener(requestedBy ?? buttonRef)
    try {
      const { CartDrawer: Part } = await loadDrawer()
      setDrawer({ Part, isOpen: true })
    } catch {
      void notify({ title: m.cart_open_failed() })
    }
  }

  return (
    <>
      <Button
        ref={(node) => {
          buttonRef.current = node
          return node
            ? subscribeOpenCart((requestedBy) => {
                void open(requestedBy)
              })
            : undefined
        }}
        variant="ghost"
        size="icon-sm"
        className="max-xs:hidden"
        disabled={!hydrated}
        aria-label={count > 0 ? m.cart_count({ count }) : m.cart_title()}
        onPointerEnter={warmUp}
        onFocus={warmUp}
        onClick={() => void open(buttonRef)}
      >
        <IconShoppingBag aria-hidden="true" />
        {count > 0 && <CountBadge>{count}</CountBadge>}
      </Button>
      {drawer && (
        <drawer.Part
          isOpen={drawer.isOpen}
          onOpenChange={(isOpen) => setDrawer({ ...drawer, isOpen })}
          opener={opener}
          zalo={zalo}
          freeShippingFrom={freeShippingFrom}
        />
      )}
    </>
  )
}
