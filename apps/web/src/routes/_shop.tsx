import { Outlet, createFileRoute } from "@tanstack/react-router"

import { Toasts } from "@/components/toasts"
import { SearchBox } from "@/features/search/components/search-box"
import { ShopShell } from "@/features/shell/components/shop-shell"
import { shellQuery } from "@/features/shell/queries"

export const Route = createFileRoute("/_shop")({
  codeSplitGroupings: [],
  loader: async ({ context }) => {
    await context.queryClient.query(shellQuery)
  },
  component: Shop,
})

function Shop() {
  return (
    <ShopShell search={<SearchBox />}>
      <Outlet />
      <Toasts />
    </ShopShell>
  )
}
