import { useSuspenseQuery } from "@tanstack/react-query"
import { money } from "@workspace/db/marks"
import type { AdminProductDetail, Product } from "@workspace/db/product"
import { Fact, Facts } from "@workspace/ui/components/facts"

import { PhotoLine } from "@/components/photo-line"
import { m } from "@/paraglide/messages"
import { hueLabels } from "../hues"
import { productCategoriesQuery } from "../queries"

const stockLabel = (stock: Product["variants"][number]["stock"]) => {
  if (stock.state === "sold-out") return m.products_stock_sold_out()
  if (stock.state === "made-to-order") {
    return `${m.products_stock_made_to_order()} (${stock.minDays}–${stock.maxDays})`
  }
  return m.products_stock_in_stock()
}

const colourText = ({ name, hue, hex }: Product["colours"][number]) =>
  `${name} (${hue ? hueLabels[hue]() : m.products_colour_hue_none()}, ${hex})`

const photoText = (photo: Product["photos"][number]) =>
  [
    photo.role === "main"
      ? m.products_photo_role_main()
      : m.products_photo_role_extra(),
    photo.colour ?? m.products_photo_colour_all(),
    m.photo_focus({ x: photo.focusX, y: photo.focusY }),
    photo.box && m.products_photo_cutout(),
  ]
    .filter(Boolean)
    .join(" · ")

export function ProductSummary({
  product,
  photoMeta,
}: {
  product: Product
  photoMeta: AdminProductDetail["photoMeta"]
}) {
  const { data: categories } = useSuspenseQuery(productCategoriesQuery)
  const category = categories.find(({ id }) => id === product.categoryId)
  const flags = [
    product.customSize && m.products_custom_size(),
    product.bestSeller && m.products_best_seller(),
    product.wide && m.products_wide(),
    product.hanging && m.products_hanging(),
  ].filter(Boolean)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1 wrap-anywhere">
        <p className="font-semibold text-foreground">{product.name}</p>
        <p className="text-sm text-muted-foreground">
          {[`/${product.slug}`, category?.name, product.material]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      <Facts>
        <Fact label={m.products_desc()} className="col-span-full max-w-prose">
          {product.description || m.products_nothing()}
        </Fact>
        <Fact label={m.products_flags()}>
          {flags.join("\n") || m.products_nothing()}
        </Fact>
        <Fact label={m.products_specs()}>
          {product.specs
            .map(({ label, value }) => `${label}: ${value}`)
            .join("\n") || m.products_nothing()}
        </Fact>
        <Fact label={m.products_colours()}>
          {product.colours.map(colourText).join("\n") || m.products_nothing()}
        </Fact>
        <Fact label={m.products_sizes()}>
          {product.sizes
            .map((s) => `${s.name} (${s.width}×${s.depth}×${s.height} cm)`)
            .join("\n")}
        </Fact>
        <Fact label={m.products_tile_scale()}>{product.tileScale}</Fact>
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
      <Facts>
        <Fact label={m.products_photos()} className="col-span-full">
          {product.photos.length === 0 ? (
            m.products_nothing()
          ) : (
            <ol className="flex flex-col gap-2">
              {product.photos.map((photo) => (
                <li key={photo.photoId}>
                  <PhotoLine
                    photoId={photo.photoId}
                    size={photoMeta[photo.photoId]}
                  >
                    {photo.alt}
                    <span className="block text-sm text-muted-foreground">
                      {photoText(photo)}
                    </span>
                  </PhotoLine>
                </li>
              ))}
            </ol>
          )}
        </Fact>
      </Facts>
    </div>
  )
}
