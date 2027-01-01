import { isSampleValue } from "@workspace/db/sample-values"
import type { Settings } from "@workspace/db/settings"

import { siteUrl, titled } from "@/lib/seo"
import type { Facts, PublicPage } from "@/lib/seo"
import { realPhone } from "@/lib/shop-facts"
import { m } from "@/paraglide/messages"

const everyDay = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
]

type Stores = {
  seller: Pick<Settings["seller"], "phone">
  policy: Pick<Settings["policy"], "opensAt" | "closesAt">
  showrooms: { name: string; address: string }[]
}

export function storeFacts({ seller, policy, showrooms }: Stores): Facts[] {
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

export const describeHelp = (stores: Stores): PublicPage => ({
  path: "/ho-tro",
  title: titled(m.seo_help_title()),
  description: m.seo_help_description(),
  facts: storeFacts(stores),
})
