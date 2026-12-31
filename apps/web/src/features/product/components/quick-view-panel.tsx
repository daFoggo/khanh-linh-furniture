import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import type { ShopCard } from "@workspace/db/shop"
import { Button, ButtonLink } from "@workspace/ui/components/button"
// oxlint-disable-next-line no-restricted-imports -- a visitor looks here and sends no form: docs/ui.md#open-something-over-the-page
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@workspace/ui/components/drawer"
import { Note, Points } from "@workspace/ui/components/facts"
import { SkeletonText } from "@workspace/ui/components/skeleton"
import { useIsMobile } from "@workspace/ui/hooks/use-mobile"
import { useRef, useState } from "react"
import type { RefObject } from "react"

import { AddToCartButton } from "@/components/add-to-cart-button"
import { ProductPrice } from "@/components/product-price"
import { m } from "@/paraglide/messages"
import { productQuery } from "../queries"
import { percentOf, pick, priceOf, shownColour, splitPhotos } from "../view"
import type { Choice } from "../view"
import { AskAboutProduct } from "./ask"
import { choiceOf, Choices } from "./choices"
import { Stage, useShownColour } from "./photos"
import { Stock } from "./terms"

const inDialog = "(width < 48rem) 100vw, 26rem"

export function QuickViewPanel({
  card,
  isOpen,
  onOpenChange,
  opener,
}: {
  card: ShopCard
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  opener: RefObject<HTMLButtonElement | null>
}) {
  const isPhone = useIsMobile()
  const title = useRef<HTMLHeadingElement>(null)
  const { data, isError } = useQuery(productQuery(card.slug))
  const [choice, setChoice] = useState<Choice>({ colour: shownColour(card) })
  const product = data?.product
  const picked = product && pick(product, choice)
  const colour = picked ? picked.colour?.id : choice.colour
  const photoOf = (id: number | undefined) =>
    product ? splitPhotos(product, id).stage[0] : (card.photo ?? undefined)
  const shown = useShownColour(colour, photoOf(colour), inDialog)
  const photo = photoOf(shown)

  const stage = (
    <Stage
      product={card}
      photos={photo ? [photo] : []}
      colour={shown}
      percent={
        picked ? percentOf(picked) : card.isSoldOut ? undefined : card.percent
      }
      sizes={inDialog}
      isShort
    />
  )
  const facts = (
    <>
      <ProductPrice size="lg" of={picked ? priceOf(picked) : card} />
      {data && picked ? (
        <>
          <Choices
            product={data.product}
            picked={picked}
            onChoose={setChoice}
          />
          <Points>
            <Stock picked={picked} terms={data.terms} />
          </Points>
        </>
      ) : isError ? (
        <Note role="alert">{m.quick_view_failed()}</Note>
      ) : (
        <SkeletonText label={m.quick_view_loading()} />
      )}
    </>
  )
  const buttons = (
    <div className="flex shrink-0 flex-wrap gap-3">
      <ButtonLink
        variant="secondary"
        className="grow"
        render={
          <Link
            to="/san-pham/$mon"
            params={{ mon: card.slug }}
            search={product ? choiceOf(product, choice) : { mau: colour }}
          />
        }
      >
        {m.quick_view_more()}
      </ButtonLink>
      {data && picked ? (
        <>
          <AddToCartButton
            className="grow"
            name={data.product.name}
            disabled={picked.variant.stock === "sold-out"}
            item={{
              productId: data.product.id,
              colourId: picked.colour?.id ?? null,
              sizeId: picked.size.id,
            }}
          />
          <AskAboutProduct
            className="grow-2"
            zalo={data.terms.zalo}
            product={data.product}
            picked={picked}
          />
        </>
      ) : (
        !isError && (
          <Button className="grow-2" disabled>
            {m.zalo_ask()}
          </Button>
        )
      )}
    </div>
  )

  if (isPhone)
    return (
      <Drawer open={isOpen} onOpenChange={onOpenChange} showSwipeHandle>
        <DrawerContent finalFocus={opener}>
          <DrawerHeader>
            <DrawerTitle>{card.name}</DrawerTitle>
            <DrawerDescription>{card.material}</DrawerDescription>
          </DrawerHeader>
          <DrawerBody>
            {stage}
            {facts}
          </DrawerBody>
          <div className="shrink-0 px-4 pt-3 pb-[max(--spacing(4),env(safe-area-inset-bottom))]">
            {buttons}
          </div>
        </DrawerContent>
      </Drawer>
    )
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        size="xl"
        closeLabel={m.quick_view_close()}
        initialFocus={title}
        finalFocus={opener}
      >
        <div className="grid min-h-0 gap-8 md:grid-cols-2">
          {stage}
          <div className="flex min-h-0 min-w-0 flex-col gap-5">
            <div className="pr-10">
              <DialogHeader>
                <DialogTitle ref={title} tabIndex={-1}>
                  {card.name}
                </DialogTitle>
                <DialogDescription>{card.material}</DialogDescription>
              </DialogHeader>
            </div>
            <DialogBody className="flex-1">{facts}</DialogBody>
            {buttons}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
