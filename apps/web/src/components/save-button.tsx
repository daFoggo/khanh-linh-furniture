import { IconHeart } from "@tabler/icons-react"
import { useHydrated } from "@tanstack/react-router"
import { Toggle } from "@workspace/ui/components/toggle"

import { toggleSaved, useSaved } from "@/lib/saved"
import { m } from "@/paraglide/messages"

export function SaveButton({
  id,
  name,
  colourId,
  onRemove,
}: {
  id: number
  name: string
  colourId: number | null
  onRemove?: () => void
}) {
  const { isSaved } = useSaved()
  const isPressed = isSaved(id)
  return (
    <Toggle
      variant="like"
      aria-label={m.save_product({ name })}
      disabled={!useHydrated()}
      pressed={isPressed}
      onPressedChange={() =>
        isPressed && onRemove ? onRemove() : toggleSaved({ id, colourId })
      }
    >
      <IconHeart aria-hidden="true" />
    </Toggle>
  )
}
