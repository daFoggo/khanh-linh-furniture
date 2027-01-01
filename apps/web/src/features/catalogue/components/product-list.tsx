import { IconSearch } from "@tabler/icons-react"
import { pageSize } from "@workspace/db/shop"
import type { ShopCard } from "@workspace/db/shop"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { ProductGrid } from "@workspace/ui/components/product-grid"
import { Section, SectionTitle } from "@workspace/ui/components/section"
import { SpokenStatus } from "@workspace/ui/components/visually-hidden"
import type { ReactNode } from "react"

import { Pages } from "@/components/pages"
import { ProductCard } from "@/components/product-card"
import { lastPage } from "@/lib/pages"
import { tileSpans } from "@/lib/tile-spans"
import { m } from "@/paraglide/messages"
import { hasFilter } from "../address"
import type { Products } from "../queries"
import type { ListSearch } from "../address"
import { FilterBar } from "./filter-bar"
import { ClearFilters } from "./product-filters"

const firstRow = 4

function Tiles({
  items,
  isEven,
  quickView,
}: {
  items: ShopCard[]
  isEven: boolean
  quickView?: (product: ShopCard) => ReactNode
}) {
  const spans = tileSpans(items)
  return (
    <Section>
      <SectionTitle className="sr-only">{m.products_list()}</SectionTitle>
      <ProductGrid>
        {items.map((product, index) => (
          <ProductCard
            key={product.id}
            product={product}
            span={isEven ? "normal" : spans[index]}
            loading={index < firstRow ? "eager" : "lazy"}
            fetchPriority={index === 0 ? "high" : undefined}
            quickView={quickView?.(product)}
          />
        ))}
      </ProductGrid>
    </Section>
  )
}

function NoMatch() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <IconSearch aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>{m.filter_none()}</EmptyTitle>
        <EmptyDescription>{m.filter_none_text()}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <ClearFilters variant="inverse" />
      </EmptyContent>
    </Empty>
  )
}

export function ProductList({
  search,
  products,
  words,
  empty,
  quickView,
}: {
  search: ListSearch
  products: Products
  words?: string
  empty: ReactNode
  quickView?: (product: ShopCard) => ReactNode
}) {
  const { items, total } = products
  return (
    <>
      <SpokenStatus>{m.products_count({ count: total })}</SpokenStatus>
      <FilterBar search={search} products={products} words={words} />
      {items.length > 0 ? (
        <Tiles
          items={items}
          isEven={words !== undefined || search.xep !== undefined}
          quickView={quickView}
        />
      ) : hasFilter(search) ? (
        <NoMatch />
      ) : (
        empty
      )}
      <Pages page={search.trang} last={lastPage(total, pageSize)} />
    </>
  )
}
