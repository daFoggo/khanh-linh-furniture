import { Link } from "@tanstack/react-router"
import type { LinkProps } from "@tanstack/react-router"
import type { ShopProduct } from "@workspace/db/shop"
import { ButtonLink } from "@workspace/ui/components/button"
import { ProductGrid } from "@workspace/ui/components/product-grid"
import {
  Section,
  SectionActions,
  SectionHeader,
  SectionTitle,
} from "@workspace/ui/components/section"

import { ProductCard } from "@/components/product-card"
import { QuickView } from "./quick-view"

export type Kind = {
  name: string
  others: string
  all: string
  link: LinkProps
}

export function Related({
  product: { related },
  kind,
}: {
  product: ShopProduct
  kind: Kind
}) {
  if (related.length === 0) return null
  return (
    <Section>
      <SectionHeader>
        <SectionTitle>{kind.others}</SectionTitle>
        <SectionActions>
          <ButtonLink variant="secondary" render={<Link {...kind.link} />}>
            {kind.all}
          </ButtonLink>
        </SectionActions>
      </SectionHeader>
      <ProductGrid>
        {related.map((card) => (
          <ProductCard
            key={card.id}
            product={card}
            quickView={<QuickView card={card} />}
          />
        ))}
      </ProductGrid>
    </Section>
  )
}
