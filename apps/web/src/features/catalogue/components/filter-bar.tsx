import { IconAdjustmentsHorizontal, IconX } from "@tabler/icons-react"
import { useHydrated } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { ButtonGroup } from "@workspace/ui/components/button-group"
import { PageDescription } from "@workspace/ui/components/page"
import { useRef, useState } from "react"

import { m } from "@/paraglide/messages"
import { hasFilter } from "../address"
import { choicesOf } from "../filters"
import { hueNames, priceName } from "../labels"
import type { Products } from "../queries"
import type { ListSearch } from "../address"
import type { FilterDrawer } from "./filter-drawer"
import {
  ClearFilters,
  FilterLink,
  HueDots,
  PriceChips,
} from "./product-filters"
import { SortForm } from "./sort-form"

type DrawerPart = typeof FilterDrawer
const loadDrawer = () => import("./filter-drawer")
const warmUp = () => {
  loadDrawer().catch(() => {})
}

function ChosenFilters({ mau, gia }: ListSearch) {
  const chosen = [
    ...(mau ? [{ name: hueNames[mau](), change: { mau: undefined } }] : []),
    ...(gia ? [{ name: priceName(gia), change: { gia: undefined } }] : []),
  ]
  if (chosen.length === 0) return null
  return (
    <ButtonGroup
      className="basis-full md:hidden noscript:hidden"
      aria-label={m.filter_chosen()}
    >
      {chosen.map(({ name, change }) => (
        <FilterLink
          key={name}
          variant="inverse"
          size="sm"
          aria-label={m.filter_remove({ name })}
          change={change}
        >
          {name}
          <IconX data-icon="inline-end" aria-hidden="true" />
        </FilterLink>
      ))}
    </ButtonGroup>
  )
}

export function FilterBar({
  search,
  products,
  words,
}: {
  search: ListSearch
  products: Products
  words?: string
}) {
  const hydrated = useHydrated()
  const button = useRef<HTMLButtonElement>(null)
  const [drawer, setDrawer] = useState<{ Part: DrawerPart; isOpen: boolean }>()
  const [isInPage, setIsInPage] = useState(false)
  const choices = choicesOf(search, products)
  const isFiltered = hasFilter(search)
  const hasChoices = choices.hues.length + choices.prices.length > 0

  const openDrawer = async () => {
    try {
      const { FilterDrawer: Part } = await loadDrawer()
      setDrawer({ Part, isOpen: true })
    } catch {
      setIsInPage(true)
    }
  }

  if (!hasChoices && products.unfiltered < 2) return null
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
      {hasChoices && (
        <>
          {!isInPage && (
            <Button
              ref={button}
              variant="secondary"
              size="sm"
              className="md:hidden noscript:hidden"
              disabled={!hydrated}
              aria-haspopup="dialog"
              onPointerEnter={warmUp}
              onFocus={warmUp}
              onClick={() => {
                void openDrawer()
              }}
            >
              <IconAdjustmentsHorizontal
                data-icon="inline-start"
                aria-hidden="true"
              />
              {m.filter_open()}
            </Button>
          )}
          <div
            className={
              isInPage
                ? "flex flex-wrap items-center gap-x-8 gap-y-3"
                : "flex flex-wrap items-center gap-x-8 gap-y-3 max-md:hidden md:contents noscript:flex"
            }
          >
            {choices.hues.length > 0 && (
              <div className="flex items-center gap-2">
                <PageDescription aria-hidden="true">
                  {m.filter_colour()}
                </PageDescription>
                <HueDots choices={choices.hues} />
              </div>
            )}
            {choices.prices.length > 0 && (
              <div className="flex items-center gap-3 md:max-xl:order-1">
                <PageDescription className="shrink-0" aria-hidden="true">
                  {m.filter_price()}
                </PageDescription>
                <PriceChips choices={choices.prices} />
              </div>
            )}
            {isFiltered && <ClearFilters variant="ghost" size="sm" />}
          </div>
        </>
      )}
      <div className="ml-auto">
        <SortForm search={search} words={words} />
      </div>
      <ChosenFilters {...search} />
      {drawer && (
        <drawer.Part
          isOpen={drawer.isOpen}
          onOpenChange={(isOpen) => setDrawer({ ...drawer, isOpen })}
          openedBy={button}
          choices={choices}
          total={products.total}
          isFiltered={isFiltered}
        />
      )}
    </div>
  )
}
