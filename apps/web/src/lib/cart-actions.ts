import { requestOpenCart, type CartKey } from "@/lib/cart"
import { addToCart } from "@/lib/cart-write"
import { notify } from "@/lib/notify"
import { m } from "@/paraglide/messages"

export function addProductToCart(item: CartKey, name: string) {
  const result = addToCart(item)
  if (result === "full") {
    void notify({ title: m.cart_full() })
    return result
  }
  if (result === "max-qty") {
    void notify({ title: m.cart_max_qty() })
    return result
  }
  void notify({
    title: m.cart_added({ name }),
    action: {
      label: m.cart_view(),
      run: () => requestOpenCart(),
    },
  })
  return result
}

export function addRoomToCart(items: CartKey[]) {
  let added = 0
  for (const item of items) {
    const result = addToCart(item)
    if (result === "added" || result === "updated") added += 1
  }
  if (added > 0) {
    void notify({
      title: m.cart_added_room({ count: added }),
      action: {
        label: m.cart_view(),
        run: () => requestOpenCart(),
      },
    })
  } else {
    void notify({ title: m.cart_full() })
  }
}
