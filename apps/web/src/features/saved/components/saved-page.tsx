import { useQuery } from "@tanstack/react-query"
import { Link, useHydrated } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { Button, ButtonLink } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Page, PageDescription } from "@workspace/ui/components/page"
import { ProductGrid } from "@workspace/ui/components/product-grid"
import { ProductTileMeta } from "@workspace/ui/components/product-tile"
import { Section, SectionTitle } from "@workspace/ui/components/section"
import { SkeletonText } from "@workspace/ui/components/skeleton"
import type { ReactNode } from "react"

import type { ShopCard } from "@workspace/db/shop"
import { ProductCard } from "@/components/product-card"
import { notify } from "@/lib/notify"
import { removeSaved, useSaved } from "@/lib/saved"
import type { SavedItem } from "@/lib/saved"
import { m } from "@/paraglide/messages"
import type { SavedProducts } from "../queries"
import { savedProductsQuery } from "../queries"

function Message({
  title,
  text,
  children,
}: {
  title: string
  text: string
  children: ReactNode
}) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{text}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>{children}</EmptyContent>
    </Empty>
  )
}

const everything = () => (
  <ButtonLink variant="inverse" render={<Link to="/danh-muc" />}>
    {m.products_all()}
  </ButtonLink>
)

function takeOff({ id, name }: { id: number; name: string }) {
  const undo = removeSaved(id)
  document.getElementById("content")?.focus({ preventScroll: true })
  void notify({
    title: m.saved_removed({ name }),
    action: { label: m.saved_undo(), run: undo },
  })
}

function SizeLine({ sizes: [size, ...others] }: Pick<SavedProducts, "sizes">) {
  if (!size) return null
  return (
    <ProductTileMeta>
      {others.length > 0
        ? m.product_size_more({ ...size, more: others.length })
        : m.product_size(size)}
    </ProductTileMeta>
  )
}

export function savedCard(
  product: ShopCard,
  colourId: number | null
): ShopCard {
  const colour = product.colours.find((one) => one.id === colourId)
  const fallback =
    product.photo &&
    (colour ? { ...product.photo, colourId: colour.id } : product.photo)
  return { ...product, photo: colour?.photo ?? fallback }
}

function SavedList({
  items,
  quickView,
}: {
  items: SavedItem[]
  quickView?: (product: ShopCard) => ReactNode
}) {
  const { data, isError, isFetching, isPlaceholderData, refetch } = useQuery(
    savedProductsQuery(items.map(({ id }) => id))
  )
  if (!data && isError)
    return (
      <Message title={m.saved_failed()} text={m.saved_failed_text()}>
        <Button
          variant="inverse"
          disabled={isFetching}
          focusableWhenDisabled
          onClick={() => {
            void refetch()
          }}
        >
          {m.error_retry()}
        </Button>
      </Message>
    )
  if (!data) return <SkeletonText label={m.saved_loading()} />

  const shown = items.flatMap(({ id, colourId }) => {
    const product = data.products.find((one) => one.id === id)
    return product ? [savedCard(product, colourId)] : []
  })
  if (shown.length === 0)
    return isPlaceholderData ? (
      <SkeletonText label={m.saved_loading()} />
    ) : (
      <Message title={m.saved_hidden()} text={m.saved_hidden_text()}>
        {everything()}
      </Message>
    )
  return (
    <Section>
      <SectionTitle className="sr-only">{m.products_list()}</SectionTitle>
      <ProductGrid>
        {shown.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            quickView={quickView?.(product)}
            note={
              <SizeLine
                sizes={data.sizes.filter(
                  ({ productId }) => productId === product.id
                )}
              />
            }
            onUnsave={() => takeOff(product)}
          />
        ))}
      </ProductGrid>
    </Section>
  )
}

export function SavedPage({
  quickView,
}: {
  quickView?: (product: ShopCard) => ReactNode
}) {
  const hydrated = useHydrated()
  const { items } = useSaved()
  return (
    <Page size="full" className="min-h-svh">
      <PageHeading title={m.saved_title()} lead={m.saved_storage()} />
      {!hydrated ? (
        <noscript>
          <PageDescription>{m.saved_no_script()}</PageDescription>
        </noscript>
      ) : items.length === 0 ? (
        <Message title={m.saved_none()} text={m.saved_none_text()}>
          {everything()}
        </Message>
      ) : (
        <SavedList items={items} quickView={quickView} />
      )}
    </Page>
  )
}
