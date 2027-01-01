import type { Showroom } from "@workspace/db/content"
import { PlainText } from "@workspace/ui/components/plain-text"

export function ShowroomText({ name, address }: Showroom) {
  return (
    <div className="flex flex-col gap-1">
      <PlainText weight="medium">{name}</PlainText>
      <PlainText>{address}</PlainText>
    </div>
  )
}
