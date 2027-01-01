import { IconInfoCircle } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import type { AdminProductRow } from "@workspace/db/product"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Button, ButtonLink } from "@workspace/ui/components/button"

import { m } from "@/paraglide/messages"

export type TypedPrice = { row: AdminProductRow; price: string }

export function UnsavedPrice({
  typed: { row, price },
  onDrop,
}: {
  typed: TypedPrice
  onDrop: () => void
}) {
  return (
    <Alert>
      <IconInfoCircle aria-hidden="true" />
      <AlertTitle>{m.products_price_left({ name: row.name })}</AlertTitle>
      <AlertDescription>
        {m.products_price_left_text({ price })}
      </AlertDescription>
      <div className="flex flex-wrap gap-2 pt-1">
        <ButtonLink
          variant="secondary"
          render={<Link to="/products/$id" params={{ id: String(row.id) }} />}
        >
          {m.products_edit()}
        </ButtonLink>
        <Button variant="ghost" onClick={onDrop}>
          {m.products_price_drop()}
        </Button>
      </div>
    </Alert>
  )
}
