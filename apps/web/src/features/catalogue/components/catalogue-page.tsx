import { useSuspenseQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { ButtonLink } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Page } from "@workspace/ui/components/page"
import { lazy, Suspense } from "react"
import type { ComponentProps, ComponentType, ReactNode } from "react"

import { reportError } from "@workspace/core/errors/report-error"
import type { ShopCard } from "@workspace/db/shop"
import { RoomPhotos } from "@/components/room-photos"
import { m } from "@/paraglide/messages"
import { productsQuery } from "../queries"
import type { ListSearch } from "../address"
import { headingOf } from "../titles"
import type { AboutKind as AboutPart } from "./about-kind"
import { ProductList } from "./product-list"

const AboutKind = lazy<ComponentType<ComponentProps<typeof AboutPart>>>(() =>
  import("./about-kind").then(
    (mod) => ({ default: mod.AboutKind }),
    (error) => {
      reportError(error)
      return { default: () => null }
    }
  )
)

function NothingYet({ isSale }: { isSale: boolean }) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{isSale ? m.sale_none() : m.products_none()}</EmptyTitle>
        <EmptyDescription>
          {isSale ? m.sale_none_text() : m.products_none_text()}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <ButtonLink variant="inverse" render={<Link to="/danh-muc" />}>
          {m.products_all()}
        </ButtonLink>
      </EmptyContent>
    </Empty>
  )
}

export function CataloguePage({
  loai,
  search,
  children,
  quickView,
}: {
  loai?: string
  search: ListSearch
  children: ReactNode
  quickView?: (product: ShopCard) => ReactNode
}) {
  const { data: products } = useSuspenseQuery(
    productsQuery({ loai, ...search })
  )
  const { total, kindName, about } = products
  return (
    <Page size="full">
      <div className="mb-2 md:mb-6">{children}</div>
      <PageHeading key={loai} title={headingOf(total, loai, kindName)} />
      <ProductList
        search={search}
        products={products}
        quickView={quickView}
        empty={<NothingYet isSale={loai === "dang-giam"} />}
      />
      {about && (
        <Suspense fallback={null}>
          <AboutKind about={about} />
        </Suspense>
      )}
      <div className="mt-10 md:mt-16">
        <RoomPhotos rooms={products.rooms} />
      </div>
    </Page>
  )
}
