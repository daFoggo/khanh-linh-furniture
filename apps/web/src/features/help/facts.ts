import { isSampleValue } from "@workspace/db/sample-values"

import { type Facts, siteUrl } from "@/lib/seo"
import { realPhone } from "@/lib/shop-facts"
import { m } from "@/paraglide/messages"
import type { Help } from "./queries"

const everyDay = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
]

export function storeFacts({
  seller,
  policy,
  showrooms,
}: {
  seller: Pick<Help["seller"], "phone">
  policy: Pick<Help["policy"], "opensAt" | "closesAt">
  showrooms: Pick<Help["showrooms"][number], "name" | "address">[]
}): Facts[] {
  const telephone = realPhone(seller.phone)
  if (!telephone) return []
  return showrooms
    .filter(({ address }) => address.trim() && !isSampleValue(address))
    .map(({ name, address }) => ({
      "@type": "FurnitureStore",
      name: `${m.seo_site_name()}, ${name}`,
      url: siteUrl("/ho-tro"),
      image: siteUrl("/chia-se-v1.jpg"),
      telephone,
      address: {
        "@type": "PostalAddress",
        streetAddress: address,
        addressCountry: "VN",
      },
      openingHoursSpecification: {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: everyDay,
        opens: policy.opensAt.padStart(5, "0"),
        closes: policy.closesAt.padStart(5, "0"),
      },
    }))
}
