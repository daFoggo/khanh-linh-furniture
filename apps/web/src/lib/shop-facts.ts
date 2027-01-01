import { isSampleValue } from "@workspace/db/sample-values"

import { env } from "@/env"
import { m } from "@/paraglide/messages"
import { siteUrl } from "./seo"
import type { Facts } from "./seo"

export function realPhone(phone: string) {
  const digits = phone.replaceAll(/\D/g, "").replace(/^(84|0)/, "")
  return isSampleValue(phone) || digits.length < 8 ? undefined : `+84${digits}`
}

export function shopFacts(phone: string): Facts[] {
  const telephone = realPhone(phone)
  const name = {
    name: m.seo_site_name(),
    alternateName: env.VITE_APP_TITLE,
    url: siteUrl("/"),
  }
  return [
    { "@type": "WebSite", ...name },
    {
      "@type": "Organization",
      ...name,
      logo: siteUrl("/icon-512.png"),
      ...(telephone && { telephone }),
    },
  ]
}
