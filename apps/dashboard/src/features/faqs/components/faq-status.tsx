import { Status } from "@workspace/ui/components/status"

import { m } from "@/paraglide/messages"
import type { SavedFaq } from "../schemas"

export function FaqStatus({ isHidden }: Pick<SavedFaq, "isHidden">) {
  return (
    <Status variant={isHidden ? "off" : "on"}>
      {isHidden ? m.faqs_hidden() : m.faqs_shown()}
    </Status>
  )
}
