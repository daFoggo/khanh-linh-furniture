import { Badge } from "@workspace/ui/components/badge"
import { Status } from "@workspace/ui/components/status"

import { m } from "@/paraglide/messages"

export function ProductStatus({
  publishedAt,
  hiddenAt,
}: {
  publishedAt: Date | null
  hiddenAt: Date | null
}) {
  if (hiddenAt !== null) {
    return <Status variant="off">{m.products_status_hidden()}</Status>
  }
  if (publishedAt !== null) {
    return <Status variant="on">{m.products_status_published()}</Status>
  }
  return <Status variant="off">{m.products_status_draft()}</Status>
}

export function SaleBadge({ hasActiveSale }: { hasActiveSale: boolean }) {
  if (!hasActiveSale) return null
  return <Badge variant="secondary">{m.products_on_sale()}</Badge>
}
