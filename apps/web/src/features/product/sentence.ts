import { money } from "@workspace/db/marks"
import { pickVariant } from "@workspace/db/shop"
import type { ShopProduct } from "@workspace/db/shop"

import { insideSentence } from "@/lib/text"
import { m } from "@/paraglide/messages"

const kindNamedOther = "khac"
const list = new Intl.ListFormat("vi-VN")
const cities: [RegExp, string][] = [
  [/hà nội/i, "Hà Nội"],
  [/hồ chí minh|hcm|sài gòn/i, "TP.HCM"],
  [/hải phòng/i, "Hải Phòng"],
  [/huế/i, "Huế"],
  [/đà nẵng/i, "Đà Nẵng"],
  [/cần thơ/i, "Cần Thơ"],
]

const country = /^\s*vi[eệ]t ?nam[\s.]*$/i
const street = /(?<!thành )phố .*|(?:đường|xa lộ) .*/i

const cityIn = (place: string) => {
  const rest = place.replace(street, "")
  return cities.find(([pattern]) => pattern.test(rest))?.[1]
}

function citiesOf(showrooms: { name: string; address: string }[]) {
  const found = new Set(
    showrooms.map(({ name, address }) => {
      const [, ...afterStreet] = address
        .normalize("NFC")
        .split(",")
        .filter((part) => !country.test(part))
      return cityIn(afterStreet.at(-1) ?? "") ?? cityIn(name.normalize("NFC"))
    })
  )
  return cities.flatMap(([, city]) => (found.has(city) ? [city] : []))
}

export function factSentence(
  product: ShopProduct,
  kind: string | undefined,
  showrooms: { name: string; address: string }[]
) {
  const { material, category, colours, price, isFrom } = product
  const { variant, size } = pickVariant(product, {})
  const facts = [
    kind === undefined || category.slug === kindNamedOther
      ? material
      : m.fact_kind({
          kind,
          material: insideSentence(material),
        }),
    m.fact_size(size),
    ...(colours.length > 1 ? [m.fact_colours({ count: colours.length })] : []),
    isFrom
      ? m.fact_price_from({ price: money(price) })
      : m.fact_price({ price: money(price) }),
  ].join(", ")
  if (variant.stock === "sold-out") return m.fact_sold_out({ facts })
  const places = list.format(citiesOf(showrooms))
  if (variant.stock === "in-stock")
    return places
      ? m.fact_in_stock_in({ facts, places })
      : m.fact_in_stock({ facts })
  return places
    ? m.fact_made_to_order_in({ facts, places })
    : m.fact_made_to_order({ facts })
}
