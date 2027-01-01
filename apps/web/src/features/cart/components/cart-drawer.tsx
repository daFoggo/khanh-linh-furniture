import {
  IconMinus,
  IconPlus,
  IconShoppingBag,
  IconTrash,
} from "@tabler/icons-react"
import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { money } from "@workspace/db/marks"
import { Badge } from "@workspace/ui/components/badge"
import { Button, ButtonLink } from "@workspace/ui/components/button"
import {
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  ResponsiveDrawer,
} from "@workspace/ui/components/drawer"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Note } from "@workspace/ui/components/facts"
import { FailureAlert } from "@workspace/ui/components/failure-alert"
import { Price, PriceNow } from "@workspace/ui/components/price"
import { SkeletonText } from "@workspace/ui/components/skeleton"
import { AnimatePresence } from "motion/react"
import * as mMotion from "motion/react-m"
import type { RefObject } from "react"

import { AskOnZalo } from "@/components/ask-on-zalo"
import { MotionProvider } from "@/components/motion-provider"
import { ProductPhoto } from "@/components/product-photo"
import { everything, product as productPage } from "@/lib/addresses"
import { maxCartQty, useCart, type CartItem } from "@/lib/cart"
import { removeFromCart, setCartQuantity } from "@/lib/cart-write"
import { notify } from "@/lib/notify"
import { m } from "@/paraglide/messages"
import {
  formatCartZaloText,
  resolveCartVariant,
  type ResolvedCartLine,
} from "../format"
import { cartProductsQuery } from "../queries"

function handleRemove(line: CartItem, name: string) {
  const undo = removeFromCart(line)
  void notify({
    title: m.cart_removed({ name }),
    action: {
      label: m.saved_undo(),
      run: undo,
    },
  })
}

function UnavailableRow({ item }: { item: CartItem }) {
  return (
    <mMotion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
      className="flex items-center justify-between gap-3 rounded-tile bg-field p-3"
    >
      <div className="min-w-0">
        <p className="text-sm font-medium text-muted-foreground">
          {m.cart_hidden()}
        </p>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={m.cart_remove({ name: m.cart_hidden() })}
        onClick={() => handleRemove(item, m.cart_hidden())}
      >
        <IconTrash aria-hidden="true" />
      </Button>
    </mMotion.li>
  )
}

function CartLineRow({
  line,
  onNavigate,
}: {
  line: ResolvedCartLine
  onNavigate: () => void
}) {
  const { item, product, variant, colour, size, photo } = line
  const isSoldOut = variant.stock === "sold-out"
  const details = [
    ...(colour ? [colour.name] : []),
    ...(product.sizes.length > 1 ? [size.name] : []),
  ].join(" · ")
  return (
    <mMotion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
      className="flex items-start gap-3 rounded-tile bg-field p-3"
    >
      <div className="[container-type:size] relative flex size-18 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-background [--cutout-height:80cqh]">
        <ProductPhoto
          photo={photo && { ...photo, alt: "" }}
          tileScale={product.tileScale}
          sizes="4.5rem"
          loading="eager"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <Link
            {...productPage(product.slug, colour?.id ?? null)}
            className="text-sm leading-snug font-semibold underline-offset-4 hover:underline"
            onClick={onNavigate}
          >
            {product.name}
          </Link>
          <Button
            variant="ghost"
            size="icon-sm"
            className="-mt-1 -mr-1 shrink-0"
            aria-label={m.cart_remove({ name: product.name })}
            onClick={() => handleRemove(item, product.name)}
          >
            <IconTrash aria-hidden="true" />
          </Button>
        </div>
        {details && <p className="text-xs text-muted-foreground">{details}</p>}
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          {isSoldOut ? (
            <Badge variant="inverse">{m.product_sold_out()}</Badge>
          ) : (
            <Price size="sm">
              <PriceNow>{money(variant.price * item.quantity)}</PriceNow>
            </Price>
          )}
          <div className="flex items-center gap-1">
            <Button
              variant="white"
              size="icon-sm"
              repeat
              aria-label={m.cart_decrease({ name: product.name })}
              onClick={() => {
                if (item.quantity <= 1) handleRemove(item, product.name)
                else setCartQuantity(item, item.quantity - 1)
              }}
            >
              <IconMinus aria-hidden="true" />
            </Button>
            <output
              className="min-w-7 text-center text-sm font-semibold tabular-nums"
              aria-label={`${m.cart_quantity()}: ${item.quantity}`}
            >
              {item.quantity}
            </output>
            <Button
              variant="white"
              size="icon-sm"
              repeat
              disabled={item.quantity >= maxCartQty}
              aria-label={m.cart_increase({ name: product.name })}
              onClick={() => setCartQuantity(item, item.quantity + 1)}
            >
              <IconPlus aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    </mMotion.li>
  )
}

export function CartDrawer({
  isOpen,
  onOpenChange,
  opener,
  zalo,
  freeShippingFrom,
}: {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  opener: RefObject<HTMLButtonElement | null>
  zalo: string
  freeShippingFrom: number
}) {
  const { items } = useCart()
  const ids = [...new Set(items.map((item) => item.productId))].toSorted(
    (a, b) => a - b
  )
  const { data, isError, isFetching, isPlaceholderData, refetch } = useQuery({
    ...cartProductsQuery(ids),
    enabled: isOpen && ids.length > 0,
  })
  const productMap = new Map((data ?? []).map((item) => [item.id, item]))
  const hasMissing =
    isPlaceholderData && items.some((item) => !productMap.has(item.productId))
  const resolved = items.map((item) => {
    const product = productMap.get(item.productId)
    return {
      item,
      line: product ? resolveCartVariant(product, item) : undefined,
    }
  })
  const available = resolved.flatMap(({ line }) =>
    line && line.variant.stock !== "sold-out" ? [line] : []
  )
  const subtotal = available.reduce(
    (sum, { item, variant }) => sum + variant.price * item.quantity,
    0
  )
  const origin = typeof window !== "undefined" ? window.location.origin : ""
  const zaloText = formatCartZaloText(available, origin, (count, amount) =>
    m.cart_zalo_summary({ count, amount })
  )
  const codes = [...new Set(available.map(({ product }) => product.code))].join(
    ", "
  )

  return (
    <MotionProvider>
      <ResponsiveDrawer open={isOpen} onOpenChange={onOpenChange}>
        <DrawerContent variant="floating" finalFocus={opener}>
          <DrawerHeader>
            <DrawerTitle>{m.cart_title()}</DrawerTitle>
            <DrawerDescription>{m.cart_storage()}</DrawerDescription>
          </DrawerHeader>
          <DrawerBody>
            {items.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <IconShoppingBag aria-hidden="true" />
                  </EmptyMedia>
                  <EmptyTitle>{m.cart_empty()}</EmptyTitle>
                  <EmptyDescription>{m.cart_empty_text()}</EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <ButtonLink
                    variant="inverse"
                    render={<Link {...everything} />}
                    onClick={() => onOpenChange(false)}
                  >
                    {m.home_products()}
                  </ButtonLink>
                </EmptyContent>
              </Empty>
            ) : isError ? (
              <div className="flex flex-col items-start gap-3">
                <FailureAlert>{m.cart_failed()}</FailureAlert>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isFetching}
                  focusableWhenDisabled
                  onClick={() => void refetch()}
                >
                  {m.error_retry()}
                </Button>
              </div>
            ) : !data || hasMissing ? (
              <SkeletonText label={m.cart_loading()} />
            ) : (
              <ul className="flex flex-col gap-3">
                <AnimatePresence initial={false}>
                  {resolved.map(({ item, line }) => {
                    const key = `${item.productId}:${item.colourId ?? "n"}:${item.sizeId ?? "n"}`
                    return line ? (
                      <CartLineRow
                        key={key}
                        line={line}
                        onNavigate={() => onOpenChange(false)}
                      />
                    ) : (
                      <UnavailableRow key={key} item={item} />
                    )
                  })}
                </AnimatePresence>
              </ul>
            )}
          </DrawerBody>
          {items.length > 0 && data && !hasMissing && (
            <div className="flex shrink-0 flex-col gap-3 px-4 pt-3 pb-[max(--spacing(6),env(safe-area-inset-bottom))] md:px-6">
              {freeShippingFrom > 0 ? (
                <div className="flex flex-col gap-2">
                  <Note>
                    {subtotal >= freeShippingFrom
                      ? m.cart_free_reached()
                      : m.cart_free_left({
                          amount: money(freeShippingFrom - subtotal),
                        })}
                  </Note>
                  <div
                    aria-hidden="true"
                    data-slot="wavy-progress"
                    data-full={
                      subtotal >= freeShippingFrom ? "true" : undefined
                    }
                    ref={(node) => {
                      node?.style.setProperty(
                        "--p",
                        `${Math.min(100, Math.round((subtotal / freeShippingFrom) * 100))}%`
                      )
                    }}
                  >
                    <div data-slot="wavy-fill">
                      <svg
                        width="400"
                        height="10"
                        viewBox="0 0 400 10"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        className="block h-2.5 w-100 max-w-none"
                      >
                        <path d="M0 5c6.7-3.5 13.3-3.5 20 0s13.3 3.5 20 0 13.3-3.5 20 0 13.3 3.5 20 0 13.3-3.5 20 0 13.3 3.5 20 0 13.3-3.5 20 0 13.3 3.5 20 0 13.3-3.5 20 0 13.3 3.5 20 0 13.3-3.5 20 0 13.3 3.5 20 0 13.3-3.5 20 0 13.3 3.5 20 0 13.3-3.5 20 0 13.3 3.5 20 0 13.3-3.5 20 0 13.3 3.5 20 0 13.3-3.5 20 0 13.3 3.5 20 0" />
                      </svg>
                    </div>
                  </div>
                </div>
              ) : (
                <Note>{m.notice_free()}</Note>
              )}
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-sm font-medium text-muted-foreground">
                  {m.cart_subtotal()}
                </span>
                <Price size="lg">
                  <PriceNow>{money(subtotal)}</PriceNow>
                </Price>
              </div>
              {available.length > 0 && (
                <AskOnZalo
                  size="lg"
                  className="w-full"
                  zalo={zalo}
                  code={codes}
                  products={available.map(({ product }) => product.id)}
                  text={zaloText}
                  copiedLabel={m.cart_zalo_copied()}
                  notCopiedLabel={m.cart_zalo_not_copied({ code: codes })}
                >
                  {m.cart_send_zalo()}
                </AskOnZalo>
              )}
            </div>
          )}
        </DrawerContent>
      </ResponsiveDrawer>
    </MotionProvider>
  )
}
