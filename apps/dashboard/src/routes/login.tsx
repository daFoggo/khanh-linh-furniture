import { createFileRoute, redirect } from "@tanstack/react-router"
import { siteOrigin } from "@workspace/core/request/site-origin"

import { loginSearchSchema, returnAddress } from "@/lib/return-address"

export const Route = createFileRoute("/login")({
  validateSearch: loginSearchSchema,
  beforeLoad: ({ search }) => {
    const back =
      search.redirect === undefined
        ? import.meta.env.BASE_URL
        : returnAddress(search.redirect)
    const query = new URLSearchParams({
      redirect: back,
      ...(search.error && { error: search.error }),
    }).toString()
    throw redirect({
      href: `${siteOrigin()}/login?${query}`,
      reloadDocument: true,
      headers: { "Cache-Control": "private, no-store" },
    })
  },
})
