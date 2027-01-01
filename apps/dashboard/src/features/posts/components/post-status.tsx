import { Status } from "@workspace/ui/components/status"

import { m } from "@/paraglide/messages"

export function PostStatus({
  publishedAt,
  hiddenAt,
}: {
  publishedAt: Date | null
  hiddenAt: Date | null
}) {
  if (hiddenAt) return <Status variant="off">{m.posts_status_hidden()}</Status>
  if (publishedAt) {
    return <Status variant="on">{m.posts_status_shown()}</Status>
  }
  return <Status variant="off">{m.posts_status_draft()}</Status>
}
