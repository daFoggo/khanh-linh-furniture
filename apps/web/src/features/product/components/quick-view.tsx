import { useQueryClient } from "@tanstack/react-query"
import { useHydrated, useNavigate } from "@tanstack/react-router"
import type { ShopCard } from "@workspace/db/shop"
import { ProductTileQuickView } from "@workspace/ui/components/product-tile"
import { useRef, useState } from "react"
import type { ComponentType } from "react"

import { countVisit } from "@/lib/count-visit"
import { product as productPage } from "@/lib/addresses"
import { m } from "@/paraglide/messages"
import { productQuery } from "../queries"
import { pageOf, shownColour } from "../view"
import type { QuickViewPanel } from "./quick-view-panel"

const loadPanel = () => import("./quick-view-panel")

export function QuickView({ card }: { card: ShopCard }) {
  const opener = useRef<HTMLButtonElement>(null)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [Panel, setPanel] =
    useState<ComponentType<Parameters<typeof QuickViewPanel>[0]>>()
  const [isOpen, setIsOpen] = useState(false)
  const [visit, setVisit] = useState(0)

  const open = async () => {
    try {
      const { QuickViewPanel: Loaded } = await loadPanel()
      setPanel(() => Loaded)
      setVisit((before) => before + 1)
      setIsOpen(true)
      countVisit("quick", pageOf(card.slug))
    } catch {
      await navigate(productPage(card.slug, shownColour(card)))
    }
  }

  return (
    <>
      <ProductTileQuickView
        ref={opener}
        aria-label={m.quick_view_open({ name: card.name })}
        aria-haspopup="dialog"
        disabled={!useHydrated()}
        onPointerEnter={() => void loadPanel().catch(() => undefined)}
        onPointerDown={() =>
          void queryClient.query(productQuery(card.slug)).catch(() => undefined)
        }
        onClick={() => void open()}
      />
      {Panel && (
        <Panel
          key={visit}
          card={card}
          isOpen={isOpen}
          onOpenChange={setIsOpen}
          opener={opener}
        />
      )}
    </>
  )
}

export const renderQuickView = (card: ShopCard) => <QuickView card={card} />
