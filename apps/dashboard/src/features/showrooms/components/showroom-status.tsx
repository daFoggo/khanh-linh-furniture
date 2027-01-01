import { Status } from "@workspace/ui/components/status"

import { m } from "@/paraglide/messages"
import type { SavedShowroom } from "../schemas"

export function ShowroomStatus({ isHidden }: Pick<SavedShowroom, "isHidden">) {
  return (
    <Status variant={isHidden ? "off" : "on"}>
      {isHidden ? m.showrooms_hidden() : m.showrooms_shown()}
    </Status>
  )
}
