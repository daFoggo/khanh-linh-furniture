import { money } from "@workspace/db/marks"
import type { Product } from "@workspace/db/product"
import { Fact, Facts } from "@workspace/ui/components/facts"

import { m } from "@/paraglide/messages"

const stockLabel = (stock: Product["variants"][number]["stock"]) => {
  if (stock.state === "sold-out") return m.products_stock_sold_out()
  if (stock.state === "made-to-order") {
    return `${m.products_stock_made_to_order()} (${stock.minDays}–${stock.maxDays})`
  }
  return m.products_stock_in_stock()
}

export function ProductSummary({ product }: { product: Product }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <p className="font-semibold text-foreground">{product.name}</p>
        <p className="text-sm text-muted-foreground">
          {[`/${product.slug}`, product.material].join(" · ")}
        </p>
      </div>
      <Facts>
        <Fact label={m.products_colours()}>
          {product.colours.length > 0
            ? product.colours.map((c) => c.name).join(", ")
            : m.products_photo_colour_all()}
        </Fact>
        <Fact label={m.products_sizes()}>
          {product.sizes
            .map((s) => `${s.name} (${s.width}×${s.depth}×${s.height} cm)`)
            .join(", ")}
        </Fact>
        <Fact label={m.products_photos()}>{product.photos.length}</Fact>
      </Facts>
      <ul className="flex flex-col gap-1 text-sm">
        {product.variants.map((v) => (
          <li
            key={`${v.colour ?? "all"}-${v.size}`}
            className="flex flex-wrap justify-between gap-2"
          >
            <span className="text-muted-foreground">
              {[v.colour, v.size].filter(Boolean).join(" · ")}
            </span>
            <span className="font-medium tabular-nums">
              {[money(v.price), stockLabel(v.stock)].join(" · ")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
