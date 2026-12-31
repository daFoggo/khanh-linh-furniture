import { IconCheck, IconPlus } from "@tabler/icons-react"
import { useHydrated } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { useState } from "react"
import type { ReactNode } from "react"

import type { CartKey } from "@/lib/cart"
import { m } from "@/paraglide/messages"

export function AddToCartButton({
  item,
  name,
  size = "default",
  disabled,
  className,
  children,
}: {
  item: CartKey
  name: string
  size?: "default" | "lg"
  disabled?: boolean
  className?: string
  children?: ReactNode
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
    <Button
      variant="secondary"
      size={size}
      className={cn("inline-grid", className)}
      disabled={!hydrated || disabled}
      onAnimationEnd={(event) => {
        if (event.animationName === "added-hold") clearAdded()
      }}
      onClick={() => void handleClick()}
    >
      <span
        className={cn(
          "col-start-1 row-start-1 inline-flex items-center justify-center gap-2 transition-[opacity,translate] duration-200 ease-expressive",
          isAdded && "-translate-y-1 opacity-0"
        )}
      >
        <IconPlus data-icon="inline-start" aria-hidden="true" />
        {children ?? m.cart_add()}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "col-start-1 row-start-1 inline-flex items-center justify-center gap-2 transition-[opacity,translate] duration-200 ease-expressive",
          isAdded
            ? "translate-y-0 animate-[added-hold_1.4s_linear] opacity-100"
            : "translate-y-1 opacity-0"
        )}
      >
        <IconCheck data-icon="inline-start" aria-hidden="true" />
        {m.cart_added_short()}
      </span>
    </Button>
  )
}
