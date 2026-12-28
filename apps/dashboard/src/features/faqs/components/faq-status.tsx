import { Badge } from "@workspace/ui/components/badge"

import { m } from "@/paraglide/messages"
import type { SavedFaq } from "../schemas"

export function FaqStatus({ isHidden }: Pick<SavedFaq, "isHidden">) {
  return (
    <Badge variant={isHidden ? "outline" : "secondary"}>
      {isHidden ? m.faqs_hidden() : m.faqs_shown()}
    </Badge>
  )
}
