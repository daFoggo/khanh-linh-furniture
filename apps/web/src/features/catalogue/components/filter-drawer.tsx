import { Button } from "@workspace/ui/components/button"
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@workspace/ui/components/drawer"
import { Section, SectionTitle } from "@workspace/ui/components/section"
import { SpokenStatus } from "@workspace/ui/components/visually-hidden"
import type { RefObject } from "react"

import { m } from "@/paraglide/messages"
import type { Choices } from "./product-filters"
import { ClearFilters, HueChips, PriceChips } from "./product-filters"

export function FilterDrawer({
  isOpen,
  onOpenChange,
  openedBy,
  choices,
  total,
  isFiltered,
}: {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  openedBy: RefObject<HTMLButtonElement | null>
  choices: Choices
  total: number
  isFiltered: boolean
}) {
  return (
    <Drawer open={isOpen} onOpenChange={onOpenChange} showSwipeHandle>
      <DrawerContent finalFocus={openedBy}>
        <DrawerHeader>
          <DrawerTitle>{m.filter_title()}</DrawerTitle>
        </DrawerHeader>
        <DrawerBody className="gap-8">
          {choices.hues.length > 0 && (
            <Section className="gap-3">
              <SectionTitle size="label">{m.filter_colour()}</SectionTitle>
              <HueChips choices={choices.hues} />
            </Section>
          )}
          {choices.prices.length > 0 && (
            <Section className="gap-3">
              <SectionTitle size="label">{m.filter_price()}</SectionTitle>
              <PriceChips choices={choices.prices} />
            </Section>
          )}
          <SpokenStatus>{m.products_count({ count: total })}</SpokenStatus>
        </DrawerBody>
        <DrawerFooter>
          {isFiltered ? (
            <ClearFilters variant="secondary" />
          ) : (
            <Button variant="secondary" disabled>
              {m.filter_clear()}
            </Button>
          )}
          <DrawerClose render={<Button variant="inverse" />}>
            {m.filter_show({ count: total })}
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}
