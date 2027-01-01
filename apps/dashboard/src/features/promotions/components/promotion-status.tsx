import type { PromotionStatus as StatusKey } from "@workspace/db/promotions"
import { Status } from "@workspace/ui/components/status"

import { m } from "@/paraglide/messages"

const labels: Record<StatusKey, () => string> = {
  active: m.promotions_status_active,
  upcoming: m.promotions_status_upcoming,
  ended: m.promotions_status_ended,
  hidden: m.promotions_status_hidden,
}

export function PromotionStatus({ status }: { status: StatusKey }) {
  return (
    <Status variant={status === "active" ? "on" : "off"}>
      {labels[status]()}
    </Status>
  )
}
