import { IconCheck, IconPlus } from "@tabler/icons-react"
import { useHydrated } from "@tanstack/react-router"
import { ProductTileAdd } from "@workspace/ui/components/product-tile"
import { cn } from "@workspace/ui/lib/utils"
import { useState } from "react"

import type { CartKey } from "@/lib/cart"
import { m } from "@/paraglide/messages"

export function AddToCartTileButton({
  item,
  name,
  disabled,
  className,
}: {
  item: CartKey
  name: string
  disabled?: boolean
  className?: string
}) {
  const hydrated = useHydrated()
  const [addedKey, setAddedKey] = useState<string>()
  const currentKey = `${item.productId}:${item.colourId ?? "n"}:${item.sizeId ?? "n"}`
  const isAdded = addedKey === currentKey

  const handleClick = async () => {
    const { addProductToCart } = await import("@/lib/cart-actions")
    const result = addProductToCart(item, name)
    if (result === "added" || result === "updated") setAddedKey(currentKey)
  }

  const clearAdded = () => {
    setAddedKey((current) => (current === currentKey ? undefined : current))
  }

  return (
    <ProductTileAdd
      className={className}
      label={m.cart_add()}
      aria-label={m.cart_add_product({ name })}
      disabled={!hydrated || disabled}
      added={isAdded}
      onAddedEnd={clearAdded}
      onClick={() => void handleClick()}
    >
      <IconPlus
        aria-hidden="true"
        className={cn(
          "transition-[opacity,scale,rotate] duration-300 ease-bouncy",
          isAdded && "scale-50 rotate-40 opacity-0"
        )}
      />
      <IconCheck
        aria-hidden="true"
        className={cn(
          "absolute transition-[opacity,scale,rotate] duration-300 ease-bouncy",
          isAdded
            ? "scale-100 rotate-0 opacity-100"
            : "scale-50 -rotate-40 opacity-0"
        )}
      />
    </ProductTileAdd>
  )
}
