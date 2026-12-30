import { IconSearch } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import type { ShopCard } from "@workspace/db/shop"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@workspace/ui/components/pagination"
import { ProductGrid } from "@workspace/ui/components/product-grid"
import { Section, SectionTitle } from "@workspace/ui/components/section"
import { SpokenStatus } from "@workspace/ui/components/visually-hidden"
import type { ReactNode } from "react"

import { ProductCard } from "@/components/product-card"
import { tileSpans } from "@/lib/tile-spans"
import { m } from "@/paraglide/messages"
import { hasFilter, lastPage, pagesAround } from "../filters"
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
            quickView={quickView?.(product)}
          />
        ))}
      </ProductGrid>
    </Section>
  )
}

const pageLink = (page: number) => (
  <Link
    to="."
    search={(search) => ({ ...search, trang: page })}
    activeOptions={{ exact: true }}
  />
)

function Pages({ page, total }: { page: number; total: number }) {
  const last = lastPage(total)
  if (last === 1) return null
  return (
    <Pagination aria-label={m.pages_label()}>
      <PaginationContent>
        {page > 1 && (
          <PaginationItem>
            <PaginationPrevious
              aria-label={m.pages_previous()}
              render={pageLink(page - 1)}
            />
          </PaginationItem>
        )}
        {pagesAround(page, last).map((one, index, all) => (
          <PaginationItem key={one ?? `after ${all[index - 1]}`}>
            {one === null ? (
              <PaginationEllipsis />
            ) : (
              <PaginationLink
                isActive={one === page}
                aria-label={m.pages_go({ page: one })}
                render={pageLink(one)}
              >
                {one}
              </PaginationLink>
            )}
          </PaginationItem>
        ))}
        {page < last && (
          <PaginationItem>
            <PaginationNext
              aria-label={m.pages_next()}
              render={pageLink(page + 1)}
            />
          </PaginationItem>
        )}
      </PaginationContent>
    </Pagination>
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
      <Pages page={search.trang} total={total} />
    </>
  )
}
