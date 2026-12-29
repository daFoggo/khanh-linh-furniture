import { Outlet, createFileRoute } from "@tanstack/react-router"

import { ShopShell } from "@/features/shell/components/shop-shell"
import { shellQuery } from "@/features/shell/queries"

export const Route = createFileRoute("/_shop")({
  loader: async ({ context }) => {
    await context.queryClient.query(shellQuery)
  },
  component: Shop,
})

function Shop() {
  return (
    <ShopShell>
      <Outlet />
    </ShopShell>
  )
}
