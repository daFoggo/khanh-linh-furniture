import { useSuspenseQuery } from "@tanstack/react-query"
import { PageHeading } from "@workspace/core/components/page-heading"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Page, PageDescription } from "@workspace/ui/components/page"
import { ProductGrid } from "@workspace/ui/components/product-grid"
import { Section, SectionTitle } from "@workspace/ui/components/section"

import type { ShopCard } from "@workspace/db/shop"
import type { ReactNode } from "react"
import { ProductCard } from "@/components/product-card"
import { SearchExamples } from "@/components/search-examples"
import { SearchForm } from "@/components/search-form"
import { m } from "@/paraglide/messages"
import type { Products } from "../queries"
import { productsQuery } from "../queries"
import type { ProductsInput } from "../schemas"
import { ProductList } from "./product-list"

function NothingFound() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{m.search_none()}</EmptyTitle>
        <EmptyDescription>{m.search_none_text()}</EmptyDescription>
      </EmptyHeader>
      <SearchExamples className="justify-center" />
    </Empty>
  )
}

function BestSellers({
  products,
  quickView,
}: {
  products: Products["bestSellers"]
  quickView?: (product: ShopCard) => ReactNode
}) {
  if (products.length === 0) return null
  return (
    <Section>
      <SectionTitle size="label">{m.search_best()}</SectionTitle>
      <ProductGrid>
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            quickView={quickView?.(product)}
          />
        ))}
      </ProductGrid>
    </Section>
  )
}

export function SearchPage({
  search,
  quickView,
}: {
  search: ProductsInput
  quickView?: (product: ShopCard) => ReactNode
}) {
  const { data: products } = useSuspenseQuery(productsQuery(search))
  const words = String(search.q ?? "").trim()
  return (
    <Page size="full">
      <PageHeading
        key={words}
        title={words ? m.search_for({ words }) : m.search_title()}
        lead={
          products.total > 0
            ? m.products_count({ count: products.total })
            : undefined
        }
      />
      <SearchForm key={`form ${words}`} defaultValue={words} />
      {words ? (
        <ProductList
          search={search}
          products={products}
          words={words}
          quickView={quickView}
          empty={<NothingFound />}
        />
      ) : (
        <>
          <PageDescription>{m.search_hint()}</PageDescription>
          <SearchExamples />
        </>
      )}
      <BestSellers products={products.bestSellers} quickView={quickView} />
    </Page>
  )
}
