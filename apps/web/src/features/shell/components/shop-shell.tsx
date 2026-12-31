import { useSuspenseQuery } from "@tanstack/react-query"
import { money } from "@workspace/db/marks"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { SkipLink } from "@workspace/ui/components/page"
import type { ReactNode } from "react"

import { m } from "@/paraglide/messages"
import { shellQuery, type Shell } from "../queries"
import { ShopFooter } from "./shop-footer"
import { ShopHeader } from "./shop-header"

export function ShopShell({
  search,
  cart,
  children,
}: {
  search: ReactNode
  cart?: (shell: Shell) => ReactNode
  children: ReactNode
}) {
  const { data: shell } = useSuspenseQuery(shellQuery)
  return (
    <>
      <SkipLink>{m.nav_skip()}</SkipLink>
      <Alert variant="notice" role="note">
        <AlertDescription>
          {shell.freeShippingFrom > 0
            ? m.notice_free_from({ amount: money(shell.freeShippingFrom) })
            : m.notice_free()}
        </AlertDescription>
      </Alert>
      <ShopHeader shell={shell} search={search} cart={cart?.(shell)} />
      {children}
      <ShopFooter shell={shell} />
    </>
  )
}
