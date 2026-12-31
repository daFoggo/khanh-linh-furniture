import { Outlet, createFileRoute } from "@tanstack/react-router"

import { Toasts } from "@/components/toasts"
import { CartButton } from "@/features/cart/components/cart-button"
import { SearchBox } from "@/features/search/components/search-box"
import { ShopShell } from "@/features/shell/components/shop-shell"
import { shellQuery, type Shell } from "@/features/shell/queries"

export const Route = createFileRoute("/_shop")({
  codeSplitGroupings: [],
  loader: async ({ context }) => {
    await context.queryClient.query(shellQuery)
  },
  component: Shop,
})

const renderCart = (shell: Shell) => (
  <CartButton
    zalo={shell.seller.zalo}
    freeShippingFrom={shell.freeShippingFrom}
  />
)

function Shop() {
  return (
    <ShopShell search={<SearchBox />} cart={renderCart}>
      <Outlet />
      <Toasts />
    </ShopShell>
  )
}
