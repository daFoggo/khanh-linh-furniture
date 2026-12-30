import {
  IconPalette,
  IconRefresh,
  IconRuler2,
  IconTruck,
} from "@tabler/icons-react"
import type { ShopProduct, ShopSize, ShopVariant } from "@workspace/db/shop"
import {
  Fact,
  Facts,
  Point,
  PointTitle,
  Points,
} from "@workspace/ui/components/facts"
import { Feature, FeatureCaption } from "@workspace/ui/components/feature"
import { Section, SectionTitle } from "@workspace/ui/components/section"

import { deliveryText } from "@/components/delivery-text"
import { m } from "@/paraglide/messages"
import type { Terms } from "../queries"
import type { Picked } from "../view"

const dayFormat = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  weekday: "long",
  day: "numeric",
  month: "numeric",
})

const dimensions = ({ width, depth, height }: ShopSize) =>
  m.product_size({ width, depth, height })

const leadTime = ({ min, max }: NonNullable<ShopVariant["leadDays"]>) =>
  min === max
    ? m.product_lead_exact({ days: min })
    : m.product_lead_days({ min, max })

function arrivalText({ from, to }: Terms["arrival"]) {
  const [first, last] = [dayFormat.format(from), dayFormat.format(to)]
  return first === last
    ? m.product_arrival_day({ day: first })
    : m.product_arrival({ from: first, to: last })
}

function StockPoint({
  variant: { stock, leadDays, price },
  terms,
}: {
  variant: ShopVariant
  terms: Terms
}) {
  const icon = <IconTruck aria-hidden="true" />
  if (stock === "sold-out")
    return (
      <Point icon={icon}>
        <PointTitle>{m.product_sold_out()}</PointTitle>
        {m.product_sold_out_text()}
      </Point>
    )
  return (
    <Point icon={icon}>
      <PointTitle>
        {stock === "in-stock"
          ? m.product_in_stock()
          : m.product_made_to_order()}
      </PointTitle>
      <div>
        {stock === "in-stock"
          ? arrivalText(terms.arrival)
          : leadDays && leadTime(leadDays)}
      </div>
      <div>{deliveryText(price, terms)}</div>
    </Point>
  )
}

export function Stock({
  picked: { variant, size },
  terms,
}: {
  picked: Picked
  terms: Terms
}) {
  return (
    <>
      <Point icon={<IconRuler2 aria-hidden="true" />}>{dimensions(size)}</Point>
      <StockPoint variant={variant} terms={terms} />
    </>
  )
}

export function Conditions({
  product,
  picked,
  terms,
}: {
  product: ShopProduct
  picked: Picked
  terms: Terms
}) {
  const { colour } = picked
  return (
    <Points>
      {product.colours.length === 1 && colour && (
        <Point icon={<IconPalette aria-hidden="true" />}>
          {m.product_one_colour({ colour: colour.name.toLowerCase() })}
        </Point>
      )}
      <Stock picked={picked} terms={terms} />
      {terms.returnDays > 0 && (
        <Point icon={<IconRefresh aria-hidden="true" />}>
          {m.product_returns({ days: terms.returnDays })}
        </Point>
      )}
    </Points>
  )
}

export function Details({
  product,
  terms,
}: {
  product: ShopProduct
  terms: Terms
}) {
  const { sizes, colours } = product
  return (
    <Feature className="flex-1">
      <FeatureCaption>
        <Section className="md:gap-6">
          <SectionTitle size="title">{m.product_details()}</SectionTitle>
          <Facts>
            {product.description && (
              <Fact
                label={m.product_description_label()}
                className="col-span-full max-w-prose"
              >
                {product.description}
              </Fact>
            )}
            <Fact label={m.product_dimensions_label()}>
              {sizes
                .map((size) =>
                  sizes.length > 1
                    ? `${size.name}: ${dimensions(size)}`
                    : dimensions(size)
                )
                .join("\n")}
            </Fact>
            <Fact label={m.product_material()}>{product.material}</Fact>
            {colours.length > 0 && (
              <Fact label={m.product_colours_label()}>
                {colours.map(({ name }) => name).join(", ")}
              </Fact>
            )}
            {product.specs.map(({ label, value }) => (
              <Fact key={label + value} label={label}>
                {value}
              </Fact>
            ))}
            <Fact label={m.product_code_label()}>{product.code}</Fact>
            {(terms.frameWarrantyMonths > 0 ||
              terms.otherWarrantyMonths > 0) && (
              <Fact label={m.product_warranty()}>
                {terms.frameWarrantyMonths > 0 && terms.otherWarrantyMonths > 0
                  ? m.product_warranty_text({
                      frame: terms.frameWarrantyMonths,
                      other: terms.otherWarrantyMonths,
                    })
                  : terms.frameWarrantyMonths > 0
                    ? m.product_warranty_frame({
                        frame: terms.frameWarrantyMonths,
                      })
                    : m.product_warranty_other({
                        other: terms.otherWarrantyMonths,
                      })}
              </Fact>
            )}
            {product.customSize && (
              <Fact label={m.product_custom_size()}>
                {m.product_custom_size_text()}
              </Fact>
            )}
          </Facts>
        </Section>
      </FeatureCaption>
    </Feature>
  )
}
