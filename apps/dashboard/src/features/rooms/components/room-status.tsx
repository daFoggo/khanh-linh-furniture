import { Status } from "@workspace/ui/components/status"

import { m } from "@/paraglide/messages"
import type { SavedRoom } from "../schemas"

export function RoomStatus({ isHidden }: Pick<SavedRoom, "isHidden">) {
  return (
    <Status variant={isHidden ? "off" : "on"}>
      {isHidden ? m.rooms_hidden() : m.rooms_shown()}
    </Status>
  )
}
